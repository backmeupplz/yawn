package com.borodutch.yawn

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/** Walks the whole app on every kind of screen, both ways up, with normal and with twice as large text: nothing is off the screen,
 *  cut off, or lies on anything else. Arguments: `only` (part of a name), `shots` (true keeps a picture of everything). */
class LayoutTest {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()

    private class Screen(val name: String, val w: Int, val h: Int, val density: Int)
    private val screens = listOf(
        Screen("small-phone", 360, 640, 320), Screen("large-phone", 412, 915, 420), Screen("fold-cover", 411, 797, 420),
        Screen("fold-inner", 701, 841, 420), Screen("tablet-7", 600, 960, 320), Screen("tablet-10", 800, 1280, 320),
    )
    @After fun back() = Walk.reset()

    private val ui get() = rule.activity.ui
    private val app get() = Walk.app
    private val shots = Walk.arg("shots") == "true"
    private val bad = mutableListOf<String>()

    @Test fun everythingFitsEverywhere() {
        rule.runOnUiThread { Walk.remember(); app.timer.reset(); app.timer.update(TimerSettings(10, false, Ambient.rain, 30)); app.deck.close(); app.sessions.forEach { app.store.savePosition(it.id, 0.0) } }
        for (s in screens) for (side in listOf(false, true)) for (font in listOf(1f, 2f)) {
            val name = "${s.name}${if (side) "-side" else ""}-${font.roundToInt()}x"
            if (Walk.arg("only")?.let { it !in name } == true) continue
            val (w, h) = if (side) s.h to s.w else s.w to s.h
            Walk.window((w * s.density / 160f).roundToInt(), (h * s.density / 160f).roundToInt(), s.density, font)
            rule.waitUntil(20_000) { rule.activity.resources.configuration.let { it.screenWidthDp in w - 2..w + 2 && it.fontScale == font } }
            walk(name)
        }
        assertTrue(bad.joinToString("\n", "\n"), bad.isEmpty())
    }

    private fun look(name: String, fixed: Boolean = false) {
        rule.mainClock.advanceTimeBy(1200)
        Thread.sleep(if (shots) 1100 else 250)
        bad += Walk.problems(rule, fixed).map { "$name: $it" }
        if (shots) Walk.shot(name)
    }
    private fun scroll(name: String) {
        val screen = rule.activity.window.decorView.height
        var i = 1
        while (ui.scroll.value < ui.scroll.maxValue) {
            rule.runOnUiThread { ui.scroll.dispatchRawDelta(screen * .8f) }
            look("$name-${i++}")
        }
    }

    private fun start(name: String) {
        if (rule.activity.resources.configuration.fontScale > 1) return
        val go = rule.onNodeWithTag("go").fetchSemanticsNode()
        if (go.positionInRoot.y + go.size.height > rule.activity.window.decorView.height) bad += "$name: Start is not on the first screen"
    }

    private fun walk(name: String) {
        val long = app.sessions.maxBy { it.short.length }
        for (pillar in Pillar.entries) {
            rule.runOnUiThread { ui.open(Page.rest, pillar); app.timer.update(app.timer.settings.copy(minutes = 10, open = false)) }
            // Hypnosis says Resume, the others Start.
            if (pillar == Pillar.hypnosis) rule.runOnUiThread { app.store.savePosition(ui.session!!.id, 60.0) }
            look("$name-home-${pillar.name}")
            start("$name-home-${pillar.name}")
            if (pillar == Pillar.nsdr) scroll("$name-home")
        }
        rule.runOnUiThread { ui.open(Page.timer) }
        look("$name-timer")
        start("$name-timer")
        rule.runOnUiThread { app.timer.update(app.timer.settings.copy(open = true)) }
        look("$name-timer-open")
        rule.runOnUiThread { app.timer.update(app.timer.settings.copy(open = false, minutes = 330)) }
        look("$name-timer-long")
        rule.runOnUiThread { ui.question = "length" }
        look("$name-timer-ask")
        rule.runOnUiThread { ui.question = null; ui.open(Page.you) }
        look("$name-you")
        scroll("$name-you")

        // A bell stands in for the recording: it is on the device, and it ends.
        for ((what, s) in listOf("" to long, "-open" to app.sessions.filter { it.open }.maxBy { it.voice.length })) {
            val fake = Session(s.id, s.pillar, s.duration, false, s.open, s.voice, "asset:///rain.mp3", 1, "00", s.title, s.short, s.hook, s.description, s.whenFor, s.chapters, s.license, s.note)
            rule.runOnUiThread { ui.open(Page.rest, s.pillar); app.deck.close(); app.deck.play(fake); ui.lying = true }
            rule.waitUntil(20_000) { rule.runOnUiThread<Boolean> { app.deck.exo.isPlaying } }
            rule.runOnUiThread { app.deck.pause() } // or the controls go away
            look("$name-player$what", true)
            rule.runOnUiThread { ui.getUp() }
            look("$name-mini$what")
            rule.runOnUiThread { ui.lying = true; app.deck.play(); app.deck.exo.seekTo(app.deck.exo.duration - 300) }
            rule.waitUntil(20_000) { app.deck.completed }
            look("$name-end$what", true)
            rule.runOnUiThread { ui.getUp() }
        }
        rule.runOnUiThread { ui.open(Page.timer); app.timer.update(app.timer.settings.copy(minutes = 120)); ui.sit(); app.timer.hold() }
        look("$name-sitting", true)
        rule.runOnUiThread { app.timer.setLeft(.2); app.timer.resume() }
        rule.waitUntil(20_000) { app.timer.status == Sitting.Status.finished }
        look("$name-sat", true)
        rule.runOnUiThread { ui.getUp(); app.timer.update(app.timer.settings.copy(minutes = 10)); Walk.remember() }
    }
}
