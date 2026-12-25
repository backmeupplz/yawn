package com.borodutch.yawn

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color.TRANSPARENT
import android.os.Build
import android.os.Bundle
import android.view.HapticFeedbackConstants
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.PredictiveBackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsIgnoringVisibility
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.zIndex
import androidx.core.net.toUri
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.window.layout.FoldingFeature
import androidx.window.layout.WindowInfoTracker
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.LocalTime
import java.util.Locale
import kotlin.coroutines.cancellation.CancellationException
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max

enum class Page { rest, timer, you }

/** What the screen is doing: which page, what is picked, where the hand holds the sheet, and whether you lie down. */
@Stable
class Ui(val app: App) {
    var page by mutableStateOf(Page.rest)
    var picked by mutableStateOf<String?>(null)
    var lying by mutableStateOf(false)
    /** Where the sheet is while you hold it. */
    var hand by mutableStateOf<Float?>(null)
    var toast by mutableStateOf<String?>(null)
    /** A download that needs a yes to mobile data, and a question that is open. */
    var wants by mutableStateOf<List<Session>>(emptyList())
    var question by mutableStateOf<String?>(null)
    var hinge by mutableStateOf<android.graphics.Rect?>(null)
    var hingeAcross by mutableStateOf(false)
    /** How far a back gesture is, 0..1. */
    var back by mutableFloatStateOf(0f)
    /** What the player's words and buttons need under the word, in dp. */
    var deck by mutableFloatStateOf(0f)
    /** Where the words on the You page end: the week stays under them. */
    var words by mutableFloatStateOf(0f)
    var turned by mutableIntStateOf(0)
    lateinit var scroll: ScrollState
    /** Replaced in tests: nothing may really write an email. */
    var send: (Intent) -> Boolean = { false }

    val timing get() = page == Page.timer
    val done get() = if (app.deck.session != null) app.deck.completed else app.timer.status == Sitting.Status.finished
    val minutes get() = app.timer.settings.minutes.coerceAtMost(LONGEST_RECORDING)
    val steps get() = if (timing) MARKS.size - 1 else MARKS.indexOf(LONGEST_RECORDING)
    val near get() = nearest(app.sessions, app.store.pillar, minutes)
    val session get() = app.session(picked)?.takeIf { it.pillar == app.store.pillar } ?: near.firstOrNull()

    fun open(next: Page, pillar: Pillar? = null) {
        pillar?.let { app.store.choose(it); picked = null }
        page = next
        hand = null
        turned++
    }
    fun length(minutes: Int) {
        val timer = app.timer
        if (timing && timer.active) timer.setLeft(minutes * 60.0) else timer.update(timer.settings.copy(minutes = minutes, open = false))
        if (!timing) picked = null
    }
    fun pick(next: Session) {
        app.store.choose(next.pillar)
        picked = next.id
        if (next !in nearest(app.sessions, next.pillar, minutes)) app.timer.update(app.timer.settings.copy(minutes = next.minutes, open = false))
    }
    fun listen(next: Session) {
        if (!app.downloads.ready(next) && app.deck.session?.id != next.id) { toast = app.getString(R.string.offline_needs_download); return }
        if (page != Page.you) pick(next)
        app.deck.play(next)
        lying = true
    }
    fun sit() {
        when (app.timer.status) {
            Sitting.Status.paused -> app.timer.resume()
            Sitting.Status.running -> Unit
            else -> app.timer.start()
        }
        lying = true
    }
    /** What has ended stays on screen until you get up, and is put away then. */
    fun getUp() {
        lying = false
        if (!done) return
        if (app.deck.session != null) app.deck.close() else app.timer.reset()
    }
    fun download(sessions: List<Session>) {
        if (app.downloads.asks()) wants = sessions else sessions.forEach { app.downloads.start(it) }
    }
}

class MainActivity : ComponentActivity() {
    private val app get() = application as App
    /** Arabic with the digits the clocks and lists have, as on the web. */
    override fun attachBaseContext(base: android.content.Context) {
        super.attachBaseContext(base)
        val locale = base.resources.configuration.locales[0]
        if (locale.language == "ar") applyOverrideConfiguration(Configuration().apply { fontScale = 0f; setLocale(Locale.Builder().setLocale(locale).setUnicodeLocaleKeyword("nu", "latn").build()) })
    }
    lateinit var ui: Ui; private set
    lateinit var bed: Bed; private set

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        app.loadSessions(resources.configuration)
        val dark = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
        app.store.moveFrom1x(dark) { app.timer.load() }
        app.downloads.sweep()
        ui = Ui(app)
        ui.send = { try { startActivity(it); true } catch (_: Exception) { false } }
        savedInstanceState?.let {
            ui.page = Page.entries[it.getInt("page")]
            ui.picked = it.getString("picked")
            ui.lying = it.getBoolean("lying")
        }
        // Lying down when the process ended: the recording waits where it was. The timer puts "now" away when it starts.
        if (ui.lying && app.deck.session == null) app.session(app.store.prefs.getString("now", null))?.let(app.deck::load) ?: run { ui.lying = app.timer.active }
        arrive(intent)
        bed = Bed(this)
        if (BuildConfig.DEBUG && intent.getBooleanExtra("drawn", false)) bed.breakOff()
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                WindowInfoTracker.getOrCreate(this@MainActivity).windowLayoutInfo(this@MainActivity).collect { info ->
                    val fold = info.displayFeatures.filterIsInstance<FoldingFeature>().firstOrNull { it.isSeparating || it.state == FoldingFeature.State.HALF_OPENED }
                    ui.hinge = fold?.bounds
                    ui.hingeAcross = fold?.orientation == FoldingFeature.Orientation.HORIZONTAL
                }
            }
        }
        setContent { Root(ui, bed) }
    }

    private fun arrive(intent: Intent) {
        if (intent.getBooleanExtra(LYING, false) && (app.deck.session != null || app.timer.active)) ui.lying = true
    }
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        arrive(intent)
    }
    override fun onStart() {
        super.onStart()
        app.visible = true
        if (app.store.health && !Health.isAllowed(this)) { // the permission was taken back
            app.store.chooseHealth(false)
            ui.toast = getString(R.string.health_denied, Health.NAME)
        }
        app.loadSessions(resources.configuration)
        bed.show(true)
    }
    override fun onStop() {
        bed.show(false)
        app.visible = false
        super.onStop()
    }
    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt("page", ui.page.ordinal)
        outState.putString("picked", ui.picked)
        outState.putBoolean("lying", ui.lying)
    }
    override fun onDestroy() {
        bed.destroy()
        super.onDestroy()
    }
    companion object { const val LYING = "lying" }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun Root(ui: Ui, bed: Bed) {
    val app = ui.app; val store = app.store; val deck = app.deck; val timer = app.timer
    val density = LocalDensity.current; val direction = LocalLayoutDirection.current; val rtl = direction == LayoutDirection.Rtl
    ui.scroll = rememberScrollState()
    val dark = store.dark ?: (LocalConfiguration.current.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES)
    var hour by remember { mutableIntStateOf(LocalTime.now().hour) }
    LaunchedEffect(Unit) { while (true) { delay(60_000); hour = LocalTime.now().hour } }

    BoxWithConstraints(Modifier.fillMaxSize()) {
        val W = maxWidth.value; val H = maxHeight.value
        val bars = WindowInsets.systemBarsIgnoringVisibility.union(WindowInsets.displayCutout)
        val edges = with(density) { Edges(bars.getLeft(this, direction).toDp().value, bars.getTop(this).toDp().value, bars.getRight(this, direction).toDp().value, bars.getBottom(this).toDp().value) }
        val hinge = ui.hinge?.let { with(density) { if (ui.hingeAcross) Hinge(true, it.top.toDp().value, it.bottom.toDp().value) else Hinge(false, it.left.toDp().value, it.right.toDp().value) } }
        val head = header(W, H, edges)
        // A page scrolls, so on a very low window it is simply taller; lying down everything is on the screen there is.
        val tall = if (ui.lying) H else max(H, if (H <= 500 && W > H) 340f else 540f)
        val at = layoutFor(W, tall, edges, density.fontScale, head.height, if (ui.lying) ui.deck else 0f, hinge, rtl)

        val done = ui.done; val up = ui.lying && done && deck.session?.sleep != true
        // The time moves the sheet, but slowly: once a second is enough.
        var time by remember { mutableFloatStateOf(0f) }
        LaunchedEffect(ui.lying, deck.session, timer.sitting) {
            while (true) {
                time = if (deck.session != null) deck.time.toFloat() else timer.now().left.toFloat()
                if (!(if (deck.session != null) deck.on else timer.running)) break
                delay(1000)
                withFrameNanos { } // there are none while the app is out of sight, so this rests then
            }
        }
        val lie = stage(ui, at, time, if (ui.lying && !up) Light.night else lightAt(hour, dark), done, up, rtl)
        val colors = palette(lie.light)

        CompositionLocalProvider(LocalPalette provides colors) {
            val first = remember { mutableStateOf(true) }
            DisposableEffect(lie, W, H, density.density) {
                // The first time, the sheet is pulled up as you arrive. On another size everything is where it belongs at once.
                bed.scroll = { ui.scroll.value / density.density }
                if (first.value) bed.lie(lie.copy(edge = H * 1.04f), W, H, density.density, true)
                bed.lie(lie, W, H, density.density, !first.value && bed.resized(W, H))
                first.value = false
                onDispose { }
            }
            LaunchedEffect(Unit) { snapshotFlow { ui.scroll.value }.collect { bed.wake() } }
            Bars(lie.light == Light.night)

            Box(Modifier.fillMaxSize().drawBehind { drawRect(colors.wall.value) }.clearAndSetSemantics { }) {
                if (bed.broken) Drawn(W, H, lie, { bed.hem }) { if (lie.scrolls) ui.scroll.value / density.density else 0f }
                else {
                    if (!bed.live) Word(lie, { colors.word.value })
                    AndroidView({ bed.view(it) }, Modifier.fillMaxSize())
                }
            }

            val shown by animateFloatAsState(if (ui.lying) 0f else 1f, tween(if (moves()) 350 else 0), label = "")
            if (shown > 0) {
                val turn = remember { androidx.compose.animation.core.Animatable(1f) }
                LaunchedEffect(ui.turned) {
                    if (ui.turned == 0) return@LaunchedEffect
                    ui.scroll.scrollTo(0)
                    if (moves()) { turn.snapTo(0f); turn.animateTo(1f, tween(280)) }
                }
                Box(Modifier.fillMaxSize().graphicsLayer { alpha = shown * (1 - ui.back * .6f); translationY = ui.back * 40.dp.toPx() }.then(if (ui.lying) Modifier.clearAndSetSemantics { } else Modifier)) {
                    val mini = when { ui.lying -> null; deck.session != null -> if (deck.completed) null else "voice"; timer.active -> "timer"; else -> null }
                    Column(Modifier.fillMaxSize().verticalScroll(ui.scroll, enabled = !ui.lying)) {
                        Box {
                            Box(Modifier.graphicsLayer { alpha = turn.value }) {
                                when (ui.page) {
                                    Page.you -> You(ui, at, mini != null)
                                    else -> Rest(ui, at, bed, head, mini)
                                }
                            }
                            Top(ui, at, head, dark)
                        }
                    }
                    // The clock and the battery lie on the page, so the text fades out under them.
                    if (bed.covered) Box(Modifier.fillMaxWidth().height((edges.top + 12).dp).drawBehind { drawRect(Brush.verticalGradient(0f to colors.cloth.value, .75f to colors.cloth.value, 1f to colors.cloth.value.copy(alpha = 0f))) })
                    if (mini != null) Mini(ui, at, edges)
                }
            }
            // Lying down everything is on the screen, and a phone on its side is low: there the text grows, but not to twice its size.
            val most = if (at.tight) 1.2f else if (at.low) 1.5f else 2f
            if (ui.lying) CompositionLocalProvider(LocalDensity provides androidx.compose.ui.unit.Density(density.density, density.fontScale.coerceAtMost(most))) { Player(ui, at, edges, head.height) }

            Toast(ui, edges, app)
            Questions(ui)
            PredictiveBackHandler(ui.lying || ui.page != Page.rest) { progress ->
                try {
                    progress.collect { ui.back = it.progress }
                    if (ui.lying) ui.getUp() else ui.open(Page.rest)
                } catch (_: CancellationException) { }
                ui.back = 0f
            }
        }
        // It also comes back from the small player, to ask how it felt.
        LaunchedEffect(done) { if (done) ui.lying = true }
        KeepOn(timer.running)
    }
}

/** What the sheet does on every page: src/bed/Stage.tsx. */
@Composable
private fun stage(ui: Ui, at: Layout, time: Float, light: Light, done: Boolean, up: Boolean, rtl: Boolean): Lie {
    val app = ui.app; val track = app.deck.session; val timer = app.timer
    val base = Lie(light, at.shape, at.word, if (at.phone) 118f else 150f, scrolls = !ui.lying)
    fun height(n: Float, of: Int) = at.lo - (at.lo - at.hi) * n / of
    val lie = when {
        // With large text the words may need the word's place: then it stays under the sheet.
        up -> base.copy(edge = if (at.columns || at.foot + ui.deck <= at.H + 20) at.foot + at.roll else at.hi)
        // Awake at the end: the sheet slowly comes down. Asleep at the end: it stays, and the lamp goes out.
        ui.lying && track != null -> (time / track.duration.toFloat()).coerceIn(0f, 1f).let { p ->
            base.copy(
                edge = if (track.sleep) at.H * -.2f else at.H * -.12f + (at.lo + at.H * .12f) * p, dim = if (track.sleep) .95f - .8f * (p * 1.6f).coerceAtMost(1f) else .9f,
                calm = .1f, pace = if (p < .01f) .55f else 1f,
            )
        }
        ui.lying -> base.copy(edge = height(if (timer.sitting.open) MARKS.size - 1f else markOf(time / 60), MARKS.size - 1), dim = .85f, calm = .1f)
        ui.page != Page.you -> base.copy(edge = height(position(ui, time), ui.steps))
        else -> {
            val side = if (at.phone) 8f else at.pad; val column = (at.W - 2 * side) / 7
            val minutes = week(app.store.history); val most = max(minutes.max(), 15f); val week = weekAt(ui, at); val tall = minOf(at.H * .24f, column * 2.2f, week - ui.words - 40).coerceAtLeast(24f)
            val days = minutes.map { if (it > 0) 18 + it / most * tall else 0f }
            base.copy(
                shape = Shape.plain, word = listOf(0f, 0f, max(at.W * .65f, at.H * .9f), 0f), edge = week,
                week = listOf(side + column / 2, column, 1f), days = if (rtl) days.reversed() else days,
            )
        }
    }
    if (!ui.lying || ui.back == 0f) return lie
    // A back gesture lets the sheet down a little already.
    return lie.copy(edge = lie.edge + (at.lo - lie.edge) * ui.back * .35f)
}

/** Where the week's sheet lies. */
fun weekAt(ui: Ui, at: Layout) = max(at.week, ui.words + 76)

/** Where the sheet is on the ruler. */
fun position(ui: Ui, left: Float): Float = ui.hand ?: when {
    !ui.timing -> markOf(ui.minutes.toFloat())
    ui.app.timer.sitting.open -> MARKS.size - 1f
    ui.app.timer.active -> markOf(left / 60)
    else -> markOf(ui.app.timer.settings.minutes.toFloat())
}

@Composable
private fun Bars(night: Boolean) {
    val activity = LocalContext.current as ComponentActivity
    // AndroidX puts the style of its first call back when the window turns or folds, so ours goes on again after that.
    DisposableEffect(night, LocalConfiguration.current) {
        val style = if (night) SystemBarStyle.dark(TRANSPARENT) else SystemBarStyle.light(TRANSPARENT, TRANSPARENT)
        activity.enableEdgeToEdge(style, style)
        onDispose { }
    }
}

@Composable
private fun KeepOn(yes: Boolean) {
    val view = LocalView.current
    DisposableEffect(yes) { view.keepScreenOn = yes; onDispose { view.keepScreenOn = false } }
}

// The menu

/** How the menu fits: its text size, in how many rows, and how high that is without the status bar. */
class Header(val size: Float, val rows: Int, val height: Float, val feedback: Boolean)

@Composable
private fun names() = listOf(R.string.nav_nsdr, R.string.nav_meditation, R.string.nav_hypnosis, R.string.nav_timer, R.string.nav_you).map { androidx.compose.ui.res.stringResource(it) }

/** One row, smaller when it must be; two when that is not enough. */
@Composable
private fun header(W: Float, H: Float, edges: Edges): Header {
    val names = names(); val send = androidx.compose.ui.res.stringResource(R.string.feedback_send)
    val measurer = rememberTextMeasurer(); val density = LocalDensity.current
    return remember(names, W, H, edges, density) {
        val phone = W <= 600; val gaps = if (phone) 12f else 28f
        val room = W - (if (phone) 22 else 80) - edges.left - edges.right - 48
        // Only the page you are on is bold.
        fun wide(texts: List<String>, size: Float) = with(density) {
            val plain = texts.map { measurer.measure(it, style(size.sp())).size.width.toDp().value }; val bold = texts.map { measurer.measure(it, style(size.sp(), 640)).size.width.toDp().value }
            plain.sum() + bold.zip(plain) { b, p -> b - p }.max() + (gaps + 1) * texts.size
        }
        val feedback = !phone && wide(names + send, 17f) + 40 < room
        val size = generateSequence(17f) { it - .5f }.takeWhile { it >= 12.5f }.firstOrNull { wide(names, it) <= room }
        val row = with(density) { 17f.sp().toDp().value * 1.5f }
        if (size != null) return@remember Header(size, 1, max(if (phone) 64f else 76f, row + 24), feedback)
        val smaller = generateSequence(17f) { it - .5f }.takeWhile { it > 9 }.firstOrNull { wide(names.take(3), it) <= room + 48 } ?: 9f
        Header(smaller, 2, max(64f, row + 24) + max(48f, row + 12), false)
    }
}
private fun Float.sp() = androidx.compose.ui.unit.TextUnit(this, androidx.compose.ui.unit.TextUnitType.Sp)

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
private fun Top(ui: Ui, at: Layout, head: Header, dark: Boolean) {
    val names = names(); val store = ui.app.store
    val top = with(LocalDensity.current) { WindowInsets.systemBarsIgnoringVisibility.union(WindowInsets.displayCutout).getTop(this).toDp() }
    @Composable fun link(i: Int) {
        val on = if (i < 3) ui.page == Page.rest && store.pillar.ordinal == i else ui.page == if (i == 3) Page.timer else Page.you
        Box(
            Modifier.press(role = androidx.compose.ui.semantics.Role.Tab) { if (i < 3) ui.open(Page.rest, Pillar.entries[i]) else ui.open(if (i == 3) Page.timer else Page.you) }
                .semantics { this[androidx.compose.ui.semantics.SemanticsProperties.Selected] = on }.heightIn(min = 48.dp).padding(horizontal = if (at.phone) 6.dp else 14.dp),
            Alignment.Center,
        ) { T(names[i], size = head.size, weight = if (on) 640 else 440, underline = if (on) 2f else 0f, oneLine = true, fit = true) }
    }
    @Composable fun theme() {
        IconButton(if (dark) "sun" else "moon", androidx.compose.ui.res.stringResource(if (dark) R.string.theme_to_light else R.string.theme_to_dark)) { store.choose(!dark) }
    }
    val line = Modifier.fillMaxWidth().padding(start = (at.pad - if (at.phone) 6 else 14).dp, end = (at.pad - 12).dp)
    Column(Modifier.zIndex(2f).padding(top = top).height(head.height.dp), Arrangement.Center) {
        if (head.rows == 1) androidx.compose.foundation.layout.Row(line, if (at.phone) Arrangement.SpaceBetween else Arrangement.spacedBy(6.dp), Alignment.CenterVertically) {
            for (i in 0..3) link(i)
            if (!at.phone) Box(Modifier.weight(1f))
            link(4)
            if (head.feedback) Feedback(ui, Modifier.padding(horizontal = 14.dp), plain = true)
            theme()
        } else {
            androidx.compose.foundation.layout.Row(line, Arrangement.SpaceBetween, Alignment.CenterVertically) { for (i in 0..2) link(i) }
            androidx.compose.foundation.layout.Row(line, Arrangement.SpaceBetween, Alignment.CenterVertically) { link(3); link(4); theme() }
        }
    }
}

// Writing to us

fun feedbackIntent(locale: Locale = Locale.getDefault()): Pair<Intent, String> {
    val version = BuildConfig.VERSION_NAME
    val details = "App: Yawn Android $version (${BuildConfig.VERSION_CODE})\nSystem: Android ${Build.VERSION.RELEASE}\nDevice: ${Build.MANUFACTURER} ${Build.MODEL}\nLanguage: ${locale.toLanguageTag()}\n"
    val subject = "Yawn feedback (Android $version)"
    val uri = "mailto:support@borodutch.com?subject=${android.net.Uri.encode(subject)}&body=${android.net.Uri.encode("\n\n--\n$details")}".toUri()
    return Intent(Intent.ACTION_SENDTO, uri) to "To: support@borodutch.com\nSubject: $subject\n\n$details"
}

@Composable
fun Feedback(ui: Ui, modifier: Modifier = Modifier, plain: Boolean = false) {
    val context = LocalContext.current; val text = androidx.compose.ui.res.stringResource(R.string.feedback_send)
    val send = {
        val (mail, copy) = feedbackIntent(context.resources.configuration.locales[0])
        if (!ui.send(mail)) ui.toast = try {
            context.getSystemService(ClipboardManager::class.java).setPrimaryClip(ClipData.newPlainText("Yawn", copy))
            context.getString(R.string.feedback_copied)
        } catch (_: Exception) { context.getString(R.string.feedback_not_copied) }
    }
    if (plain) Box(modifier.press(onClick = send).heightIn(min = 48.dp), Alignment.Center) { T(text, oneLine = true) } else Quiet(text, modifier, onClick = send)
}

@Composable
fun Out(ui: Ui, text: String, url: String) = Quiet(text) { ui.send(Intent(Intent.ACTION_VIEW, url.toUri())) }

// Over everything

@Composable
private fun Toast(ui: Ui, edges: Edges, app: App) {
    val text = ui.toast ?: return
    LaunchedEffect(text) { delay(8000); ui.toast = null }
    val p = LocalPalette.current
    val mini = !ui.lying && (app.deck.session != null || app.timer.active)
    Box(Modifier.fillMaxSize().padding(bottom = (edges.bottom + 24 + if (mini) 72 else 0).dp, start = 20.dp, end = 20.dp), Alignment.BottomCenter) {
        Box(Modifier.semantics { liveRegion = LiveRegionMode.Polite }.press { ui.toast = null }.background(p.go.value, RoundedCornerShape(28.dp)).padding(horizontal = 24.dp, vertical = 16.dp).widthIn(max = 412.dp)) {
            T(text, color = { p.onGo.value }, line = 1.4f)
        }
    }
}

/** What passes under the finger: a tick for every mark of the ruler. */
fun android.view.View.tick() {
    performHapticFeedback(if (Build.VERSION.SDK_INT >= 34) HapticFeedbackConstants.SEGMENT_TICK else HapticFeedbackConstants.CLOCK_TICK)
}
fun crossed(from: Float, to: Float) = floor(from) != floor(to) || abs(to - Math.round(to)) < .001f && from != to
