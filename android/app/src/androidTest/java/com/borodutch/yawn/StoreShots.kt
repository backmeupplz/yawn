package com.borodutch.yawn

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test

/** Pictures for Google Play, driven by android/store-shots, which sets the window and the language. */
class StoreShots {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()

    @Test fun take() {
        assumeTrue(Walk.arg("store") != null)
        val ui = rule.activity.ui; val app = Walk.app; val folder = "store/${Walk.arg("store")}"
        fun on(work: () -> Unit) { rule.runOnUiThread(work); rule.waitForIdle() }
        fun shot(name: String, wait: Long = 3500) { Thread.sleep(wait); rule.mainClock.advanceTimeBy(1000); rule.waitForIdle(); Walk.shot(name, folder) }
        on {
            app.store.choose(false)
            Walk.remember()
            app.timer.update(TimerSettings())
        }
        on { ui.open(Page.rest, Pillar.nsdr) }
        shot("01-home")
        val s = app.sessions.filter { it.pillar == Pillar.nsdr && !it.open && it.minutes in 8..15 }.minBy { kotlin.math.abs(it.minutes - 10) }
        // The bell stands in for the recording: nothing has to be fetched, and only the clock is seen.
        val fake = Session(s.id, s.pillar, s.duration, false, s.open, s.voice, "asset:///rain.mp3", 1, "00", s.title, s.short, s.hook, s.description, s.whenFor, s.chapters, s.license, s.note)
        on { app.store.savePosition(s.id, 0.0); app.deck.play(fake); ui.lying = true }
        on { app.deck.seek(39.0) }
        rule.waitUntil(20_000) { rule.runOnUiThread<Boolean> { app.deck.exo.isPlaying && app.deck.time > 40 } }
        shot("02-player")
        on { ui.getUp(); app.deck.close(); app.store.savePosition(s.id, 0.0); ui.open(Page.rest, Pillar.hypnosis); app.timer.update(TimerSettings(20)) }
        shot("03-hypnosis")
        on { ui.open(Page.timer); app.timer.update(TimerSettings(45, false, Ambient.rain, 15)) }
        shot("04-timer")
        on { ui.open(Page.you) }
        shot("05-you")
        on { app.store.clearHistory(); app.timer.update(TimerSettings()) }
    }
}
