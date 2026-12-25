package com.borodutch.yawn

import android.text.format.Formatter
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsIgnoringVisibility
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.format.TextStyle
import java.util.Locale
import kotlin.math.max
import kotlin.math.roundToInt

private val FEELINGS = mapOf(Feeling.bad to R.string.feel_bad, Feeling.ok to R.string.feel_ok, Feeling.great to R.string.feel_great)

/** Asks how a session felt. Pressing the same answer again takes it back. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Feelings(ui: Ui, entry: Entry, modifier: Modifier = Modifier, oneRow: Boolean = false) = FlowRow(modifier, Arrangement.spacedBy(10.dp), Arrangement.spacedBy(8.dp), maxItemsInEachRow = if (oneRow) 3 else Int.MAX_VALUE) {
    val p = LocalPalette.current
    for ((feeling, name) in FEELINGS) {
        val on = entry.feeling == feeling
        Box(
            Modifier.press(role = Role.Checkbox, ring = 99.dp) { ui.app.store.rate(entry.id, if (on) null else feeling) }.semantics(mergeDescendants = true) { this[SemanticsProperties.Selected] = on }
                .drawBehind { val r = CornerRadius(size.height / 2); if (on) drawRoundRect(p.ink.value, cornerRadius = r) else drawRoundRect(p.ink.value, Offset(.75.dp.toPx(), .75.dp.toPx()), androidx.compose.ui.geometry.Size(size.width - 1.5.dp.toPx(), size.height - 1.5.dp.toPx()), r, Stroke(1.5.dp.toPx())) }
                .then(if (oneRow) Modifier.weight(1f, false) else Modifier).defaultMinSize(84.dp, 48.dp).padding(horizontal = if (oneRow) 10.dp else 20.dp, vertical = 8.dp), Alignment.Center,
        ) { T(stringResource(name), weight = 640, line = 1.3f, fit = oneRow, oneLine = oneRow, color = { if (on) p.cloth.value else p.ink.value }) }
    }
}

/** "34 min", "2 hours", "2 h 5 min" */
@Composable
private fun time(minutes: Float): String = minutes.roundToInt().let { if (it >= 60 && it % 60 == 0) spoken(it) else if (it > 60) stringResource(R.string.unit_hours_minutes_short, it / 60, it % 60) else stringResource(R.string.unit_minutes_short, max(it, 1)) }

@Composable
private fun whenDone(at: Long): String {
    val locale = LocalConfiguration.current.locales[0]; val context = LocalContext.current
    val zone = Instant.ofEpochMilli(at).atZone(ZoneId.systemDefault()); val today = LocalDate.now()
    val clock = android.text.format.DateFormat.getTimeFormat(context).format(java.util.Date(at))
    return when (zone.toLocalDate()) {
        today -> stringResource(R.string.you_today, clock)
        today.minusDays(1) -> stringResource(R.string.you_yesterday, clock)
        else -> "${zone.format(DateTimeFormatter.ofPattern(android.text.format.DateFormat.getBestDateTimePattern(locale, if (zone.year == today.year) "MMMd" else "yMMMd"), locale))}, $clock"
    }
}

/** You: the week is the same sheet, higher where you rested longer. Under it is what you keep, and how it was. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun You(ui: Ui, at: Layout, mini: Boolean) {
    val app = ui.app; val history = app.store.history; val density = LocalDensity.current
    val bottom = with(density) { WindowInsets.navigationBarsIgnoringVisibility.getBottom(this).toDp() }
    // Up here, since the columns are made anew when the window changes under the question.
    val denied = stringResource(R.string.health_denied, Health.NAME)
    val askHealth = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { if (it) app.store.chooseHealth(true); ui.toast = if (it) null else denied }
    val days = week(history); val sum = days.sum(); val row = streak(history)
    Column(Modifier.testTag("you")) {
        Box(Modifier.fillMaxWidth()) {
            Column(Modifier.onSizeChanged { ui.words = with(density) { it.height.toDp().value } }.padding(start = at.pad.dp, end = at.pad.dp, top = (at.word[1] + if (at.low) 8 else 20).dp)) {
                H(if (sum > 0) stringResource(R.string.you_week, time(sum)) else stringResource(R.string.you_week_none), (at.W * .044f).coerceIn(38f, 60f), spacing = -.035f)
                val total = if (history.isEmpty()) stringResource(R.string.you_none) else
                    stringResource(R.string.you_total, time(history.sumOf { it.seconds } / 60f), pluralStringResource(R.plurals.unit_sessions, history.size, history.size)) + if (row > 1) " " + pluralStringResource(R.plurals.unit_days_in_a_row, row, row) else ""
                T(total, Modifier.padding(top = 12.dp), 19f, line = 1.45f)
            }
            Week(at, days, Modifier.padding(top = (weekAt(ui, at) + at.roll + 30).dp))
        }
        Pair(at, 56.dp, 0.dp, first = { Kept(ui, true) }, second = { Kept(ui, false) })
        Felt(at, history)
        Pair(at, 20.dp, 24.dp, first = { Recent(ui, history) }) {
            H(stringResource(R.string.you_settings), 31f)
            T(stringResource(R.string.you_stored), Modifier.padding(top = 18.dp))
            if (Health.isThere(app)) HealthSwitch(ui.app.store) { askHealth.launch(Health.PERMISSION) }
            T(stringResource(R.string.you_write), Modifier.padding(top = 18.dp))
            FlowRow(Modifier.padding(top = 8.dp), Arrangement.spacedBy(32.dp)) {
                Feedback(ui)
                Out(ui, stringResource(R.string.you_credits), "https://useyawn.com/credits")
                Out(ui, stringResource(R.string.you_privacy), PRIVACY)
                Out(ui, stringResource(R.string.you_support), "https://useyawn.com/support.html")
                if (history.isNotEmpty()) Quiet(stringResource(R.string.you_clear)) { ui.question = "clear" }
            }
        }
        Spacer(Modifier.height(bottom + 32.dp + if (mini) 72.dp else 0.dp))
    }
}

/** It goes on once the permission is there. */
@Composable
private fun HealthSwitch(store: Store, ask: () -> Unit) = Column(Modifier.padding(top = 8.dp).testTag("health")) {
    Switch(stringResource(R.string.health_save, Health.NAME), store.health) { if (it) ask() else store.chooseHealth(false) }
    T(stringResource(R.string.health_note, Health.NAME))
}

@Composable
private fun Week(at: Layout, days: List<Float>, modifier: Modifier) {
    val locale = LocalConfiguration.current.locales[0]; val today = LocalDate.now().dayOfWeek.value - 1; val label = stringResource(R.string.you_days_label)
    val short = if (at.phone && LocalDensity.current.fontScale > 1.3f) TextStyle.NARROW_STANDALONE else TextStyle.SHORT_STANDALONE
    Row(modifier.fillMaxWidth().padding(horizontal = (if (at.phone) 8f else at.pad).dp).semantics { contentDescription = label }) {
        days.forEachIndexed { i, minutes ->
            val day = java.time.DayOfWeek.of(i + 1)
            // Portugal's short names are whole words ("domingo"): "dom" is what people write.
            val said = "${day.getDisplayName(TextStyle.FULL_STANDALONE, locale)}: ${spokenOrNone(minutes)}"
            Column(Modifier.weight(1f).clearAndSetSemantics { contentDescription = said }, horizontalAlignment = Alignment.CenterHorizontally) {
                T(if (minutes > 0) "${max(1, minutes.roundToInt())}" else " ", size = (at.W * .02f).coerceIn(17f, 30f), weight = 640, fit = true, oneLine = true)
                T(day.getDisplayName(short, locale).let { if (locale.toLanguageTag().startsWith("pt-PT")) it.take(3) else it }, Modifier.padding(horizontal = 3.dp), weight = if (i == today) 640 else 440, underline = if (i == today) 2f else 0f, fit = true, oneLine = true)
            }
        }
    }
}
@Composable
private fun spokenOrNone(minutes: Float) = if (minutes > 0) spoken(max(1, minutes.roundToInt())) else "0"

/** The two lists of what you keep: favorites, latest first, and downloads with their sizes. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ColumnScope.Kept(ui: Ui, favorites: Boolean) {
    val app = ui.app; val dl = app.downloads; val context = LocalContext.current
    H(stringResource(if (favorites) R.string.favorites_title else R.string.downloads_title), 31f, Modifier.testTag(if (favorites) "favorites" else "downloads"))
    val all = if (favorites) app.store.favorites.mapNotNull { app.session(it) } else app.sessions.filter { it.id in dl.ids }
    if (!favorites && dl.bytes > 0) T(stringResource(R.string.downloads_size, Formatter.formatShortFileSize(context, dl.bytes)), Modifier.padding(top = 14.dp))
    if (all.isEmpty()) T(stringResource(if (favorites) R.string.favorites_empty else R.string.downloads_empty), Modifier.padding(top = 14.dp))
    Column(Modifier.padding(top = 6.dp)) {
        all.forEach { s ->
            key(s.id) {
                val state = dl.state(s.id)
                ListRow(ui, s, if (favorites) voice(s) else if (state is Dl.Done) Formatter.formatShortFileSize(context, state.bytes) else dlText(state))
            }
        }
    }
    if (!favorites) FlowRow(Modifier.padding(top = 6.dp), Arrangement.spacedBy(32.dp)) {
        Switch(stringResource(R.string.downloads_wifi_only), app.store.wifiOnly) { app.store.chooseWifiOnly(it) }
        if (all.isNotEmpty()) Quiet(stringResource(R.string.downloads_remove_all)) { ui.question = "downloads" }
    }
}

private const val SHOWN = 20

/** How the latest sessions felt: one dot each, oldest first, higher for better. */
@Composable
private fun Felt(at: Layout, history: List<Entry>) = Column(Modifier.padding(horizontal = at.pad.dp).padding(top = 56.dp, bottom = 40.dp).widthIn(max = 760.dp)) {
    val rated = history.filter { it.feeling != null }.take(SHOWN).reversed(); val paint = ink; val cloth = LocalPalette.current.cloth
    H(stringResource(R.string.you_felt), 31f)
    T(if (rated.isEmpty()) stringResource(R.string.you_felt_none) else pluralStringResource(R.plurals.you_felt_latest, rated.size, rated.size), Modifier.padding(top = 16.dp))
    if (rated.isNotEmpty()) Row(Modifier.padding(top = 14.dp)) {
        val rows = listOf(Feeling.great, Feeling.ok, Feeling.bad); val high = with(LocalDensity.current) { maxOf(40.dp, 26.dp * fontScale) }
        Column(Modifier.padding(end = 16.dp).widthIn(max = 160.dp)) { rows.forEach { Box(Modifier.height(high), Alignment.CenterStart) { T(stringResource(FEELINGS.getValue(it)), line = 1.2f, oneLine = true, fit = true) } } }
        Canvas(Modifier.weight(1f).height(high * 3)) {
            val step = size.width / SHOWN; val rtl = layoutDirection == androidx.compose.ui.unit.LayoutDirection.Rtl
            for (y in 0..2) drawLine(paint().copy(alpha = .26f), Offset(0f, (y + .5f) * high.toPx()), Offset(size.width, (y + .5f) * high.toPx()), 1.dp.toPx())
            rated.forEachIndexed { x, e ->
                val c = Offset(((x + .5f) * step).let { if (rtl) size.width - it else it }, (rows.indexOf(e.feeling) + .5f) * high.toPx())
                drawCircle(cloth.value, 8.dp.toPx(), c)
                drawCircle(paint(), 6.dp.toPx(), c)
            }
        }
        Column(Modifier.padding(start = 16.dp)) { rows.forEach { row -> Box(Modifier.height(high), Alignment.CenterEnd) { T("${rated.count { it.feeling == row }}", weight = 640, line = 1.2f, tabular = true) } } }
    }
}

@Composable
private fun Recent(ui: Ui, history: List<Entry>) {
    H(stringResource(R.string.you_recent), 31f)
    if (history.isEmpty()) {
        T(stringResource(R.string.you_recent_none), Modifier.padding(top = 18.dp))
        Quiet(stringResource(R.string.you_find)) { ui.open(Page.rest) }
    } else Column(Modifier.padding(top = 10.dp)) {
        history.take(10).forEach { e ->
            key(e.id) {
                Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), Arrangement.spacedBy(20.dp), Alignment.CenterVertically) {
                    Column(Modifier.weight(1f).semantics(mergeDescendants = true) { }) {
                        // What a session is called now, in this language; what it was called then if it is gone.
                        T(if (e.timer) stringResource(R.string.nav_timer) else ui.app.session(e.sessionId)?.title ?: e.title, weight = 640, line = 1.35f)
                        T("${time(max(1f, e.seconds / 60f))} · ${whenDone(e.at)}", line = 1.35f)
                    }
                    var menu by remember { mutableStateOf(false) }
                    val names = FEELINGS.keys.toList(); val none = stringResource(R.string.feel_none); val texts = names.map { stringResource(FEELINGS.getValue(it)) }
                    val said = e.feeling?.let { texts[names.indexOf(it)] }
                    Box(Modifier.widthIn(max = 140.dp)) {
                        Quiet(said ?: none, describe = if (said == null) "$none ${e.title}" else "$said. ${e.title}", weight = if (said == null) 440 else 640) { menu = true }
                        if (menu) Menu(listOf(none) + texts, names.indexOf(e.feeling) + 1, { menu = false }) { ui.app.store.rate(e.id, if (it == 0) null else names[it - 1]) }
                    }
                }
            }
        }
    }
}

// Questions

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Questions(ui: Ui) {
    val app = ui.app
    @Composable fun answers(yes: String, no: String, onYes: () -> Unit, onNo: () -> Unit) = FlowRow(Modifier.padding(top = 10.dp), Arrangement.spacedBy(22.dp), Arrangement.spacedBy(6.dp), itemVerticalAlignment = Alignment.CenterVertically) {
        Go(yes, icon = null, onClick = onYes)
        Quiet(no, onClick = onNo)
    }
    if (ui.wants.isNotEmpty()) {
        val all = ui.wants; val close = { ui.wants = emptyList() }
        Ask(stringResource(R.string.downloads_use_mobile), close) {
            // Not now is not never: it waits for Wi-Fi.
            answers(stringResource(R.string.downloads_use_mobile_yes), stringResource(R.string.downloads_wifi_only), { close(); all.forEach { app.downloads.start(it, true) } }) { close(); all.forEach { app.downloads.start(it, false) } }
        }
    }
    val close = { ui.question = null }
    when (ui.question) {
        "clear" -> Ask(stringResource(R.string.you_clear_ask), close) {
            T(stringResource(R.string.you_clear_warning))
            answers(stringResource(R.string.you_clear_keep), stringResource(R.string.you_clear_yes), close) { app.store.clearHistory(); close() }
        }
        "downloads" -> Ask(stringResource(R.string.downloads_remove_all_ask), close) {
            answers(stringResource(R.string.common_cancel), stringResource(R.string.downloads_remove_all), close) { app.downloads.removeAll(); close() }
        }
        "length" -> Ask(stringResource(R.string.timer_custom), close) {
            val now = app.timer.settings.minutes
            var h by rememberSaveable(stateSaver = TextFieldValue.Saver) { mutableStateOf(TextFieldValue("${now / 60}")) }
            var m by rememberSaveable(stateSaver = TextFieldValue.Saver) { mutableStateOf(TextFieldValue("${now % 60}")) }
            Row(horizontalArrangement = Arrangement.spacedBy(28.dp)) {
                Number(stringResource(R.string.timer_hours), h) { h = it }
                Number(stringResource(R.string.timer_minutes), m) { m = it }
            }
            val minutes = (h.text.toIntOrNull() ?: 0) * 60 + (m.text.toIntOrNull() ?: 0)
            answers(stringResource(R.string.timer_set), stringResource(R.string.common_cancel), {
                if (minutes > 0) app.timer.update(app.timer.settings.copy(minutes = minutes.coerceAtMost(LONGEST_TIMER), open = false))
                close()
            }, close)
        }
    }
}

@Composable
private fun Number(name: String, value: TextFieldValue, onChange: (TextFieldValue) -> Unit) = Column {
    val paint = ink
    BasicTextField(
        value, { next -> if (next.text.length <= 2 && next.text.all(Char::isDigit)) onChange(next) }, Modifier.width(96.dp).semantics { contentDescription = name }.drawBehind { drawLine(paint(), Offset(0f, size.height), Offset(size.width, size.height), 2.dp.toPx()) },
        textStyle = style(textSize(44f), 620, 1.2f, tabular = true, align = TextAlign.Center).copy(color = paint()), singleLine = true, cursorBrush = SolidColor(paint()),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        // A press on the number is there to change it.
        interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }.also { touch ->
            androidx.compose.runtime.LaunchedEffect(touch) { touch.interactions.collect { if (it is androidx.compose.foundation.interaction.FocusInteraction.Focus) onChange(value.copy(selection = TextRange(0, value.text.length))) } }
        },
    )
    T(name, Modifier.padding(top = 6.dp).widthIn(max = 110.dp), fit = true, oneLine = true)
}
