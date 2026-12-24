package com.borodutch.yawn

import org.json.JSONArray
import org.json.JSONObject
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.TemporalAdjusters
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.roundToInt

enum class Pillar { nsdr, meditation, hypnosis }
enum class Feeling { bad, ok, great }
enum class Ambient { none, rain, ocean, hum }

class Chapter(val t: Double, val label: String)
class License(val name: String, val url: String, val sourceName: String, val sourceUrl: String)
class Session(
    val id: String, val pillar: Pillar, val duration: Double, val sleep: Boolean, val open: Boolean,
    val voice: String, val url: String, val bytes: Long, val sha256: String,
    val title: String, val short: String, val hook: String, val description: String, val whenFor: String,
    val chapters: List<Chapter>, val license: License?, val note: String?,
) {
    val minutes get() = minutesOf(duration)
    /** The name next to its minutes on a list, where "10-Minute Reset" would say 10 twice. */
    val listName get() = short.replace(Regex("^(\\p{Cf}*)\\d+-Min(ute)? "), "$1")
}

private fun JSONObject.str(key: String) = if (isNull(key)) null else optString(key)
fun minutesOf(seconds: Double) = max(1, (seconds / 60).roundToInt())

fun <T> JSONArray.map(turn: (JSONObject) -> T?): List<T> = (0 until length()).mapNotNull { i -> optJSONObject(i)?.let(turn) }

/** The sessions of a catalogue (SPEC.md), shortest first. What this version does not know is left out; null when it is no catalogue at all. */
fun parseCatalogue(text: String, words: (String) -> String = { it }): List<Session>? = try {
    fun JSONObject.say(key: String) = str(key)?.let(words)
    val root = JSONObject(text)
    if (root.getInt("version") != 1) null
    else root.getJSONArray("sessions").map { s ->
        try {
            val open = when (s.getString("source")) { "yawn" -> false; "open" -> true; else -> return@map null }
            val audio = s.getJSONObject("audio")
            val url = audio.getString("url")
            if (!url.startsWith("https://")) return@map null
            Session(
                s.getString("id"), Pillar.valueOf(s.getString("pillar")), s.getDouble("duration").also { require(it > 0) }, s.optBoolean("sleep"), open,
                words(s.getString("voice")), url, audio.optLong("bytes"), audio.getString("sha256").lowercase(),
                words(s.getString("title")), s.say("short") ?: words(s.getString("title")), s.say("hook").orEmpty(), s.say("description").orEmpty(), s.say("when").orEmpty(),
                s.optJSONArray("chapters")?.map { Chapter(it.getDouble("t"), words(it.getString("label"))) }.orEmpty(),
                s.optJSONObject("license")?.let { License(it.getString("name"), it.getString("url"), it.getString("sourceName"), it.getString("sourceUrl")) },
                s.say("note"),
            )
        } catch (_: Exception) { null }
    }.distinctBy { it.id }.sortedBy { it.duration }
} catch (_: Exception) { null }

/** The sessions of one kind closest to a length, closest first. */
fun nearest(all: List<Session>, pillar: Pillar, minutes: Int): List<Session> =
    all.filter { it.pillar == pillar }.sortedBy { abs(it.duration - minutes * 60) }.take(4)

// The ruler. The sheet moves freely between the marks. The timer uses all of it, the recordings only as far as they go.

val MARKS = listOf(1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180, 240)
const val LONGEST_RECORDING = 30
const val LONGEST_TIMER = 99 * 60 + 59

fun minutesAt(pos: Float): Int {
    val i = floor(pos).toInt().coerceIn(0, MARKS.size - 2)
    val minutes = MARKS[i] + (MARKS[i + 1] - MARKS[i]) * (pos - i).coerceIn(0f, 1f)
    return if (minutes < 20) minutes.roundToInt() else (minutes / 5).roundToInt() * 5
}

fun markOf(minutes: Float): Float {
    if (minutes < 1) return minutes - 1 // the last minute lets the sheet down past the first mark
    val m = minutes.coerceAtMost(MARKS.last().toFloat())
    val i = max(MARKS.indexOfFirst { it >= m } - 1, 0)
    return i + (m - MARKS[i]) / (MARKS[i + 1] - MARKS[i])
}

// History

class Entry(val id: String, val sessionId: String?, val title: String, val pillar: Pillar, val seconds: Int, val at: Long, val timer: Boolean, val feeling: Feeling?) {
    fun with(feeling: Feeling?) = Entry(id, sessionId, title, pillar, seconds, at, timer, feeling)
    fun json() = JSONObject().put("id", id).put("trackId", sessionId).put("title", title).put("pillar", pillar.name).put("durationSec", seconds)
        .put("completedAt", Instant.ofEpochMilli(at).toString()).put("kind", if (timer) "timer" else "guided").put("feeling", feeling?.name)
}

/** The same shape as `yawn.v1.history` on the web and in 1.x, so what moves over needs no other reader. */
fun parseHistory(text: String?): List<Entry> = try {
    JSONArray(text ?: "[]").map { e ->
        try {
            Entry(
                e.getString("id"), e.str("trackId"), e.getString("title"), Pillar.valueOf(e.getString("pillar")), e.getDouble("durationSec").roundToInt(),
                Instant.parse(e.getString("completedAt")).toEpochMilli(), e.optString("kind") == "timer", e.str("feeling")?.let { f -> Feeling.entries.find { it.name == f } },
            )
        } catch (_: Exception) { null }
    }
} catch (_: Exception) { emptyList() }

fun dayOf(at: Long, zone: ZoneId = ZoneId.systemDefault()): LocalDate = Instant.ofEpochMilli(at).atZone(zone).toLocalDate()

/** Days in a row up to today, or up to yesterday while today has nothing yet. */
fun streak(history: List<Entry>, today: LocalDate = LocalDate.now()): Int {
    val days = history.mapTo(HashSet()) { dayOf(it.at) }
    val last = if (today in days) today else today.minusDays(1)
    return generateSequence(last) { it.minusDays(1) }.takeWhile { it in days }.count()
}

/** Minutes on each day of this week, from Monday. */
fun week(history: List<Entry>, today: LocalDate = LocalDate.now()): List<Float> {
    val monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
    val byDay = history.groupBy { dayOf(it.at) }
    return List(7) { i -> byDay[monday.plusDays(i.toLong())].orEmpty().sumOf { it.seconds } / 60f }
}

/** 4:05, 12:00, 1:02:10. The same in every language, like the numbers on a clock. */
fun clock(seconds: Double): String {
    val s = max(0, floor(seconds).toInt()); val h = s / 3600; val m = s % 3600 / 60
    fun two(n: Int) = if (n < 10) "0$n" else "$n"
    return if (h > 0) "$h:${two(m)}:${two(s % 60)}" else "$m:${two(s % 60)}"
}

/** The catalogue file for the app's language; the same families as the values-* folders scripts/i18n.mjs writes. */
fun catalogueLanguage(language: String, script: String, region: String): String = when (language) {
    "es" -> if (region.isEmpty() || region in setOf("ES", "GQ", "EA", "IC", "PH")) "es" else "es-MX"
    "pt" -> if (region.isEmpty() || region == "BR") "pt-BR" else "pt-PT"
    "zh" -> if (script == "Hant" || script.isEmpty() && region in setOf("TW", "HK", "MO")) "zh-Hant" else "zh-Hans"
    "in" -> "id"
    else -> language
}
