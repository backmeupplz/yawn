package com.borodutch.yawn

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.ZoneId

class CoreTest {
    private fun session(id: String, more: String = "") = """{"id":"$id","pillar":"nsdr","duration":600.0,"sleep":false,"source":"yawn","voice":"Theo","ai":true,"language":"en",
        "audio":{"url":"https://useyawn.com/media/$id.m4a","bytes":10,"sha256":"AB"},"title":"10-Minute Reset","short":"10-Minute Reset","hook":"h","description":"d","when":"w",
        "chapters":[{"t":0,"label":"Arrive"}],"license":null,"note":null$more}"""
    private fun catalogue(vararg s: String, version: Int = 1) = """{"version":$version,"sessions":[${s.joinToString(",")}]}"""

    @Test fun `a catalogue leaves out what this version does not know`() {
        val all = parseCatalogue(catalogue(session("a", ""","new":{"x":1}"""), session("b").replace("nsdr", "breath"), session("c").replace("\"yawn\"", "\"radio\""), """{"id":"d"}""", session("e").replace("https:", "http:")))!!
        assertEquals(listOf("a"), all.map { it.id })
        assertEquals("Reset", all[0].listName)
        assertEquals("ab", all[0].sha256)
        assertNull(parseCatalogue(catalogue(session("a"), version = 2)))
        assertNull(parseCatalogue("<!doctype html>"))
        assertEquals(0, parseCatalogue(catalogue())!!.size)
    }

    @Test fun `the ruler reads the same both ways`() {
        MARKS.forEachIndexed { i, m -> assertEquals(i.toFloat(), markOf(m.toFloat()), 1e-4f); assertEquals(m, minutesAt(i.toFloat())) }
        assertEquals(MARKS.size - 1f, markOf(9999f), 0f)
        assertEquals(-.5f, markOf(.5f), 1e-4f)
        assertEquals(240, minutesAt(99f))
        assertEquals(MARKS.toSet(), MARK_NAMES.keys)
    }

    @Test fun `the clock`() {
        assertEquals("4:05", clock(245.9))
        assertEquals("1:02:10", clock(3730.0))
        assertEquals("0:00", clock(-3.0))
    }

    private fun entry(day: LocalDate, minutes: Int) = Entry("$day", null, "t", Pillar.nsdr, minutes * 60, day.atTime(12, 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), false, null)

    @Test fun `days in a row and the week`() {
        val wed = LocalDate.of(2026, 12, 23)
        val history = listOf(entry(wed.minusDays(1), 10), entry(wed.minusDays(2), 5), entry(wed.minusDays(4), 5))
        assertEquals(2, streak(history, wed))
        assertEquals(0, streak(history, wed.plusDays(2)))
        assertEquals(listOf(5f, 10f, 0f, 0f, 0f, 0f, 0f), week(history, wed))
    }

    @Test fun `history of 1_x is read, and written the same`() {
        val old = """[{"id":"1","trackId":"yawn-nightfall-15","title":"Nightfall","pillar":"hypnosis","durationSec":900,"completedAt":"2026-12-21T10:00:00.000Z","kind":"guided","feeling":"great"},{"broken":1},
            {"id":"2","title":"Unguided meditation · 5 min","pillar":"meditation","durationSec":300,"completedAt":"2026-12-20T10:00:00.000Z","kind":"timer"}]"""
        val read = parseHistory(old)
        assertEquals(2, read.size)
        assertEquals(Feeling.great, read[0].feeling)
        assertTrue(read[1].timer)
        val again = parseHistory("[${read.joinToString(",") { it.json().toString() }}]")
        assertEquals(read.map { it.at to it.feeling }, again.map { it.at to it.feeling })
        assertEquals(0, parseHistory("nonsense").size)
    }

    @Test fun `a timer that was running comes back paused where it would be`() {
        val old = """{"settings":{"minutes":30,"ambient":"rain","intervalBell":true,"intervalMinutes":10,"endBell":false},"session":{"status":"running","durationSec":1800,"endAt":1000000,"remainingSec":0}}"""
        val (settings, sitting) = readTimer(old, 400_000)
        assertEquals(TimerSettings(30, false, Ambient.rain, 10, false), settings)
        assertEquals(Sitting(Sitting.Status.paused, 1800.0, 600.0, false), sitting)
        assertEquals(Sitting.Status.idle, readTimer(old, 2_000_000).second.status)
        val open = Sitting(Sitting.Status.running, 0.0, -3000.0, true)
        val back = readTimer(writeTimer(settings, open, 5_000), 65_000).second
        assertEquals(3060.0, back.elapsed, .01)
        // The minute without the app is not rest, also after it was put away again.
        assertEquals(3000.0, back.rested, .01)
        assertEquals(3000.0, readTimer(writeTimer(settings, back, 70_000), 900_000).second.rested, .01)
        assertEquals(TimerSettings() to idle(TimerSettings()), readTimer(null, 0))
    }

    @Test fun `what rings next`() {
        fun at(elapsed: Double, duration: Double) = Sitting(Sitting.Status.running, duration, duration - elapsed, false)
        assertEquals(300.0, nextRing(at(0.0, 600.0), 5)!!, 1e-6)
        assertEquals(1.0, nextRing(at(299.0, 600.0), 5)!!, 1e-6)
        assertEquals(300.0, nextRing(at(300.0, 700.0), 5)!!, 1e-6)
        assertEquals(100.0, nextRing(at(600.0, 700.0), 5)!!, 1e-6)
        assertEquals(700.0, nextRing(at(0.0, 700.0), 0)!!, 1e-6)
        assertNull(nextRing(Sitting(Sitting.Status.running, 0.0, -90.0, true), 0))
        assertEquals(60.0, nextRing(Sitting(Sitting.Status.running, 0.0, -3540.0, true), 60)!!, 1e-6)
    }

    @Test fun `catalogue languages follow the resource folders`() {
        assertEquals("es", catalogueLanguage("es", "", "ES")); assertEquals("es-MX", catalogueLanguage("es", "", "AR"))
        assertEquals("pt-BR", catalogueLanguage("pt", "", "BR")); assertEquals("pt-PT", catalogueLanguage("pt", "", "PT"))
        assertEquals("zh-Hant", catalogueLanguage("zh", "", "TW")); assertEquals("zh-Hant", catalogueLanguage("zh", "Hant", "")); assertEquals("zh-Hans", catalogueLanguage("zh", "Hans", "SG"))
        assertEquals("id", catalogueLanguage("in", "", "ID"))
    }

    /** The same numbers as src/bed/layout.ts gives in a browser of these sizes. */
    @Test fun `the word lies where the web has it`() {
        val phone = layoutFor(390f, 844f)
        assertEquals(listOf(20f, 72f, 350f, 333.33f), phone.word.map { Math.round(it * 100) / 100f })
        val side = layoutFor(1280f, 800f)
        assertTrue(side.side)
        assertEquals(88f + 368f, side.foot, .1f)
        assertTrue(layoutFor(844f, 390f).low)
        val table = layoutFor(841f, 673f, hinge = Hinge(true, 336f, 336f))
        assertTrue(table.foot <= 336f && table.fold == 336f)
    }
}
