package com.borodutch.yawn

import android.health.connect.HealthConnectException
import android.health.connect.HealthConnectManager
import android.health.connect.ReadRecordsRequestUsingFilters
import android.health.connect.ReadRecordsResponse
import android.health.connect.TimeInstantRangeFilter
import android.health.connect.datatypes.DataOrigin
import android.health.connect.datatypes.MindfulnessSessionRecord
import android.os.OutcomeReceiver
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.isToggleable
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.Instant
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit

/** The Health Connect switch against the system's own question, in English, right after an install (it asks twice at most).
 *  Where Health Connect does not know mindfulness, that there is no switch and a session ends as ever. */
class HealthTest {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()
    private val app get() = Walk.app
    private val device = UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
    private val switch get() = rule.onNode(isToggleable() and hasAnyAncestor(hasTestTag("health")))
    private val on get() = switch.fetchSemanticsNode().config[SemanticsProperties.ToggleableState] == ToggleableState.On

    /** What Yawn itself has written: an app may read that back with the permission to write. */
    private fun written(since: Instant): List<MindfulnessSessionRecord> {
        val all = CompletableFuture<List<MindfulnessSessionRecord>>()
        val request = ReadRecordsRequestUsingFilters.Builder(MindfulnessSessionRecord::class.java).setTimeRangeFilter(TimeInstantRangeFilter.Builder().setStartTime(since.minusSeconds(7200)).build())
            .addDataOrigins(DataOrigin.Builder().setPackageName(app.packageName).build()).build()
        app.getSystemService(HealthConnectManager::class.java).readRecords(request, app.mainExecutor, object : OutcomeReceiver<ReadRecordsResponse<MindfulnessSessionRecord>, HealthConnectException> {
            override fun onResult(result: ReadRecordsResponse<MindfulnessSessionRecord>) { all.complete(result.records) }
            override fun onError(error: HealthConnectException) { all.completeExceptionally(error) }
        })
        return all.get(10, TimeUnit.SECONDS).filter { it.endTime >= since } // the request goes by when they began
    }
    /** A timer of `minutes` that is as good as over. */
    private fun sit(minutes: Int) {
        val before = app.store.history.size
        rule.runOnUiThread { app.timer.update(TimerSettings(minutes)); app.timer.start(); app.timer.setLeft(1.0) }
        rule.waitUntil(10_000) { app.timer.status == Sitting.Status.finished && app.store.history.size > before }
        assertEquals(before + 1, app.store.history.size)
        rule.waitForIdle() // the end comes to the front to ask how it felt
        rule.runOnUiThread { rule.activity.ui.getUp(); app.timer.reset() }
        rule.waitForIdle()
    }

    @Test fun onlyWhatEndsWhileItIsOn() {
        val start = Instant.now()
        rule.runOnUiThread { app.store.chooseHealth(false); rule.activity.ui.open(Page.you) }
        rule.waitForIdle()
        if (!Health.isThere(app)) {
            switch.assertDoesNotExist()
            rule.runOnUiThread { app.store.chooseHealth(true) }
            return sit(1)
        }
        sit(1)
        switch.performScrollTo()
        assertFalse(on)

        // Refused, it stays off and says so.
        switch.performClick()
        val no = device.wait(Until.findObject(By.text(java.util.regex.Pattern.compile("Don.t allow"))), 60_000)
        assertNotNull("Health Connect did not ask", no)
        no.click()
        rule.waitUntil(10_000) { rule.activity.ui.toast != null }
        assertFalse(on || app.store.health)

        switch.performClick()
        val all = device.wait(Until.findObject(By.textStartsWith("Allow all")), 60_000)
        assertNotNull("Health Connect did not ask again", all)
        all.click()
        device.wait(Until.findObject(By.text("Allow").enabled(true)), 5_000).click()
        rule.waitUntil(20_000) { app.store.health && runCatching { on }.getOrDefault(false) } // there is no page while the question goes away

        // A timer, and a recording that was started before: once each, as long as was heard of them.
        sit(1)
        val session = app.sessions.first { it.pillar == Pillar.nsdr }
        rule.runOnUiThread { app.deck.play(session); app.deck.seek(session.duration - 3) }
        rule.waitUntil(60_000) { if (app.deck.failed) rule.runOnUiThread { app.deck.play() }; app.deck.completed }
        rule.waitUntil(10_000) { written(start).size == 2 }
        val (guided, timer) = app.store.history
        val found = written(start).associateBy { it.metadata.clientRecordId }
        // Three seconds, or more where a busy Mac makes the emulator stutter, but never the two minutes it is long.
        for ((entry, rested) in listOf(guided to 0L..60L, timer to 1L..2L)) {
            val record = found.getValue(entry.id)
            assertEquals(entry.at, record.endTime.toEpochMilli())
            assertTrue("${record.startTime} to ${record.endTime}", record.endTime.epochSecond - record.startTime.epochSecond in rested)
            assertEquals(entry.title, record.title.toString())
        }
        assertEquals(MindfulnessSessionRecord.MINDFULNESS_SESSION_TYPE_MEDITATION, found.getValue(guided.id).mindfulnessSessionType)
        assertEquals(MindfulnessSessionRecord.MINDFULNESS_SESSION_TYPE_UNGUIDED, found.getValue(timer.id).mindfulnessSessionType)

        // Played again from the lock screen, which speaks to the player itself: once more.
        rule.runOnUiThread { app.deck.exo.seekTo(((session.duration - 5) * 1000).toLong()); app.deck.exo.play() }
        rule.waitUntil(30_000) { !app.deck.completed }
        rule.waitUntil(30_000) { app.deck.completed && written(start).size == 3 }

        // An open-ended timer of two minutes, then an hour without the app: only the two minutes were rest.
        rule.runOnUiThread {
            rule.activity.ui.getUp(); app.deck.close()
            val then = writeTimer(TimerSettings(open = true), Sitting(Sitting.Status.running, 0.0, -120.0, true), System.currentTimeMillis() - 3600_000)
            app.store.prefs.edit().putString("timer", then).commit()
            app.timer.load()
            app.timer.end()
        }
        rule.waitUntil(10_000) { written(start).size == 4 }
        val gone = app.store.history.first()
        assertTrue("${gone.seconds}", gone.seconds in 3720..3725)
        val rest = written(start).first { it.metadata.clientRecordId == gone.id }
        assertEquals(120, rest.endTime.epochSecond - rest.startTime.epochSecond)

        // Off again, nothing more is written.
        rule.runOnUiThread { rule.activity.ui.getUp(); app.timer.reset() }
        rule.waitForIdle()
        switch.performScrollTo().performClick()
        assertFalse(on)
        sit(1)
        Thread.sleep(2000)
        assertEquals(4, written(start).size)
    }
}
