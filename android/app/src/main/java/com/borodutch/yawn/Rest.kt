package com.borodutch.yawn

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsDraggedAsState
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsIgnoringVisibility
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.roundToInt

/* Home and the timer: one control, the sheet itself. From top to bottom: the kind (the menu), how long (the sheet and its ruler),
   which one and the way in (the band). Below them the page goes on over the sheet: about this recording, and everything else there is. */

val MARK_NAMES = mapOf(
    1 to R.string.length_1, 2 to R.string.length_2, 3 to R.string.length_3, 5 to R.string.length_5, 7 to R.string.length_7, 10 to R.string.length_10, 15 to R.string.length_15, 20 to R.string.length_20, 25 to R.string.length_25, 30 to R.string.length_30,
    45 to R.string.length_45, 60 to R.string.length_60, 90 to R.string.length_90, 120 to R.string.length_120, 180 to R.string.length_180, 240 to R.string.length_240,
)

/** "10 minutes", "2 hours", "5 h 30 min" */
@Composable
fun spoken(minutes: Int) = when {
    minutes < 60 -> pluralStringResource(R.plurals.unit_minutes, minutes, minutes)
    minutes % 60 == 0 -> pluralStringResource(R.plurals.unit_hours, minutes / 60, minutes / 60)
    else -> stringResource(R.string.unit_hours_minutes_short, minutes / 60, minutes % 60)
}
/** "10 min", "5 h 30 min" */
@Composable
fun short(minutes: Int) = if (minutes < 60 || minutes % 60 == 0 && minutes <= 240) stringResource(R.string.unit_minutes_short, minutes) else stringResource(R.string.unit_hours_minutes_short, minutes / 60, minutes % 60)
@Composable
fun voice(s: Session) = if (s.open) s.voice else stringResource(R.string.session_voice_ai, s.voice)
@Composable
fun readBy(s: Session): String {
    val by = stringResource(if (s.open) R.string.session_read_by else R.string.session_read_by_ai, s.voice)
    return if (LocalConfiguration.current.locales[0].language == "en") by else "$by · ${stringResource(R.string.session_in_english)}"
}

/** The clock of a timer or a recording, as often as it changes. */
@Composable
fun ticking(running: Boolean, vararg keys: Any?, value: () -> Double): Double {
    var now by remember(*keys) { mutableStateOf(value()) }
    LaunchedEffect(running, *keys) { while (true) { now = value(); if (!running) break; delay(250); withFrameNanos { } } } // out of sight there are no frames, and this rests
    return now
}
@Composable
fun timerNow(timer: Timer) = ticking(timer.running, timer.sitting) { timer.now().let { if (it.open) it.elapsed else kotlin.math.ceil(it.left) } }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Rest(ui: Ui, at: Layout, bed: Bed, head: Header, mini: String?) {
    val density = LocalDensity.current
    val bottom = with(density) { WindowInsets.navigationBarsIgnoringVisibility.getBottom(this).toDp() }
    val left = timerNow(ui.app.timer)
    val pos = position(ui, left.toFloat())
    Column {
        Box(Modifier.fillMaxWidth().heightIn(min = at.H.dp)) {
            Grip(ui, at, bed, pos, left)
            if (at.side) Ruler(ui, at, pos)
            when {
                at.low -> {
                    // A phone on its side: the bed on the left, everything else on the right.
                    // The button is on the first screen, if that takes no more than a little smaller type. Large text scrolls.
                    Squeeze(at.H.dp - at.word[1].dp - bottom - 12.dp, Modifier.padding(start = at.col.dp, end = at.pad.dp, top = at.word[1].dp, bottom = bottom + 12.dp), if (density.fontScale > 1.3f) 1f else .75f, true, ui.page, ui.app.store.pillar) { Column {
                        val k = density.density / LocalDensity.current.density
                        val hem = (at.lo - (at.lo - at.hi) * pos.coerceIn(0f, ui.steps.toFloat()) / ui.steps - at.word[1]) * k
                        if (ui.timing) UnderHem(hem, at.roll * k, listOf({ TimerWhat(ui, left, if (at.tight) 24f else 28f, false) }, { TimerOptions(ui, false, 1) }, { TimerOptions(ui, false, 2) }))
                        else UnderHem(hem, at.roll * k, ui.near.take(if (at.H < 430) 3 else 4).let { if (ui.session in it || ui.session == null) it else it.dropLast(1) + ui.session!! }.map { s -> { NearRow(ui, at, s, false) } })
                        Spacer(Modifier.weight(1f).heightIn(min = 8.dp))
                        Start(ui, at, mini)
                    } }
                }
                at.side -> Row(Modifier.padding(start = at.pad.dp, end = at.pad.dp, top = (at.foot + 40).dp, bottom = bottom + 24.dp + if (mini != null) 72.dp else 0.dp)) {
                    Column(Modifier.width((at.col - at.pad).dp).padding(end = 40.dp)) {
                        H(if (ui.timing) stringResource(R.string.timer_options) else stringResource(R.string.rest_closest, spoken(ui.minutes)), 17f, Modifier.padding(bottom = 10.dp), 0f)
                        if (ui.timing) TimerOptions(ui, true) else ui.near.forEach { key(it.id) { NearRow(ui, at, it, true) } }
                    }
                    Column(Modifier.weight(1f), Arrangement.spacedBy(22.dp)) {
                        if (ui.timing) TimerWhat(ui, left, 37f, true) else ui.session?.let { s ->
                            Column(Modifier.testTag("what")) {
                                H(s.short, 37f)
                                T(s.hook, Modifier.padding(top = 10.dp), 18f, line = 1.42f)
                                T("${spoken(s.minutes)}, ${readBy(s)}", size = 18f, line = 1.42f)
                            }
                        }
                        Start(ui, at, mini)
                    }
                }
                else -> Column(Modifier.heightIn(min = at.H.dp).padding(start = at.pad.dp, end = at.pad.dp, top = (maxOf(at.foot, at.fold) + 18).dp, bottom = bottom + 24.dp + if (mini != null) 72.dp else 0.dp)) {
                    if (ui.timing) {
                        TimerWhat(ui, left, if (at.phone) 38f else 40f, at.H > if (mini == null) 820 else 900)
                        TimerOptions(ui, false, if (at.phone) 3 else 0)
                    } else {
                        // Too low for four sessions: three, the picked one among them.
                        val few = at.H - at.foot < 346 + if (mini != null) 72 else 0
                        val near = ui.near; val s = ui.session
                        (if (!few || near.size < 4) near else if (s == near[3]) near.take(2) + s else near.take(3)).forEach { key(it.id) { NearRow(ui, at, it, false) } }
                    }
                    Spacer(Modifier.weight(1f).heightIn(min = 14.dp))
                    if (!ui.timing || mini == null) Start(ui, at, mini)
                }
            }
        }
        if (!ui.timing) {
            ui.session?.let { About(ui, at, it) }
            Method(ui, at)
        }
        FlowRow(Modifier.padding(start = at.pad.dp, end = at.pad.dp, top = 24.dp, bottom = bottom + 32.dp + if (mini != null) 72.dp else 0.dp), Arrangement.spacedBy(32.dp)) {
            Out(ui, stringResource(R.string.you_credits), "https://useyawn.com/credits")
            Feedback(ui)
        }
    }
}

/** What the hem would cross moves under it, and so does everything below that. */
@Composable
private fun UnderHem(hem: Float, roll: Float, parts: List<@Composable () -> Unit>) {
    val pushes = remember(parts.size) { List(parts.size) { mutableStateOf<Int?>(null) } }
    Layout({
        parts.forEachIndexed { i, part ->
            val push = pushes[i].value
            val by = if (push == null) null else animateIntAsState(push, if (moves()) spring(.75f, Spring.StiffnessMediumLow) else tween(0), label = "")
            Box(Modifier.offset { IntOffset(0, if (by == null) 0 else by.value - pushes[i].value!!) }) { part() }
        }
    }) { all, space ->
        val placed = all.map { it.measure(space.copy(minHeight = 0)) }
        val tops = placed.runningFold(0) { y, it -> y + it.height }
        val first = placed.indices.firstOrNull { tops[it + 1] > (hem - 8).dp.toPx() } ?: placed.size
        val push = if (first < placed.size) ((hem + roll * 1.4f + 8).dp.roundToPx() - tops[first]).coerceAtLeast(0) else 0
        placed.indices.forEach { pushes[it].value = if (it < first) 0 else push }
        layout(placed.maxOf { it.width }, tops.last() + push) { placed.forEachIndexed { i, it -> it.placeRelative(0, tops[i] + if (i < first) 0 else push) } }
    }
}

/** The part of the hem you can hold. A pull moves the sheet, a push of the wheel or the arrow keys too, and TalkBack has it as a slider. */
@Composable
private fun Grip(ui: Ui, at: Layout, bed: Bed, pos: Float, left: Double) {
    val view = LocalView.current; val density = LocalDensity.current
    val timer = ui.app.timer; val open = ui.timing && timer.sitting.open
    val minutes = if (!ui.timing) ui.minutes else if (timer.active) (left / 60).let { kotlin.math.ceil(it).toInt().coerceAtLeast(1) } else timer.settings.minutes
    val steps by rememberUpdatedState(ui.steps); val here by rememberUpdatedState(pos); val step by rememberUpdatedState((at.lo - at.hi) / ui.steps * density.density)
    val touch = remember { MutableInteractionSource() }
    val held by touch.collectIsDraggedAsState(); val focused by touch.collectIsFocusedAsState()
    fun move(to: Float) {
        val next = to.coerceIn(0f, steps.toFloat())
        if (crossed(ui.hand ?: here, next)) view.tick()
        ui.hand = next
        ui.length(minutesAt(next))
    }
    fun set(next: Int) { ui.hand = null; ui.length(next.coerceIn(1, MARKS[steps])); view.tick() }
    val name = stringResource(R.string.rest_how_long); val says = if (open) stringResource(R.string.timer_open) else spoken(minutes)
    val bar = 44.dp; val color = ink; val still = ui.timing && timer.active && open
    Box(
        Modifier.offset { IntOffset(0, ((bed.hem - 40) * density.density).roundToInt()) }.width((if (at.columns) at.col - 12 else at.W).dp).height((112 + at.roll + 20 * (density.fontScale - 1).coerceAtLeast(0f)).dp)
            .draggable(rememberDraggableState { move((ui.hand ?: here) - it / step) }, Orientation.Vertical, enabled = !still, interactionSource = touch, startDragImmediately = false, onDragStopped = { velocity ->
                // Let go in motion it goes on a little, and then it settles on a whole length.
                val to = ((ui.hand ?: here) - velocity / step * .08f).coerceIn(0f, steps.toFloat())
                ui.length(minutesAt(to))
                ui.hand = null
            })
            .onKeyEvent {
                if (it.type != KeyEventType.KeyDown) return@onKeyEvent false
                when (it.key) { Key.DirectionUp -> set(if (minutes < 20) minutes + 1 else minutes + 5); Key.DirectionDown -> set(if (minutes <= 20) minutes - 1 else minutes - 5); else -> return@onKeyEvent false }
                true
            }
            .focusable(!still, touch)
            .testTag("grip")
            .semantics {
                contentDescription = name
                stateDescription = says
                progressBarRangeInfo = ProgressBarRangeInfo(here, 0f..steps.toFloat(), steps - 1)
                setProgress { to -> set(MARKS[to.roundToInt().coerceIn(0, steps)]); true }
            },
    ) {
        Row(
            Modifier.padding(top = (52 + at.roll).dp - 12.dp).heightIn(min = 30.dp).then(if (at.side) Modifier.padding(start = at.pad.dp) else if (at.low) Modifier.fillMaxWidth().padding(end = 24.dp) else Modifier.fillMaxWidth()).clearAndSetSemantics { },
            Arrangement.spacedBy(12.dp, if (at.side) Alignment.Start else if (at.low) Alignment.End else Alignment.CenterHorizontally), Alignment.CenterVertically,
        ) {
            val text = if (open) stringResource(R.string.timer_open) else short(minutes)
            // In the middle is the bar: what stands beside it does not count.
            if (!at.columns && density.fontScale < 1.5f) Box(Modifier.graphicsLayer { alpha = 0f }) { T(text, weight = 640, oneLine = true) }
            val wide by animateDpAsState(if (held) 54.dp else bar, label = "")
            Box(Modifier.width(wide).height(6.dp).drawBehind {
                drawRoundRect(color().copy(alpha = if (held || focused) 1f else .5f), cornerRadius = CornerRadius(size.height / 2))
                if (focused) drawRoundRect(color(), Offset(-6.dp.toPx(), -6.dp.toPx()), Size(size.width + 12.dp.toPx(), size.height + 12.dp.toPx()), CornerRadius(9.dp.toPx()), Stroke(3.dp.toPx()))
            })
            T(text, weight = 640, oneLine = true)
            if (at.side && at.word[2] > 330 && density.fontScale < 1.5f) T(stringResource(R.string.rest_pull), Modifier.weight(1f, false), oneLine = true)
        }
    }
}

/** Beside the bed: the lengths, each at the height the sheet has for it. */
@Composable
private fun Ruler(ui: Ui, at: Layout, pos: Float) {
    val density = LocalDensity.current; val row = (at.lo - at.hi) / ui.steps
    val line = with(density) { textSize(17f).toDp().value } * 1.35f
    // Too low for all of them: the one the sheet is at and as many of the others as there is room for.
    val chosen = pos.roundToInt()
    val shown = remember(ui.steps, row, line, chosen) {
        val all = mutableListOf(chosen)
        for (i in listOf(ui.steps, 0) + (0..ui.steps)) if (i != chosen && all.all { abs(it - i) * row >= line * if (it == chosen) 1.25f else 1f }) all += i
        all.toSet()
    }
    for (i in 0..ui.steps) if (i in shown) key(i) {
        val under = i < pos - .001f; val here = abs(i - pos) < .01f
        val by by animateDpAsState(if (under) (at.roll * 1.2f).dp else 0.dp, if (moves()) spring(.6f, Spring.StiffnessMediumLow) else tween(0), label = "")
        val height = maxOf(row, line)
        val name = stringResource(MARK_NAMES.getValue(MARKS[i])); val says = spoken(MARKS[i])
        Row(
            Modifier.padding(start = at.col.dp, end = at.pad.dp).offset { IntOffset(0, ((at.lo - row * i - (row + height) / 2 + by.value) * density.density).roundToInt()) }.fillMaxWidth().height(height.dp)
                .press { ui.hand = null; ui.length(MARKS[i]) }.semantics(mergeDescendants = true) { contentDescription = says; this[SemanticsProperties.Selected] = here },
            Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
        ) {
            val size = if (here) (row / 1.2f / density.fontScale).coerceIn(20f, 27f) else 17f
            T("${MARKS[i]}", Modifier.wrapContentHeight(unbounded = true).widthIn(min = if (density.fontScale > 1.3f) 60.dp else 38.dp), size, if (here) 640 else 440, 1f, oneLine = true, tabular = true)
            T(name, Modifier.weight(1f).wrapContentHeight(unbounded = true), size, if (here) 640 else 440, 1f, oneLine = true, fit = true)
        }
    }
}

/** One of the sessions closest to the length. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun NearRow(ui: Ui, at: Layout, s: Session, wide: Boolean) {
    val on = s == ui.session; val loved = ui.app.store.isFavorite(s.id)
    val dim = if (!ui.app.downloads.ready(s)) .42f else if (on) 1f else .78f
    val weight = if (on) 640 else 440; val narrow = (if (wide) at.col - at.pad - 40 else at.text) / LocalDensity.current.fontScale < if (wide) 360 else 290
    Row(
        Modifier.fillMaxWidth().press(role = Role.RadioButton) { ui.pick(s) }.semantics(mergeDescendants = true) { this[SemanticsProperties.Selected] = on }.testTag("near")
            .heightIn(min = if (wide) 48.dp else 44.dp).graphicsLayer { alpha = dim }.padding(vertical = 4.dp),
        Arrangement.spacedBy(14.dp), Alignment.CenterVertically,
    ) {
        T("${s.minutes}", Modifier.widthIn(min = 28.dp), 18f, weight, 1.3f)
        Column(Modifier.weight(1.4f)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                T(s.listName, Modifier.weight(1f, false), 18f, weight, 1.25f, simple = true)
                if (loved) { val said = stringResource(R.string.favorites_title); Box(Modifier.semantics { contentDescription = said }) { Icon("loved", 15.dp) } }
            }
            // No room beside it for whose voice it is: under it, or on a low screen in the player.
            if (narrow && !at.low) T(voice(s), size = 15f, line = 1.3f)
        }
        if (!narrow) T(voice(s), if (wide) Modifier.weight(1f) else Modifier.widthIn(max = (at.W * if (at.low) .24f else .45f).dp), 17f, line = 1.25f, align = if (wide) TextAlign.Start else TextAlign.End)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Start(ui: Ui, at: Layout, mini: String?) {
    val app = ui.app; val scope = rememberCoroutineScope(); val density = LocalDensity.current
    val s = ui.session
    app.store.positionsVersion // the label follows it
    val text = stringResource(
        if (ui.timing) when (app.timer.status) { Sitting.Status.running -> R.string.rest_open; Sitting.Status.paused -> R.string.rest_resume; else -> R.string.rest_start }
        else if (s != null && app.deck.session?.id == s.id && app.deck.on) R.string.rest_open else if (s != null && app.store.resumeAt(s) > 0) R.string.rest_resume else R.string.rest_start,
    )
    val height = if (at.low) 52.dp else 64.dp
    if (!ui.timing && s == null) return
    val length = ui.timing && (at.low || at.phone) && !app.timer.active; val room = at.text / density.fontScale > 270
    val beside = !at.phone && !at.columns && at.text / density.fontScale > 600
    @Composable fun links(modifier: Modifier = Modifier) = FlowRow(modifier, Arrangement.spacedBy(26.dp, if (at.phone) Alignment.CenterHorizontally else Alignment.Start)) {
        if (!ui.timing) Quiet(stringResource(R.string.rest_about)) { scope.launch { if (moves()) ui.scroll.animateScrollTo((at.H * density.density).roundToInt(), tween(700)) else ui.scroll.scrollTo((at.H * density.density).roundToInt()) } }
        if (length && !at.low) Quiet(stringResource(R.string.timer_custom)) { ui.question = "length" }
        if (!at.columns) Feedback(ui)
    }
    Column {
        @Composable fun go() = Row((if (beside) Modifier else Modifier.fillMaxWidth()).testTag("go"), Arrangement.spacedBy(if (at.phone) 6.dp else 14.dp), Alignment.CenterVertically) {
            Go(text, if (at.phone && !at.low) Modifier.weight(1f) else Modifier.weight(1f, false).widthIn(min = 150.dp),
                if (at.low && density.fontScale > 1.3f) null else "play", height, // large text needs the room of the sign
                describe = if (ui.timing) null else stringResource(R.string.session_play, s!!.title)) { if (ui.timing) ui.sit() else ui.listen(s!!) }
            if (!ui.timing) { Heart(ui, s!!); Load(ui, s) }
            else if (length && at.low && room) Quiet(stringResource(R.string.timer_custom), Modifier.weight(1f, false)) { ui.question = "length" }
        }
        // Long words go under the button instead.
        if (beside) FlowRow(horizontalArrangement = Arrangement.spacedBy(26.dp), itemVerticalAlignment = Alignment.CenterVertically) { go(); links() } else go()
        if (length && at.low && !room) Quiet(stringResource(R.string.timer_custom)) { ui.question = "length" }
        if (!beside && !at.low && !(ui.timing && at.columns) && !(at.phone && mini != null)) links(if (at.phone) Modifier.align(Alignment.CenterHorizontally) else Modifier)
    }
}

// Keeping a session: the heart and the download

@Composable
fun Heart(ui: Ui, s: Session, modifier: Modifier = Modifier) {
    val loved = ui.app.store.isFavorite(s.id); val view = LocalView.current
    val name = stringResource(if (loved) R.string.favorite_remove else R.string.favorite_add)
    IconButton(if (loved) "loved" else "heart", "$name: ${s.short}", modifier) { view.tick(); ui.app.store.toggleFavorite(s.id) }
}

@Composable
fun dlText(state: Dl): String = when (state) {
    Dl.None -> stringResource(R.string.download_start)
    is Dl.Waiting -> stringResource(if (state.wifi) R.string.download_waiting_wifi else R.string.download_waiting)
    is Dl.Progress -> stringResource(R.string.download_progress, state.percent)
    is Dl.Done -> stringResource(R.string.download_done)
    is Dl.Failed -> stringResource(if (state.noSpace) R.string.download_no_space else R.string.download_failed)
}

@Composable
fun Load(ui: Ui, s: Session, modifier: Modifier = Modifier) {
    val dl = ui.app.downloads; val state = dl.state(s.id); var menu by remember { mutableStateOf(false) }
    val failed = (state as? Dl.Failed)?.let { dlText(it) }
    val name = "${dlText(state)}: ${s.short}"
    Box(modifier) {
        Box(
            Modifier.press(ring = 99.dp) { if (state is Dl.None || state is Dl.Failed) { if (failed != null) ui.toast = null; ui.download(listOf(s)) } else menu = true }.semantics { contentDescription = name }
                .widthIn(min = 48.dp).heightIn(min = 48.dp), Alignment.Center,
        ) {
            when (state) {
                Dl.None -> Icon("load")
                is Dl.Waiting -> Ring(null)
                is Dl.Progress -> Ring(state.percent)
                is Dl.Done -> Icon("check")
                is Dl.Failed -> { Icon("load"); T("!", Modifier.align(Alignment.TopEnd).padding(end = 6.dp), 15f, 700, 1f) }
            }
        }
        if (menu) Menu(listOf(stringResource(if (state is Dl.Done) R.string.download_remove else R.string.download_cancel)), null, { menu = false }) { dl.remove(s.id) }
    }
    // Say it once when it goes wrong.
    LaunchedEffect(failed) { if (failed != null && ui.wants.isEmpty()) ui.toast = failed }
}

// The timer

@Composable
private fun TimerWhat(ui: Ui, left: Double, size: Float, text: Boolean) {
    val timer = ui.app.timer; val s = timer.settings
    Column(Modifier.testTag("what")) {
        val open = if (timer.active) timer.sitting.open else s.open
        H(if (timer.active && open) clock(left) else if (timer.active) stringResource(R.string.player_left, clock(left)) else if (open) stringResource(R.string.timer_open) else spoken(s.minutes), size, tabular = timer.active)
        if (text) T(stringResource(if (open) R.string.timer_about_open else if (s.endBell) R.string.timer_about_both else R.string.timer_about_start), Modifier.padding(top = 8.dp), 18f, line = 1.42f)
    }
}

/** A name and what is chosen for it. */
@Composable
fun Choice(name: String, options: List<String>, chosen: Int, column: Boolean = false, onPick: (Int) -> Unit) {
    var menu by remember { mutableStateOf(false) }
    Box {
        Row(
            Modifier.press(role = Role.DropdownList) { menu = true }.semantics(mergeDescendants = true) { stateDescription = options[chosen] }.heightIn(min = 48.dp), Arrangement.spacedBy(8.dp), Alignment.CenterVertically,
        ) {
            T(name, if (column) Modifier.widthIn(min = 160.dp) else Modifier.weight(1f, false), line = 1.35f)
            T(options[chosen], weight = 640, underline = 1f, line = 1.35f)
        }
        if (menu) Menu(options, chosen, { menu = false }, onPick)
    }
}
@Composable
fun Switch(name: String, on: Boolean, column: Boolean = false, onChange: (Boolean) -> Unit) = Row(
    Modifier.press(role = Role.Switch) { onChange(!on) }.semantics(mergeDescendants = true) { this[SemanticsProperties.ToggleableState] = androidx.compose.ui.state.ToggleableState(on) }.heightIn(min = 48.dp),
    Arrangement.spacedBy(8.dp), Alignment.CenterVertically,
) {
    T(name, if (column) Modifier.widthIn(min = 160.dp) else Modifier.weight(1f, false), line = 1.35f)
    T(stringResource(if (on) R.string.timer_on else R.string.timer_off), weight = 640, underline = 1f, line = 1.35f)
}

private val EVERY = listOf(0, 5, 10, 15, 20, 30, 45, 60)

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun TimerOptions(ui: Ui, column: Boolean, half: Int = 0) {
    val timer = ui.app.timer; val s = timer.settings
    val sounds = listOf(R.string.timer_sound_none, R.string.timer_sound_rain, R.string.timer_sound_ocean, R.string.timer_sound_hum).map { stringResource(it) }
    val every = EVERY.map { if (it == 0) stringResource(R.string.timer_never) else if (half == 1) short(it) else spoken(it) }
    // On a phone on its side the hem goes between halves 1 and 2. There, and with 3 on any other phone, the length is by the button.
    val sound: @Composable () -> Unit = {
        Choice(stringResource(R.string.timer_sound), sounds, s.ambient.ordinal, column) { timer.update(s.copy(ambient = Ambient.entries[it])) }
        Choice(stringResource(R.string.timer_bell_every), every, EVERY.indexOf(s.every).coerceAtLeast(0), column) { timer.update(s.copy(every = EVERY[it])) }
    }
    val end: @Composable () -> Unit = {
        if (!s.open) Switch(stringResource(R.string.timer_closing_bell), s.endBell, column) { timer.update(s.copy(endBell = it)) }
        if (!timer.active) {
            Switch(stringResource(R.string.timer_open), s.open, column) { timer.update(s.copy(open = it)) }
            if (half == 0) Quiet(stringResource(R.string.timer_custom)) { ui.question = "length" }
        }
    }
    if (column) Column(Modifier.testTag("options")) { sound(); end() } else FlowRow(Modifier.testTag("options"), Arrangement.spacedBy(if (half > 0) 18.dp else 26.dp)) { if (half != 2) sound(); if (half != 1) end() }
}

// Further down the sheet covers the whole window and everything is written on it.

/** Two columns where there is room for two, as wide as those above unless the first would be too narrow to read. */
@Composable
fun Pair(at: Layout, top: Dp, bottom: Dp, modifier: Modifier = Modifier, gap: Dp = 44.dp, first: @Composable ColumnScope.() -> Unit, second: @Composable ColumnScope.() -> Unit) {
    val pad = modifier.padding(start = at.pad.dp, end = at.pad.dp, top = top, bottom = bottom)
    if (at.side) Row(pad) {
        Column(Modifier.width(maxOf(at.col - at.pad, if (at.book) 0f else (at.W - 2 * at.pad) * .42f).dp).padding(end = if (at.W < 1024) 28.dp else 64.dp), content = first)
        Column(Modifier.weight(1f), content = second)
    } else Column(pad.widthIn(max = 680.dp)) {
        first()
        Spacer(Modifier.height(gap))
        second()
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun About(ui: Ui, at: Layout, s: Session) = Pair(at, 56.dp, 24.dp, Modifier.testTag("about"), first = {
    H(stringResource(R.string.session_about, s.short), 31f)
    T(s.description, Modifier.padding(top = 20.dp), 21f, line = 1.45f)
    T(s.whenFor, Modifier.padding(top = 16.dp))
    Row(Modifier.padding(top = 10.dp).offset(x = (-12).dp), verticalAlignment = Alignment.CenterVertically) {
        Heart(ui, s)
        Load(ui, s)
        val state = ui.app.downloads.state(s.id)
        if (state != Dl.None) T(dlText(state), Modifier.weight(1f).padding(start = 4.dp), 16f, line = 1.35f)
    }
}, second = {
    if (s.chapters.isNotEmpty()) {
        H(stringResource(R.string.session_chapters), 17f, Modifier.padding(bottom = 8.dp), 0f)
        s.chapters.forEach { Row(Modifier.padding(vertical = 6.dp)) { T(clock(it.t), Modifier.widthIn(min = 52.dp).padding(end = 12.dp), tabular = true); T(it.label, Modifier.weight(1f)) } }
        Spacer(Modifier.height(18.dp))
    }
    val license = s.license
    if (license != null) {
        H(stringResource(R.string.session_recording), 17f, spacing = 0f)
        T(stringResource(R.string.session_licensed, s.voice, license.name, license.sourceName), Modifier.padding(top = 8.dp))
        s.note?.let { T(it, Modifier.padding(top = 14.dp)) }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(26.dp)) { Out(ui, license.name, license.url); Out(ui, license.sourceName, license.sourceUrl) }
    } else if (!s.open) T(stringResource(if (s.pillar == Pillar.hypnosis) R.string.session_written_hypnosis else R.string.session_written_for_yawn, s.voice), size = 16f)
    T(stringResource(R.string.session_not_medical), Modifier.padding(top = 14.dp), 16f)
})

@Composable
private fun Method(ui: Ui, at: Layout) {
    val pillar = ui.app.store.pillar; val all = ui.app.sessions.filter { it.pillar == pillar }; val dl = ui.app.downloads
    val (name, summary, how, footnote) = when (pillar) {
        Pillar.nsdr -> listOf(R.string.pillar_nsdr_name, R.string.pillar_nsdr_summary, R.string.pillar_nsdr_how, R.string.pillar_nsdr_footnote)
        Pillar.meditation -> listOf(R.string.pillar_meditation_name, R.string.pillar_meditation_summary, R.string.pillar_meditation_how, R.string.pillar_meditation_footnote)
        Pillar.hypnosis -> listOf(R.string.pillar_hypnosis_name, R.string.pillar_hypnosis_summary, R.string.pillar_hypnosis_how, R.string.pillar_hypnosis_footnote)
    }
    Pair(at, 72.dp, 24.dp, Modifier.testTag("method"), 28.dp, {
        H(stringResource(name), (at.W * .062f).coerceIn(44f, 80f), spacing = -.045f)
        T(stringResource(summary), Modifier.padding(top = 24.dp), 21f, line = 1.45f)
        T(stringResource(how), Modifier.padding(top = 18.dp))
        T(stringResource(footnote), Modifier.padding(top = 18.dp), 16f)
    }) {
        if (!dl.online) T(stringResource(R.string.offline_now), Modifier.padding(bottom = 12.dp), weight = 640)
        all.forEach { key(it.id) { ListRow(ui, it) } }
        val rest = all.filter { dl.state(it.id) == Dl.None }
        if (rest.isNotEmpty()) Quiet(stringResource(R.string.download_all), Modifier.padding(top = 8.dp)) { ui.download(rest) }
    }
}

/** A session in a list: press it to listen, with its heart and its download beside it. */
@Composable
fun ListRow(ui: Ui, s: Session, more: String = readBy(s)) {
    val dim = if (ui.app.downloads.ready(s)) 1f else .42f
    val play = stringResource(R.string.session_play, s.title); val long = spoken(s.minutes)
    val scale = LocalDensity.current.fontScale
    @Composable fun words(modifier: Modifier) = Row(
            modifier.press { ui.listen(s) }.semantics(mergeDescendants = true) { contentDescription = "$play, $long, $more" }.graphicsLayer { alpha = dim }.heightIn(min = 56.dp).padding(vertical = 10.dp),
            Arrangement.spacedBy(14.dp),
        ) {
            T("${s.minutes}", Modifier.widthIn(min = 30.dp).clearAndSetSemantics { }, 20f, line = 1.3f, align = TextAlign.End)
            Column(Modifier.weight(1f).clearAndSetSemantics { }) {
                T(s.listName, size = 20f, line = 1.3f)
                T(more, size = 16f, line = 1.35f)
            }
        }
    // Large text on a narrow column leaves no room beside it.
    if (scale > 1.15f) androidx.compose.foundation.layout.BoxWithConstraints(Modifier.testTag("row")) {
        if (maxWidth / scale < 260.dp) Column { words(Modifier.fillMaxWidth()); Row(Modifier.padding(start = 32.dp * scale)) { Heart(ui, s); Load(ui, s) } }
        else Row(verticalAlignment = Alignment.CenterVertically) { words(Modifier.weight(1f)); Heart(ui, s); Load(ui, s) }
    } else Row(Modifier.fillMaxWidth().testTag("row"), verticalAlignment = Alignment.CenterVertically) {
        words(Modifier.weight(1f))
        Heart(ui, s)
        Load(ui, s)
    }
}
