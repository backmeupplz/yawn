package com.borodutch.yawn

import android.app.Application
import android.content.Intent
import android.content.res.Configuration
import android.os.Handler
import android.os.LocaleList
import android.os.Looper
import androidx.annotation.OptIn
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.database.StandaloneDatabaseProvider
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.cache.CacheDataSource
import androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor
import androidx.media3.datasource.cache.SimpleCache
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.RenderersFactory
import androidx.media3.exoplayer.audio.MediaCodecAudioRenderer
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import androidx.media3.extractor.ExtractorsFactory
import androidx.media3.extractor.mp3.Mp3Extractor
import androidx.media3.extractor.mp4.FragmentedMp4Extractor
import androidx.media3.extractor.mp4.Mp4Extractor
import androidx.media3.extractor.text.SubtitleParser
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

/** What lives as long as the process: the memory, the sessions, the downloads and the two players. */
@OptIn(UnstableApi::class)
class App : Application() {
    val store by lazy { Store(this) }
    val downloads by lazy { Downloads(this) }
    val deck by lazy { Deck(this) }
    val timer by lazy { Timer(this) }
    val artwork: ByteArray by lazy { assets.open("icon-512.png").use { it.readBytes() } }
    /** Whether anybody is looking. */
    var visible = false
        set(value) {
            field = value
            if (!value) return
            downloads.poll()
            service?.triggerNotificationUpdate() // a service Android has started again may only now come to the foreground
        }

    // Sound

    private val stream by lazy {
        val cache = SimpleCache(File(cacheDir, "stream"), LeastRecentlyUsedCacheEvictor(300L shl 20), StandaloneDatabaseProvider(this))
        // Only the network goes through the cache; files and the sounds inside the app do not.
        DefaultDataSource.Factory(this, CacheDataSource.Factory().setCache(cache).setUpstreamDataSourceFactory(androidx.media3.datasource.DefaultHttpDataSource.Factory()).setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR))
    }
    /** ExoPlayer with only what a voice in an .mp3 or .m4a needs, which keeps the app small. */
    fun exo(): ExoPlayer = ExoPlayer.Builder(this, RenderersFactory { handler, _, audio, _, _ -> arrayOf(MediaCodecAudioRenderer(this, MediaCodecSelector.DEFAULT, handler, audio)) },
        ProgressiveMediaSource.Factory(stream, ExtractorsFactory { arrayOf(Mp3Extractor(), Mp4Extractor(SubtitleParser.Factory.UNSUPPORTED), FragmentedMp4Extractor(SubtitleParser.Factory.UNSUPPORTED)) }))
        .setSeekBackIncrementMs(15_000).setSeekForwardIncrementMs(15_000).build()

    /** The player the notification and the headset talk to. */
    private var hosted: Player? = null
    val playing: Player get() = hosted ?: deck.exo // nothing yet when Android starts the service on its own
    var service: PlaybackService? = null
    fun host(player: Player) {
        hosted = player
        service?.show(player)
        try { startService(Intent(this, PlaybackService::class.java)) } catch (_: IllegalStateException) { } // not in front: then the service is up already
    }

    // Sessions

    var sessions by mutableStateOf<List<Session>>(emptyList()); private set
    private var language = ""
    private val asking = HashSet<String>()
    fun session(id: String?) = sessions.find { it.id == id }

    private fun saved(language: String) = File(File(filesDir, "catalogue").apply { mkdirs() }, "$language.json")

    /** An English name on an Arabic page: "10-Minute Reset" would read "Minute Reset-10". */
    private fun isolate(text: String) = if (language == "ar") androidx.core.text.BidiFormatter.getInstance(true).unicodeWrap(text)!! else text

    /** The sessions in the app's language: the newest list that was fetched, or the one the app came with. */
    fun loadSessions(config: Configuration) {
        val known = assets.list("catalogue").orEmpty().map { it.removeSuffix(".json") }
        val best = config.locales.getFirstMatch(known.toTypedArray()) ?: Locale.ENGLISH
        val next = catalogueLanguage(best.language, best.script, best.country).takeIf { it in known } ?: "en"
        if (next == language) return refresh()
        language = next
        if (store.prefs.getInt("build", 0) != BuildConfig.VERSION_CODE) { // what came with this version is newer
            File(filesDir, "catalogue").deleteRecursively()
            store.prefs.edit { putInt("build", BuildConfig.VERSION_CODE); store.prefs.all.keys.filter { it.startsWith("fetched.") || it.startsWith("etag.") }.forEach(::remove) }
        }
        sessions = saved(next).takeIf { it.exists() }?.let { parseCatalogue(it.readText(), ::isolate) } ?: assets.open("catalogue/$next.json").use { parseCatalogue(it.reader().readText(), ::isolate) }.orEmpty()
        refresh()
    }

    /** At most every six hours, and never a word about it when it fails. */
    private fun refresh() {
        val lang = language
        val since = System.currentTimeMillis() - store.prefs.getLong("fetched.$lang", 0)
        if (since in 0 until 6 * 3600_000L) return downloads.renew(sessions)
        if (!asking.add(lang)) return
        val file = saved(lang)
        val etag = store.prefs.getString("etag.$lang", null)?.takeIf { file.exists() }
        Thread {
            try {
                val http = URL("${BuildConfig.BASE}/catalogue/v1/$lang.json").openConnection() as HttpURLConnection
                http.connectTimeout = 15_000
                http.readTimeout = 15_000
                etag?.let { http.setRequestProperty("If-None-Match", it) }
                val fresh = if (http.responseCode == 200) http.inputStream.use { it.reader().readText() } else null
                val parsed = fresh?.let { parseCatalogue(it, ::isolate) }
                if (parsed.isNullOrEmpty() && http.responseCode != 304) return@Thread
                if (parsed != null) File(file.path + ".new").run { writeText(fresh); renameTo(file) }
                val tag = http.getHeaderField("ETag")
                Handler(Looper.getMainLooper()).post {
                    store.prefs.edit { putLong("fetched.$lang", System.currentTimeMillis()); if (parsed != null) putString("etag.$lang", tag) }
                    if (lang == language && parsed != null) sessions = parsed
                    downloads.renew(sessions)
                }
            } catch (_: Exception) { } finally { Handler(Looper.getMainLooper()).post { asking -= lang } }
        }.start()
    }

    // Words that need more than one string

    fun spoken(minutes: Int): String = when {
        minutes < 60 -> resources.getQuantityString(R.plurals.unit_minutes, minutes, minutes)
        minutes % 60 == 0 -> resources.getQuantityString(R.plurals.unit_hours, minutes / 60, minutes / 60)
        else -> getString(R.string.unit_hours_minutes_short, minutes / 60, minutes % 60)
    }
    fun voice(session: Session): String = if (session.open) session.voice else getString(R.string.session_voice_ai, session.voice)
}
