package com.borodutch.yawn

import android.content.Context
import android.media.MediaPlayer
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.common.SimpleBasePlayer
import androidx.media3.datasource.BaseDataSource
import androidx.media3.datasource.DataSpec
import androidx.media3.exoplayer.source.MediaSource
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import androidx.media3.extractor.ExtractorsFactory
import androidx.media3.extractor.mp3.Mp3Extractor
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import org.json.JSONObject
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

data class TimerSettings(
    val minutes: Int = 10, val open: Boolean = false, val ambient: Ambient = Ambient.none,
    /** Minutes between bells, 0 for none. */
    val every: Int = 0, val endBell: Boolean = true,
)

/** One sitting. What is left of an open-ended one is negative: it counts up from a length of nothing.
 *  `away`: seconds of it that passed while the app was not there. They count here, but nobody rested, so not for Health Connect. */
data class Sitting(val status: Status, val duration: Double, val left: Double, val open: Boolean, val away: Double = 0.0) {
    enum class Status { idle, running, paused, finished }
    val elapsed get() = duration - left
    val rested get() = elapsed - away
}

fun idle(s: TimerSettings) = (if (s.open) 0.0 else s.minutes * 60.0).let { Sitting(Sitting.Status.idle, it, it, s.open) }

/** Seconds from `elapsed` to the next thing that rings, null when nothing does. */
fun nextRing(sitting: Sitting, every: Int): Double? {
    val step = every * 60.0
    val bell = if (every > 0) (floor(sitting.elapsed / step + 1e-6) + 1) * step - sitting.elapsed else null
    return listOfNotNull(bell, if (sitting.open) null else sitting.left).minOrNull()
}

/** The same shape as `yawn.v1.timer` on the web and in 1.x. A sitting that was running comes back paused where it would be now. */
fun readTimer(text: String?, now: Long): Pair<TimerSettings, Sitting> {
    val root = try { JSONObject(text ?: "{}") } catch (_: Exception) { JSONObject() }
    val s = root.optJSONObject("settings") ?: JSONObject()
    val settings = TimerSettings(
        s.optInt("minutes", 10).coerceIn(1, LONGEST_TIMER), s.optBoolean("open"), Ambient.entries.find { it.name == s.optString("ambient") } ?: Ambient.none,
        if (s.optBoolean("intervalBell")) s.optInt("intervalMinutes", 5).coerceIn(1, 60) else 0, s.optBoolean("endBell", true),
    )
    val was = root.optJSONObject("session") ?: return settings to idle(settings)
    val open = was.optBoolean("open")
    val kept = was.optDouble("remainingSec", 0.0)
    val left = if (was.optString("status") == "running") (was.optLong("endAt") - now) / 1000.0 else kept
    val waiting = was.optString("status") in setOf("running", "paused") && (open || left > 0)
    return settings to if (waiting) Sitting(Sitting.Status.paused, was.optDouble("durationSec", 0.0), left, open, was.optDouble("awaySec", 0.0) + max(0.0, kept - left)) else idle(settings)
}

fun writeTimer(s: TimerSettings, now: Sitting, at: Long): String = JSONObject()
    .put("settings", JSONObject().put("minutes", s.minutes).put("open", s.open).put("ambient", s.ambient.name).put("intervalBell", s.every > 0).put("intervalMinutes", if (s.every > 0) s.every else 5).put("endBell", s.endBell))
    .put("session", JSONObject().put("status", now.status.name).put("durationSec", now.duration).put("remainingSec", now.left).put("endAt", at + (now.left * 1000).toLong()).put("open", now.open).put("awaySec", now.away))
    .toString()

/** A file over and over, without an end. The last frame of these sounds goes on in their first (scripts/audio/synth.mjs), so this
 *  has no seam, while a player that repeats one starts the decoder anew and is silent for 10 ms. */
private class Endless(private val file: ByteArray) : BaseDataSource(false) {
    private var at = 0
    override fun open(spec: DataSpec): Long {
        at = (spec.position % file.size).toInt()
        return C.LENGTH_UNSET.toLong()
    }
    override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
        val n = min(length, file.size - at)
        file.copyInto(buffer, offset, at, at + n)
        at = (at + n) % file.size
        return n
    }
    override fun getUri(): Uri = Uri.EMPTY
    override fun close() {}
}
fun endless(context: Context, sound: Ambient): MediaSource {
    val name = "${sound.name}.mp3"
    val file = context.assets.open(name).use { it.readBytes() }
    return ProgressiveMediaSource.Factory({ Endless(file) }, ExtractorsFactory { arrayOf(Mp3Extractor()) }).createMediaSource(MediaItem.fromUri("asset:///$name"))
}

/** The meditation timer. To Android it is a player like any other, so it gets the media notification, the headset's button and
 *  a foreground service; that, and a wake lock while it runs, keep the bells on time with the screen off for as long as it takes. */
class Timer(private val app: App) : SimpleBasePlayer(Looper.getMainLooper()) {
    private val store get() = app.store
    var settings by mutableStateOf(TimerSettings()); private set
    /** As of `since`; `now()` is what it is at this moment. */
    var sitting by mutableStateOf(idle(settings)); private set
    private var since = 0L
    private val handler = Handler(Looper.getMainLooper())
    private val wake = (app.getSystemService(Context.POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "yawn:timer").apply { setReferenceCounted(false) }
    private var ringing: MediaPlayer? = null
    /** The closing bell is still in the air: the service stays until it is gone. */
    private var closing = false

    val status get() = sitting.status
    val active get() = status == Sitting.Status.running || status == Sitting.Status.paused
    val running get() = status == Sitting.Status.running

    fun now(): Sitting = if (running) sitting.copy(left = (sitting.left - (SystemClock.elapsedRealtime() - since) / 1000.0).let { if (sitting.open) it else max(0.0, it) }) else sitting

    fun load() {
        val (s, was) = readTimer(store.prefs.getString("timer", null), System.currentTimeMillis())
        settings = s
        // With nothing stored there is nothing to write either: the timer of 1.x is only taken where there is none.
        if (status == Sitting.Status.idle && store.prefs.contains("timer")) become(was)
    }

    /** After the process was ended under a running timer: on it goes, the time in between counts. */
    fun recover(): Boolean {
        val was = store.prefs.getString("timer", null)
        load()
        if (JSONObject(was ?: "{}").optJSONObject("session")?.optString("status") == "running") resume()
        return running
    }

    private fun become(next: Sitting) {
        sitting = next
        since = SystemClock.elapsedRealtime()
        keep.run()
        schedule()
        invalidateState()
    }

    /** Once a minute while it runs, so that after the app was ended it is known how long it was there. */
    private val keep = object : Runnable {
        override fun run() {
            store.prefs.edit { putString("timer", writeTimer(settings, now(), System.currentTimeMillis())) }
            handler.removeCallbacks(this)
            if (running) handler.postDelayed(this, 60_000)
        }
    }

    private fun run(from: Sitting) {
        app.deck.close()
        closing = false
        wake.acquire(100 * 3600 * 1000L) // the longest timer there is; an open-ended one asks again at every bell or hour
        become(from.copy(status = Sitting.Status.running))
        sound.start(settings.ambient)
        app.host(this)
    }
    fun start() {
        run(idle(settings))
        ring("bell-soft.mp3", 0.6f)
    }
    fun resume() { if (status == Sitting.Status.paused) run(sitting) }
    fun hold() {
        if (!running) return
        become(now().copy(status = Sitting.Status.paused))
        quiet()
    }
    fun reset() {
        become(idle(settings))
        quiet()
    }
    /** Ended by hand. An open-ended one counts from a minute on. */
    fun end() {
        val at = now()
        if (at.open && at.elapsed >= 60) finish(at.copy(duration = at.elapsed, left = 0.0)) else reset()
    }
    fun setLeft(seconds: Double) {
        val at = now()
        become(at.copy(duration = at.elapsed + seconds, left = seconds, open = false))
    }
    fun addFive() = setLeft(now().left + 300)

    fun update(next: TimerSettings) {
        val sound = next.ambient != settings.ambient
        settings = next.copy(minutes = next.minutes.coerceIn(1, LONGEST_TIMER))
        become(if (status == Sitting.Status.idle) idle(settings) else now())
        if (sound && running) this.sound.start(settings.ambient)
    }

    private fun finish(at: Sitting) {
        closing = settings.endBell && !at.open
        become(at.copy(status = Sitting.Status.finished))
        store.log(null, app.getString(R.string.nav_timer), at.elapsed.roundToInt(), at.rested.roundToInt())
        if (closing) ring("bell-double.mp3", 0.8f) { closing = false; quiet(); invalidateState() } else quiet()
        sound.stop()
    }

    private val event = Runnable {
        if (!running) return@Runnable
        val at = now()
        if (!at.open && at.left <= 0.04) return@Runnable finish(at.copy(left = 0.0))
        val bells = { seconds: Double -> floor(seconds / (settings.every * 60) + 1e-3).toInt() }
        if (settings.every > 0 && bells(at.elapsed) > bells(heard)) ring("bell-soft.mp3", 0.5f)
        wake.acquire(100 * 3600 * 1000L)
        schedule()
    }
    private var heard = 0.0
    private fun schedule() {
        handler.removeCallbacks(event)
        if (!running) return
        val at = now()
        heard = at.elapsed
        val next = nextRing(at, settings.every) ?: 3600.0
        handler.postDelayed(event, (next * 1000).toLong().coerceIn(1, 3600_000L))
    }

    private fun quiet() {
        sound.stop()
        if (!closing && wake.isHeld) wake.release()
    }

    private fun ring(file: String, volume: Float, done: () -> Unit = {}) {
        ringing?.release()
        ringing = null
        try {
            ringing = MediaPlayer().apply {
                setAudioAttributes(android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                app.assets.openFd(file).use { setDataSource(it) }
                setVolume(volume, volume)
                setOnCompletionListener { release(); if (ringing === this) ringing = null; done() }
                setOnErrorListener { _, _, _ -> release(); if (ringing === this) ringing = null; done(); true }
                prepare()
                start()
            }
            if (BuildConfig.DEBUG) android.util.Log.i("yawn", "bell $file at ${now().elapsed}")
        } catch (_: Exception) { done() } // a bell that cannot ring does not stop the timer
    }

    /** Rain, ocean or noise that fades in when it starts and out when it stops. */
    private val sound = object : Player.Listener {
        private val player by lazy {
            app.exo().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(), true)
                setHandleAudioBecomingNoisy(true)
                addListener(events)
            }
        }
        private val events: Player.Listener get() = this
        private var used = false
        private var fading: Runnable? = null
        fun start(key: Ambient) {
            if (key == Ambient.none) return stop()
            used = true
            player.setMediaSource(endless(app, key))
            player.volume = 0f
            player.prepare()
            player.play()
            fade(0.55f, 1400)
        }
        fun stop() { if (used) fade(0f, 250) }
        private fun fade(to: Float, ms: Int) {
            fading?.let(handler::removeCallbacks)
            val from = player.volume; val start = SystemClock.elapsedRealtime()
            fading = object : Runnable {
                override fun run() {
                    val p = ((SystemClock.elapsedRealtime() - start) / ms.toFloat()).coerceAtMost(1f)
                    player.volume = from + (to - from) * p
                    if (p < 1) handler.postDelayed(this, 40) else if (to == 0f) player.stop()
                }
            }.also(handler::post)
        }
        // The rain would go on out of the speaker: the sitting waits instead. When another app takes over the sound, only the sound ends.
        override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
            if (!playWhenReady && reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_BECOMING_NOISY) hold()
        }
    }

    // What the notification and the headset see.

    override fun getState(): State {
        val at = now(); val on = running || closing
        val name = if (at.open) app.getString(R.string.timer_open) else app.spoken(max(1, (at.duration / 60).roundToInt()))
        val item = MediaItem.Builder().setMediaId("timer").setMediaMetadata(MediaMetadata.Builder().setTitle(app.getString(R.string.nav_timer)).setArtist(name).setArtworkData(app.artwork, MediaMetadata.PICTURE_TYPE_FRONT_COVER).build()).build()
        return State.Builder()
            .setAvailableCommands(Player.Commands.Builder().addAll(COMMAND_PLAY_PAUSE, COMMAND_STOP, COMMAND_RELEASE, COMMAND_GET_CURRENT_MEDIA_ITEM, COMMAND_GET_METADATA, COMMAND_GET_TIMELINE).build())
            .setPlaybackState(if (active || closing) Player.STATE_READY else if (status == Sitting.Status.finished) Player.STATE_ENDED else Player.STATE_IDLE)
            .setPlayWhenReady(on, Player.PLAY_WHEN_READY_CHANGE_REASON_USER_REQUEST)
            .setPlaylist(listOf(MediaItemData.Builder("timer").setMediaItem(item).setDurationUs(if (at.open) C.TIME_UNSET else (at.duration * 1e6).toLong()).build()))
            .setContentPositionMs(if (running) PositionSupplier.getExtrapolating((at.elapsed * 1000).toLong(), 1f) else PositionSupplier.getConstant((at.elapsed * 1000).toLong()))
            .build()
    }
    override fun handleSetPlayWhenReady(playWhenReady: Boolean): ListenableFuture<*> {
        if (playWhenReady) resume() else hold()
        return Futures.immediateVoidFuture()
    }
    override fun handleStop(): ListenableFuture<*> {
        end()
        return Futures.immediateVoidFuture()
    }
    override fun handleRelease(): ListenableFuture<*> = Futures.immediateVoidFuture()
}
