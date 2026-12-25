package com.borodutch.yawn

import android.content.Context
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.audio.DefaultAudioSink
import androidx.media3.exoplayer.audio.TeeAudioProcessor
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.log10

/** Listens to the sounds of the timer for longer than their files are, at eight times the speed: no hole where they start again. */
class SoundTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()

    @Test fun noSeams() = Ambient.entries.filter { it != Ambient.none }.forEach { sound ->
        val pcm = ByteArrayOutputStream()
        val tee = TeeAudioProcessor(object : TeeAudioProcessor.AudioBufferSink {
            override fun flush(sampleRateHz: Int, channelCount: Int, encoding: Int) {}
            override fun handleBuffer(buffer: ByteBuffer) = synchronized(pcm) { while (buffer.hasRemaining()) pcm.write(buffer.get().toInt()) }
        })
        val renderers = object : DefaultRenderersFactory(instrumentation.targetContext) {
            override fun buildAudioSink(context: Context, enableFloatOutput: Boolean, enableAudioOutputPlaybackParams: Boolean) =
                DefaultAudioSink.Builder(context).setAudioProcessors(arrayOf(tee)).build()
        }
        lateinit var player: ExoPlayer
        var error: PlaybackException? = null
        instrumentation.runOnMainSync {
            player = ExoPlayer.Builder(instrumentation.targetContext, renderers).build().apply {
                addListener(object : Player.Listener { override fun onPlayerError(e: PlaybackException) { error = e } })
                setMediaSource(endless(instrumentation.targetContext, sound))
                setPlaybackSpeed(8f)
                prepare()
                play()
            }
        }
        val wanted = 90 * 44100 * 4 // the longest file has 81 s
        for (i in 0 until 120) if (error == null && synchronized(pcm) { pcm.size() } < wanted) Thread.sleep(500)
        instrumentation.runOnMainSync { player.release() }
        assertNull(error)
        val samples = ByteBuffer.wrap(synchronized(pcm) { pcm.toByteArray() }).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
        assertTrue("$sound: ${samples.limit()}", samples.limit() * 2 >= wanted)
        val window = 220 // 5 ms
        val levels = (20 until samples.limit() / 2 / window).map { k -> 10 * log10((0 until window).sumOf { val v = samples[(k * window + it) * 2] / 32768.0; v * v } / window + 1e-12) }
        val hole = levels.indexOf(levels.min())
        android.util.Log.i("yawn", "$sound: ${levels[hole]} dB at ${(hole + 20) * window / 44100.0} s of ${samples.limit() / 88200} s")
        assertTrue("$sound: ${levels[hole]} dB at ${(hole + 20) * window / 44100.0} s", levels[hole] > -60)
    }
}
