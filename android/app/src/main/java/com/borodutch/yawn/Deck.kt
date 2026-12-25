package com.borodutch.yawn

import android.app.PendingIntent
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.KeyEvent
import androidx.annotation.OptIn
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.IntentCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.CommandButton
import androidx.media3.session.DefaultMediaNotificationProvider
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import kotlin.math.max
import kotlin.math.roundToInt

/** Plays the recordings: one at a time, from the file when it is on the device and from the network, through a cache, when it is not. */
@OptIn(UnstableApi::class)
class Deck(private val app: App) : Player.Listener {
    private val store get() = app.store
    private val handler = Handler(Looper.getMainLooper())
    val exo by lazy {
        app.exo().also {
            it.setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(), true)
            it.setHandleAudioBecomingNoisy(true)
            it.setWakeMode(C.WAKE_MODE_NETWORK)
            it.addListener(this)
        }
    }

    var session by mutableStateOf<Session?>(null); private set
    /** What the button says: also true while it loads or waits for a call to end. */
    var on by mutableStateOf(false); private set
    var loading by mutableStateOf(false); private set
    var completed by mutableStateOf(false); private set
    var failed by mutableStateOf(false); private set

    /** Seconds into the recording. It moves all the time, so whoever shows it asks. */
    val time: Double get() = session?.let { if (completed) it.duration else (exo.currentPosition / 1000.0).coerceIn(0.0, it.duration) } ?: 0.0

    /** How long it was heard, in milliseconds, without what plays right now, and since when that plays (0: it does not). */
    private var heard = 0L
    private var since = 0L

    fun play(next: Session) {
        load(next)
        play()
    }
    fun load(next: Session) {
        if (session?.id == next.id) return
        savePosition()
        session = next
        completed = false
        failed = false
        store.prefs.edit().putString("now", next.id).apply()
        val about = MediaMetadata.Builder().setTitle(next.title).setArtist(app.voice(next)).setAlbumTitle("Yawn").setArtworkData(app.artwork, MediaMetadata.PICTURE_TYPE_FRONT_COVER).build()
        exo.setMediaItem(MediaItem.Builder().setMediaId(next.id).setUri(app.downloads.play(next)).setMediaMetadata(about).build(), (store.resumeAt(next) * 1000).toLong())
        exo.prepare()
        heard = 0
        since = 0
    }
    fun play() {
        if (session == null) return
        app.timer.hold()
        failed = false
        if (completed) {
            completed = false
            exo.seekTo(0)
        }
        if (exo.playbackState == Player.STATE_IDLE) exo.prepare() // after an error
        exo.play()
        app.host(exo)
    }
    fun pause() = exo.pause()
    fun toggle() = if (on) pause() else play()
    fun seek(seconds: Double) {
        val total = session?.duration ?: return
        val to = seconds.coerceIn(0.0, total - 0.15)
        exo.seekTo((to * 1000).toLong())
        store.savePosition(session!!.id, to)
        if (to < total - 1) completed = false
    }
    fun skip(seconds: Double) = seek(time + seconds)
    fun close() {
        store.prefs.edit().remove("now").apply()
        if (session == null) return
        savePosition()
        session = null
        exo.stop()
        exo.clearMediaItems()
        completed = false
        failed = false
    }

    private fun savePosition() {
        val id = session?.id ?: return
        if (!completed && exo.currentPosition >= 1000 && exo.playbackState != Player.STATE_ENDED) store.savePosition(id, exo.currentPosition / 1000.0)
    }
    private val saver = object : Runnable {
        override fun run() {
            savePosition()
            handler.postDelayed(this, 3000)
        }
    }

    override fun onEvents(player: Player, events: Player.Events) {
        on = player.playWhenReady && player.playbackState != Player.STATE_ENDED && player.playbackState != Player.STATE_IDLE && session != null
        loading = on && player.playbackState == Player.STATE_BUFFERING
    }
    override fun onIsPlayingChanged(isPlaying: Boolean) {
        val now = SystemClock.elapsedRealtime()
        if (since > 0) heard += now - since
        since = if (isPlaying) now else 0
        if (isPlaying && exo.currentPosition / 1000.0 < (session?.duration ?: 0.0) - 1) completed = false // played again from the lock screen, which asks exo and not `play`
        handler.removeCallbacks(saver)
        if (isPlaying) handler.postDelayed(saver, 3000) else savePosition()
    }
    override fun onPlaybackStateChanged(state: Int) {
        val ended = session ?: return
        if (state != Player.STATE_ENDED || completed) return
        completed = true
        store.savePosition(ended.id, 0.0)
        val rested = heard + if (since > 0) SystemClock.elapsedRealtime() - since else 0
        store.log(ended, ended.title, ended.duration.roundToInt(), (rested / 1000.0).roundToInt())
        heard = 0
        since = 0
    }
    override fun onPlayerError(error: PlaybackException) {
        savePosition()
        failed = true
    }
}

/** Keeps the sound going with the app away or the screen off, and shows it on the lock screen. */
@OptIn(UnstableApi::class)
class PlaybackService : MediaSessionService(), MediaSession.Callback {
    private var session: MediaSession? = null
    private val app get() = application as App

    override fun onCreate() {
        super.onCreate()
        setMediaNotificationProvider(DefaultMediaNotificationProvider.Builder(this).build().apply { setSmallIcon(R.drawable.ic_stat_yawn) })
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java).putExtra(MainActivity.LYING, true), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        session = MediaSession.Builder(this, app.playing).setCallback(this).setSessionActivity(open).setPeriodicPositionUpdateEnabled(false).build().also(::addSession)
        app.service = this
        show(app.playing)
    }
    fun show(player: Player) {
        val session = session ?: return
        if (session.player !== player) session.player = player
        fun key(icon: Int, command: Int, name: Int, slot: Int) =
            CommandButton.Builder(icon).setPlayerCommand(command).setDisplayName(resources.getQuantityString(name, 15, 15)).setSlots(slot).build()
        session.setMediaButtonPreferences(if (player === app.timer) emptyList() else listOf(
            key(CommandButton.ICON_SKIP_BACK_15, Player.COMMAND_SEEK_BACK, R.plurals.player_back, CommandButton.SLOT_BACK),
            key(CommandButton.ICON_SKIP_FORWARD_15, Player.COMMAND_SEEK_FORWARD, R.plurals.player_ahead, CommandButton.SLOT_FORWARD),
        ))
    }
    override fun onGetSession(controller: MediaSession.ControllerInfo) = session

    /** A headset's next and previous: there is only one recording, so they skip in it. */
    override fun onMediaButtonEvent(session: MediaSession, controller: MediaSession.ControllerInfo, intent: Intent): Boolean {
        val key = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_KEY_EVENT, KeyEvent::class.java) ?: return false
        val by = when (key.keyCode) { KeyEvent.KEYCODE_MEDIA_NEXT -> 15.0; KeyEvent.KEYCODE_MEDIA_PREVIOUS -> -15.0; else -> return false }
        if (key.action == KeyEvent.ACTION_DOWN && app.playing === app.deck.exo) app.deck.skip(by)
        return true
    }

    /** Without an intent Android has ended the process and starts the service again: a timer that was running goes on. */
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent == null && !app.timer.recover()) stopSelf()
        return super.onStartCommand(intent, flags, startId)
    }
    override fun onTaskRemoved(rootIntent: Intent?) {
        if (!isPlaybackOngoing) stopSelf()
    }
    override fun onDestroy() {
        app.service = null
        session?.release()
        session = null
        super.onDestroy()
    }
}
