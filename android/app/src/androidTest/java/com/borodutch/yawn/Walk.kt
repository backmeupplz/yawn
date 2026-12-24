package com.borodutch.yawn

import android.graphics.Bitmap
import android.os.ParcelFileDescriptor
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.junit4.AndroidComposeTestRule
import androidx.compose.ui.text.TextLayoutResult
import androidx.test.ext.junit.rules.ActivityScenarioRule
import androidx.test.platform.app.InstrumentationRegistry
import java.io.File
import java.time.Instant

typealias Rule = AndroidComposeTestRule<ActivityScenarioRule<MainActivity>, MainActivity>

/** A real window of any size: what the tests and the store screenshots share. */
object Walk {
    private val automation get() = InstrumentationRegistry.getInstrumentation().uiAutomation
    val app get() = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext as App
    fun arg(name: String) = InstrumentationRegistry.getArguments().getString(name)

    fun shell(command: String): String = ParcelFileDescriptor.AutoCloseInputStream(automation.executeShellCommand(command)).use { it.reader().readText() }
    fun window(width: Int, height: Int, density: Int, font: Float) {
        shell("wm size ${width}x$height"); shell("wm density $density"); shell("settings put system font_scale $font")
    }
    fun reset() { shell("wm size reset"); shell("wm density reset"); shell("settings put system font_scale 1.0") }

    fun shot(name: String, folder: String = "shots") {
        val file = File(app.getExternalFilesDir(null), "$folder/$name.jpg")
        file.parentFile!!.mkdirs()
        val picture = automation.takeScreenshot() ?: return
        file.outputStream().use { picture.compress(Bitmap.CompressFormat.JPEG, 92, it) }
    }

    /** A week with something in it. */
    fun remember(favorites: Boolean = true) {
        val now = System.currentTimeMillis(); val day = 86_400_000L
        fun entry(i: Int, days: Double, minutes: Int, id: String?, feeling: String?) =
            """{"id":"walk$i",${if (id == null) "" else "\"trackId\":\"$id\","}"title":"Session","pillar":"nsdr","durationSec":${minutes * 60},"completedAt":"${Instant.ofEpochMilli(now - (days * day).toLong())}","kind":"${if (id == null) "timer" else "guided"}"${if (feeling == null) "" else ",\"feeling\":\"$feeling\""}}"""
        val all = app.sessions
        app.store.clearHistory()
        app.store.take(org.json.JSONObject().put("history", "[" + listOf(
            entry(0, .1, 10, all[8].id, "great"), entry(1, 1.0, 15, null, "ok"), entry(2, 2.0, 20, all[12].id, "great"), entry(3, 2.1, 5, all[5].id, "bad"),
            entry(4, 3.0, 8, all[3].id, null), entry(5, 4.0, 12, all[14].id, "ok"), entry(6, 5.0, 30, all.last().id, "great"),
        ).joinToString(",") + "]").toString(), false)
        if (favorites && app.store.favorites.isEmpty()) listOf(3, 9, 12).forEach { app.store.toggleFavorite(all[it].id) }
    }

    // What is wrong with what is on the screen

    private class Seen(val name: String, val rect: Rect, val node: SemanticsNode, val laid: TextLayoutResult?) {
        /** Where the letters are: fonts like the Arabic one make a line higher than was asked for, and what is added is empty. */
        val ink = laid?.takeIf { it.lineCount == 1 }?.let { l ->
            val font = with(l.layoutInput.density) { l.layoutInput.style.fontSize.toPx() }
            val empty = (rect.height - font * maxOf(1.3f, l.layoutInput.style.lineHeight.value)).coerceAtLeast(0f) / 2
            Rect(rect.left, rect.top + empty, rect.right, rect.bottom - empty)
        } ?: rect
    }

    /** Everything that can be read or pressed is inside the window, whole, and lies on nothing else. `fixed`: nothing scrolls. */
    fun problems(rule: Rule, fixed: Boolean): List<String> {
        val bad = mutableListOf<String>()
        rule.waitForIdle()
        val d = rule.activity.resources.displayMetrics.density
        val nodes = rule.onAllNodes(isRoot(), true).fetchSemanticsNodes().flatMap { it.owner() }
        val screen = rule.onAllNodes(isRoot(), true).fetchSemanticsNodes().maxOf { it.size.width }.toFloat() to rule.onAllNodes(isRoot(), true).fetchSemanticsNodes().maxOf { it.size.height }.toFloat()
        // On the thread that draws, so that nothing changes while it is looked at.
        rule.runOnUiThread { look(bad, nodes.filter { it.layoutInfo.isAttached }, screen, d, fixed) }
        return bad.distinct()
    }
    private fun look(bad: MutableList<String>, nodes: List<SemanticsNode>, screen: Pair<Float, Float>, d: Float, fixed: Boolean) {
        val seen = nodes.mapNotNull { n ->
            val c = n.config
            val text = c.getOrNull(SemanticsProperties.Text)?.joinToString("") ?: c.getOrNull(SemanticsProperties.ContentDescription)?.joinToString("")
            val leaf = n.children.isEmpty()
            if (text.isNullOrBlank() || !leaf && c.getOrNull(SemanticsProperties.Text) == null || n.size.width == 0 || c.getOrNull(SemanticsProperties.TestTag) == "grip") return@mapNotNull null
            // The player's chapters are a list of whole rows: those further down are not on the screen.
            if (n.under("chapters") && n.layoutInfo.coordinates.boundsInRoot().isEmpty) return@mapNotNull null
            val at = n.layoutInfo.coordinates.positionInRoot()
            val laid = mutableListOf<TextLayoutResult>()
            c.getOrNull(SemanticsActions.GetTextLayoutResult)?.action?.invoke(laid)
            Seen(text.take(40), Rect(at.x, at.y, at.x + n.size.width, at.y + n.size.height), n, laid.firstOrNull())
        }
        for (s in seen) {
            val r = s.rect
            if (r.left < -d || r.right > screen.first + d) bad += "'${s.name}' leaves the screen sideways ${r.left / d}..${r.right / d}"
            if (fixed && (r.top < -d || r.bottom > screen.second + d)) bad += "'${s.name}' leaves the screen ${r.top / d}..${r.bottom / d} of ${screen.second / d}"
            else if (fixed && s.node.layoutInfo.coordinates.boundsInRoot().height < r.height - d) bad += "'${s.name}' is partly hidden"
            // What comes back is laid out anew at the largest size, also when the heading was drawn smaller to fit: then its height is another.
            s.laid?.takeIf { it.size.height == s.node.size.height || SemanticsProperties.Heading !in s.node.config }?.let {
                if (it.hasVisualOverflow || (0 until it.lineCount).any(it::isLineEllipsized)) bad += "'${s.name}' is cut off: ${it.size} for ${it.multiParagraph.width}x${it.multiParagraph.height}, ${it.layoutInput.constraints}"
                if (breaksWord(it)) bad += "'${s.name}' breaks a word: ${(0 until it.lineCount).joinToString("/") { l -> it.layoutInput.text.text.substring(it.getLineStart(l), it.getLineEnd(l)) }}"
            }
        }
        for ((i, a) in seen.withIndex()) for (b in seen.drop(i + 1)) {
            if (a.node.root != b.node.root) continue // a question lies over everything
            if (a.node.under("mini") != b.node.under("mini") && !fixed) continue // the page scrolls under the small player
            val w = minOf(a.ink.right, b.ink.right) - maxOf(a.ink.left, b.ink.left); val h = minOf(a.ink.bottom, b.ink.bottom) - maxOf(a.ink.top, b.ink.top)
            if (w > 3 * d && h > 3 * d && !a.node.within(b.node) && !b.node.within(a.node)) bad += "'${a.name}' lies on '${b.name}' by ${(w / d).toInt()}x${(h / d).toInt()}"
        }
    }
    private fun SemanticsNode.owner(): List<SemanticsNode> = listOf(this) + children.flatMap { it.owner() }
    private fun SemanticsNode.up() = generateSequence(parent) { it.parent }
    private fun SemanticsNode.within(other: SemanticsNode) = up().any { it.id == other.id }
    private fun SemanticsNode.under(tag: String) = (sequenceOf(this) + up()).any { it.config.getOrNull(SemanticsProperties.TestTag) == tag }
}
