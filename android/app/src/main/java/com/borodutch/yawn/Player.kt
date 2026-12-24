package com.borodutch.yawn

import android.view.accessibility.AccessibilityManager
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import kotlinx.coroutines.delay
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.roundToInt

/** Lying down: a recording or the timer, with everything else out of the way. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Player(ui: Ui, at: Layout, edges: Edges, header: Float) {
    val app = ui.app; val deck = app.deck; val timer = app.timer; val track = deck.session
    val density = LocalDensity.current; val context = LocalContext.current; val view = LocalView.current
    val done = ui.done; val running = if (track != null) deck.on else timer.running
    val time = ticking(running, track, timer.sitting, deck.completed) { if (track != null) deck.time else timer.now().let { if (it.open) it.elapsed else kotlin.math.ceil(it.left) } }
    val toggle = { if (track != null) deck.toggle() else if (running) timer.hold() else timer.resume() }

    // Hands off for a few seconds and the controls leave you alone with the sheet, also when you fell asleep to it.
    // Not with TalkBack: what it reads has to stay.
    val reader = remember { context.getSystemService(AccessibilityManager::class.java) }
    val resting = if (done) track?.sleep == true else running && !deck.loading
    var awake by remember { mutableIntStateOf(0) }
    var idle by remember { mutableStateOf(false) }
    val napping by rememberUpdatedState(idle)
    LaunchedEffect(resting, awake) {
        idle = false
        if (resting && !reader.isTouchExplorationEnabled) { delay(4500); idle = true }
    }
    DisposableEffect(idle) {
        // The clock and the battery go too.
        val window = (context as? android.app.Activity)?.window
        val bars = window?.let { WindowInsetsControllerCompat(it, view) }
        bars?.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        if (idle) bars?.hide(WindowInsetsCompat.Type.systemBars()) else bars?.show(WindowInsetsCompat.Type.systemBars())
        onDispose { bars?.show(WindowInsetsCompat.Type.systemBars()) }
    }
    val shown by animateFloatAsState(if (idle) 0f else 1f, tween(if (moves()) 700 else 0), label = "")
    val arrive = remember { androidx.compose.animation.core.Animatable(if (moves()) 0f else 1f) }
    LaunchedEffect(Unit) { arrive.animateTo(1f, tween(500, 100)) }

    val keys = remember { FocusRequester() }
    LaunchedEffect(Unit) { keys.requestFocus() }
    val chapters = track?.chapters.orEmpty()
    val chapter = chapters.lastOrNull { it.t <= time + .5 }
    val pane = stringResource(if (track != null) R.string.player_label else R.string.timer_label)

    Box(
        Modifier.fillMaxSize().testTag("player").semantics { paneTitle = pane }
            .graphicsLayer { alpha = shown * arrive.value * (1 - ui.back * .8f); translationY = ui.back * 48.dp.toPx() }
            .focusRequester(keys)
            .onPreviewKeyEvent { if (it.type == KeyEventType.KeyDown) awake++; false }
            .onKeyEvent {
                if (it.type != KeyEventType.KeyDown || done) return@onKeyEvent false
                when (it.key) { Key.Spacebar -> toggle(); Key.DirectionLeft -> if (track != null) deck.skip(-15.0) else return@onKeyEvent false; Key.DirectionRight -> if (track != null) deck.skip(15.0) else return@onKeyEvent false; else -> return@onKeyEvent false }
                true
            }
            .focusable()
            // The first tap on the empty sheet wakes the controls and presses nothing.
            .pointerInput(Unit) {
                awaitEachGesture {
                    val down = awaitFirstDown(false, PointerEventPass.Initial); val asleep = napping
                    awake++
                    if (asleep) down.consume()
                    while (true) { val e = awaitPointerEvent(PointerEventPass.Initial); if (asleep) e.changes.forEach { it.consume() }; if (e.changes.none { it.pressed }) break }
                    awake++
                }
            },
    ) {
        val start = if (at.low || at.book) at.col else at.pad
        val floor = edges.bottom + if (at.low) 8 else if (at.phone) 20 else 34
        val close = edges.top + 10 + 56
        var high by remember { mutableFloatStateOf(0f) }

        // The chapters lie under the menu's place, as many as fit above the words.
        val room = at.H - floor - high - 24 - at.hi; val line = max(44f, 34f * density.fontScale)
        if (!done && chapters.size > 1 && !at.low && at.fold == 0f && at.H > 600 && room > line * 3) {
            val list = rememberScrollState()
            LaunchedEffect(chapter) { if (chapter != null) list.animateScrollTo(((chapters.indexOf(chapter) - 1) * line * density.density).roundToInt().coerceAtLeast(0)) }
            Column(Modifier.padding(start = (if (at.side) at.col else at.pad).dp, end = at.pad.dp, top = max(at.hi, close - 6).dp).heightIn(max = (floor(room / line) * line).dp).testTag("chapters").verticalScroll(list)) {
                chapters.forEach { c ->
                    val here = c == chapter
                    Row(Modifier.press { deck.seek(c.t) }.semantics(mergeDescendants = true) { this[SemanticsProperties.Selected] = here }.graphicsLayer { alpha = if (here) 1f else .72f }.height(line.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                        T(clock(c.t), Modifier.widthIn(min = (46 * density.fontScale).dp), weight = if (here) 640 else 440, tabular = true)
                        T(c.label, Modifier.weight(1f, false), weight = if (here) 640 else 440, oneLine = true, fit = true)
                    }
                }
            }
        }

        // Words and buttons, at the bottom. Where they would be higher than the screen they get smaller, and should even that not do, they scroll.
        val space = (at.H - floor - max(close, if (at.fold > 0) at.fold + 8 else 0f)).coerceAtLeast(80f).dp
        val wide = !at.phone && !at.low && !at.book
        Box(
            Modifier.align(Alignment.BottomStart).padding(start = start.dp, end = at.pad.dp, bottom = floor.dp).fillMaxWidth()
                .heightIn(max = space).verticalScroll(rememberScrollState()),
        ) {
            Squeeze(space, Modifier.fillMaxWidth().onSizeChanged {
                high = with(density) { it.height.toDp().value }
                ui.deck = if (at.columns) 0f else high + floor + 30
            }.testTag("deck"), keys = arrayOf(track, done)) { Column(Modifier.fillMaxWidth(), Arrangement.spacedBy(if (at.tight) 8.dp else if (at.low) 12.dp else if (wide) 26.dp else 22.dp)) {
                val what: @Composable () -> Unit = { What(ui, at, track, time, running, done, chapter) }
                val press: @Composable () -> Unit = { if (done) After(ui, at, track) else Keys(ui, at, track, running, toggle) }
                if (wide) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(40.dp), Alignment.Bottom) { Box(Modifier.weight(1f)) { what() }; press() } else { what(); press() }
                if (track != null && !done) Times(deck, time, track.duration, at.tight || at.low && density.fontScale > 1.2f)
            } }
        }

        Row(Modifier.align(Alignment.TopEnd).padding(top = (edges.top + 10).dp, end = max(at.pad - 14, edges.right).dp), verticalAlignment = Alignment.CenterVertically) {
            if (track != null) { Heart(ui, track, Modifier.size(52.dp)); Load(ui, track) }
            IconButton("down", stringResource(R.string.player_close), box = 56.dp, size = 28.dp) { ui.getUp() }
        }
    }
}

@Composable
private fun What(ui: Ui, at: Layout, track: Session?, time: Double, running: Boolean, done: Boolean, chapter: Chapter?) = Column {
    val timer = ui.app.timer; val deck = ui.app.deck; val latest = ui.app.store.history.firstOrNull()
    val open = track == null && timer.sitting.open
    val title = if (done) stringResource(R.string.done_title, spoken(track?.minutes ?: max(1, (timer.sitting.duration / 60).roundToInt()))) else track?.short ?: clock(time)
    val line = when {
        done -> stringResource(if (track?.sleep == true) R.string.done_good_night else if (latest?.feeling != null) R.string.done_noted else R.string.feel_ask)
        track != null && deck.failed -> stringResource(if (ui.app.downloads.ready(track)) R.string.player_error else R.string.offline_needs_download)
        track != null && deck.loading -> stringResource(R.string.player_loading)
        track == null -> stringResource(if (running) R.string.timer_running else R.string.timer_paused)
        track.sleep && time < 20 -> stringResource(R.string.player_sleep_note)
        else -> chapter?.label ?: stringResource(R.string.player_with, track.voice)
    }
    val size = if (at.tight) 24f else if (at.low) 28f else if (at.phone) 38f else 40f
    if (done || track != null) H(title, size)
    else Row(verticalAlignment = Alignment.Bottom) { H(title, size * 1.15f, tabular = true) }
    // A new line of text pushes nothing around: there is always room for one.
    T(line, Modifier.padding(top = if (at.low) 6.dp else 12.dp).semantics { liveRegion = LiveRegionMode.Polite }, if (at.low) 17f else 19f, line = 1.42f)
    if (done && latest != null && track?.sleep != true) Feelings(ui, latest, Modifier.padding(top = if (at.tight) 6.dp else if (at.low) 10.dp else 16.dp), at.tight)
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun After(ui: Ui, at: Layout, track: Session?) =
    FlowRow(if (at.phone && !at.low) Modifier.fillMaxWidth() else Modifier, if (at.phone && !at.low) Arrangement.SpaceBetween else Arrangement.spacedBy(26.dp), itemVerticalAlignment = Alignment.CenterVertically) {
        Go(stringResource(R.string.done_done), icon = null, height = if (at.tight) 48.dp else if (at.low) 52.dp else 64.dp) { ui.getUp() }
        Quiet(stringResource(R.string.done_again)) { if (track != null) ui.app.deck.play() else ui.app.timer.start() }
    }

@Composable
private fun Keys(ui: Ui, at: Layout, track: Session?, running: Boolean, toggle: () -> Unit) {
    val p = LocalPalette.current; val deck = ui.app.deck; val timer = ui.app.timer; val phone = at.phone && !at.low
    val round = if (at.tight) 64.dp else 84.dp
    // The order is that of time, in every language.
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Row(if (phone) Modifier.fillMaxWidth() else Modifier, Arrangement.spacedBy(if (phone && LocalDensity.current.fontScale < 1.5f) 28.dp else 16.dp, if (at.low) Alignment.Start else Alignment.CenterHorizontally), Alignment.CenterVertically) {
            val side = if (phone) Modifier.weight(1f) else Modifier.widthIn(min = 72.dp, max = 150.dp)
            if (track != null) IconButton("back", pluralStringResource(R.plurals.player_back, 15, 15), box = 56.dp, size = 40.dp) { deck.skip(-15.0) }
            else Box(side, Alignment.CenterEnd) { val end = stringResource(R.string.timer_end); Quiet(end) { timer.end(); if (timer.status != Sitting.Status.finished) ui.getUp() } }
            val name = stringResource(if (running) R.string.player_pause else R.string.player_play)
            Box(Modifier.press(ring = 99.dp, onClick = toggle).semantics { contentDescription = name }.size(round).drawBehind { drawCircle(p.go.value) }, Alignment.Center) { Icon(if (running) "pause" else "play", 40.dp) { p.onGo.value } }
            if (track != null) IconButton("ahead", pluralStringResource(R.plurals.player_ahead, 15, 15), box = 56.dp, size = 40.dp) { deck.skip(15.0) }
            else Box(side, Alignment.CenterStart) { if (!timer.sitting.open) Quiet(stringResource(R.string.timer_add_five), describe = stringResource(R.string.timer_add_five_label)) { timer.addFive() } }
        }
    }
}

/** The time line runs from left to right in every language, like the ones on a cassette. */
@Composable
private fun Times(deck: Deck, time: Double, total: Double, oneRow: Boolean) = CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
    val paint = ink; var hand by remember { mutableStateOf<Float?>(null) }
    val at = hand ?: (time / total).toFloat().coerceIn(0f, 1f)
    val name = stringResource(R.string.player_seek); val says = stringResource(R.string.player_position, clock(at * total), clock(total))
    val gone: @Composable () -> Unit = { T(clock(at * total), tabular = true) }
    val left: @Composable () -> Unit = { T(stringResource(R.string.player_left, clock(kotlin.math.round(total) - floor(at * total))), tabular = true) }
    val seek: @Composable (Modifier) -> Unit = { modifier ->
        Box(
            modifier.height(40.dp).testTag("seek")
                .semantics { contentDescription = name; stateDescription = says; progressBarRangeInfo = ProgressBarRangeInfo(time.toFloat(), 0f..total.toFloat()); setProgress { deck.seek(it.toDouble()); true } }
                .pointerInput(total) {
                    awaitEachGesture {
                        val down = awaitFirstDown(); val knob = 10.dp.toPx()
                        fun put(x: Float) { hand = ((x - knob) / (size.width - 2 * knob)).coerceIn(0f, 1f) }
                        put(down.position.x)
                        var moved = true
                        while (true) {
                            val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
                            if (!change.pressed) break
                            if (change.isConsumed) { moved = false; break }
                            put(change.position.x)
                            change.consume()
                        }
                        if (moved) hand?.let { deck.seek(it * total) }
                        hand = null
                    }
                }
                .drawBehind {
                    val y = size.height / 2; val thick = 6.dp.toPx(); val knob = 10.dp.toPx(); val x = knob + at * (size.width - 2 * knob)
                    drawRoundRect(paint().copy(alpha = .26f), Offset(0f, y - thick / 2), Size(size.width, thick), CornerRadius(thick / 2))
                    drawRoundRect(paint(), Offset(0f, y - thick / 2), Size(x, thick), CornerRadius(thick / 2))
                    drawCircle(paint(), knob, Offset(x, y))
                },
        )
    }
    if (oneRow) Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { gone(); seek(Modifier.weight(1f)); left() }
    else Column(Modifier.fillMaxWidth()) { seek(Modifier.fillMaxWidth()); Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween) { gone(); left() } }
}

/** What is playing, or the timer, while you are elsewhere in the app. */
@Composable
fun androidx.compose.foundation.layout.BoxScope.Mini(ui: Ui, at: Layout, edges: Edges) {
    val p = LocalPalette.current; val deck = ui.app.deck; val timer = ui.app.timer; val track = deck.session
    val running = if (track != null) deck.on else timer.running
    val time = ticking(running, track, timer.sitting) { if (track != null) kotlin.math.round(track.duration) - floor(deck.time) else timer.now().let { if (it.open) it.elapsed else kotlin.math.ceil(it.left) } }
    val pane = stringResource(if (track != null) R.string.player_label else R.string.timer_label)
    val open = if (track != null) stringResource(R.string.player_open, track.title) else "${stringResource(R.string.rest_open)}: ${stringResource(R.string.nav_timer)}"
    val cloth = { p.cloth.value }
    Box(
        Modifier.align(if (at.low) Alignment.BottomStart else Alignment.BottomCenter).padding(bottom = (edges.bottom + 14).dp, start = at.pad.dp, end = at.pad.dp)
            .widthIn(max = if (at.low) at.word[2].dp else 420.dp).testTag("mini").semantics { paneTitle = pane },
    ) {
        Row(Modifier.drawBehind { drawRoundRect(p.ink.value, cornerRadius = CornerRadius(26.dp.toPx())) }.heightIn(min = 52.dp).padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            @Composable fun key(icon: String, name: String, onClick: () -> Unit) = Box(Modifier.press(ring = 99.dp, onClick = onClick).semantics { contentDescription = name }.size(48.dp), Alignment.Center) { Icon(icon, color = cloth) }
            key(if (running) "pause" else "play", stringResource(if (running) R.string.player_pause else R.string.player_play)) { if (track != null) deck.toggle() else if (running) timer.hold() else timer.resume() }
            Row(Modifier.weight(1f, false).press { ui.lying = true }.semantics(mergeDescendants = true) { contentDescription = open }.heightIn(min = 48.dp).padding(horizontal = 8.dp).clearAndSetSemantics { }, Arrangement.spacedBy(14.dp), Alignment.CenterVertically) {
                // On a phone on its side it stays clear of the menu, also with large text.
                T(track?.short ?: stringResource(R.string.nav_timer), Modifier.weight(1f, false).heightIn(max = if (at.low) 96.dp else 400.dp), weight = 640, line = 1.2f, color = cloth, fit = true)
                if ((if (at.low) at.word[2] else at.W) / LocalDensity.current.fontScale > 250) T(clock(time), color = cloth, tabular = true, oneLine = true)
            }
            key("close", stringResource(if (track != null) R.string.player_close else R.string.timer_end)) { if (track != null) deck.close() else timer.end() }
        }
    }
}
