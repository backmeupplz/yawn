package com.borodutch.yawn

import android.animation.ValueAnimator
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.text.modifiers.TextAutoSizeLayoutScope
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.layout.SubcomposeLayout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import kotlin.math.min

/* The look, from src/styles.css: one typeface, the colours of the light in the room, and a handful of parts. */

@OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
val Sans = FontFamily(listOf(440, 620, 640, 700).map { Font(R.font.yawn_sans, FontWeight(it), variationSettings = FontVariation.Settings(FontVariation.weight(it))) })

/** The colours fade when the light changes, so they are read where they are drawn. */
class Palette(val wall: State<Color>, val cloth: State<Color>, val ink: State<Color>, val word: State<Color>, val go: State<Color>, val onGo: State<Color>)

private val COLORS = mapOf(
    Light.day to listOf(0xffdeedff, 0xffebf0fd, 0xff16224f, 0xffe8452b, 0xffcf3a1f, 0xffffffff),
    Light.morning to listOf(0xffffe673, 0xfff6eff3, 0xff2e1a5e, 0xff43257a, 0xff43257a, 0xffffffff),
    Light.evening to listOf(0xffffb8b1, 0xfff6eae8, 0xff5e0e26, 0xff7a1330, 0xff7a1330, 0xffffffff),
    Light.night to listOf(0xff1a0d12, 0xff581621, 0xffffd5c9, 0xffcf6f60, 0xfff0a08c, 0xff2a0a10),
)

@Composable
fun palette(light: Light): Palette {
    val c = COLORS.getValue(light).map { animateColorAsState(Color(it), tween(900), label = "") }
    return remember { Palette(c[0], c[1], c[2], c[3], c[4], c[5]) }
}
val LocalPalette = staticCompositionLocalOf<Palette> { error("no light") }
val ink: () -> Color @Composable get() = LocalPalette.current.let { p -> remember(p) { { p.ink.value } } }

fun moves() = ValueAnimator.areAnimatorsEnabled()

/** Shrinks a text until no word is broken and nothing is cut off. */
private data class Fit(val max: TextUnit) : TextAutoSize {
    override fun TextAutoSizeLayoutScope.getFontSize(constraints: Constraints, text: AnnotatedString): TextUnit {
        var size = max
        while (size.toPx() > minOf(max.toPx() / 2, 10.dp.toPx())) { // large text may go further down than small
            val r = performLayout(constraints, text, size)
            if (!r.hasVisualOverflow && !breaksWord(r)) return size
            size *= .95f
        }
        return size
    }
}
private val WHOLE = setOf(Character.UnicodeScript.LATIN, Character.UnicodeScript.CYRILLIC, Character.UnicodeScript.ARABIC, Character.UnicodeScript.DEVANAGARI, Character.UnicodeScript.HANGUL)
fun breaksWord(r: TextLayoutResult): Boolean {
    val text = r.layoutInput.text.text
    // Hindi's vowel signs are marks, not letters.
    fun letter(i: Int) = text.getOrNull(i)?.let { it.isDigit() || (it.isLetter() || it.category.code[0] == 'M') && Character.UnicodeScript.of(it.code) in WHOLE } == true
    return (0 until r.lineCount - 1).any { val end = r.getLineEnd(it); letter(end - 1) && letter(end) }
}

fun style(size: TextUnit, weight: Int = 440, line: Float = 1.5f, spacing: Float = 0f, align: TextAlign = TextAlign.Start, tabular: Boolean = false, heading: Boolean = false) = TextStyle(
    fontFamily = Sans, fontWeight = FontWeight(weight), fontSize = size, lineHeight = line.em, letterSpacing = spacing.em, textAlign = align,
    fontFeatureSettings = if (tabular) "tnum" else null, lineBreak = if (heading) LineBreak.Heading else LineBreak.Paragraph,
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
)

/** Text. `size` is in CSS pixels, like the web's. Big text grows less than small text when the system's text size goes up: it is big already. */
@Composable
fun T(
    text: String, modifier: Modifier = Modifier, size: Float = 17f, weight: Int = 440, line: Float = 1.5f, spacing: Float = 0f, align: TextAlign = TextAlign.Start,
    color: () -> Color = ink, underline: Float = 0f, tabular: Boolean = false, heading: Boolean = false, fit: Boolean = false, oneLine: Boolean = false, simple: Boolean = false,
) {
    val laid = remember { mutableStateOf<TextLayoutResult?>(null) }
    val real = textSize(size)
    BasicText(
        text, modifier.then(if (heading) Modifier.semantics { heading() } else Modifier).then(
            if (underline == 0f) Modifier else Modifier.drawBehind {
                val r = laid.value ?: return@drawBehind
                for (l in 0 until r.lineCount) {
                    val y = r.getLineBaseline(l) + r.layoutInput.style.fontSize.toPx() * (if (underline > 1) .4f else .22f)
                    drawLine(color(), Offset(r.getLineLeft(l), y), Offset(r.getLineRight(l), y), underline.dp.toPx())
                }
            },
        ),
        style(real, weight, line, spacing, align, tabular, heading).let { if (simple) it.copy(lineBreak = LineBreak.Simple) else it }, onTextLayout = { laid.value = it }, color = { color() },
        overflow = if (oneLine && !fit) TextOverflow.Ellipsis else TextOverflow.Clip, maxLines = if (oneLine) 1 else Int.MAX_VALUE, softWrap = !oneLine,
        autoSize = if (oneLine && !fit) null else Fit(real),
    )
}
@Composable
fun textSize(size: Float): TextUnit {
    val density = LocalDensity.current
    return if (size < 24) size.sp else with(density) { (size * min(density.fontScale, 1.3f)).dp.toSp() }
}

/** Where nothing may scroll: what is in it gets smaller, step by step, until it is as low as the `room` for it. Large text goes first, then everything.
 *  It stays that small until one of the `keys` changes. With `fill` it is never lower than the room either. */
@Composable
fun Squeeze(room: Dp, modifier: Modifier = Modifier, least: Float = .5f, fill: Boolean = false, vararg keys: Any?, content: @Composable () -> Unit) {
    val density = LocalDensity.current
    var size by remember(room, density, *keys) { mutableFloatStateOf(1f) } // the write below brings another pass, which puts away what was too large
    SubcomposeLayout(modifier) { c ->
        val high = room.roundToPx(); val space = c.copy(minHeight = if (fill) high else 0, maxHeight = Constraints.Infinity)
        fun lay(k: Float) = subcompose(k) { CompositionLocalProvider(LocalDensity provides density.smaller(k)) { Box(propagateMinConstraints = true) { content() } } }.single().measure(space)
        var k = size; var all = lay(k)
        while (all.height > high && k > least) { k *= .95f; all = lay(k) }
        size = k
        layout(all.width, all.height) { all.place(0, 0) }
    }
}
private fun Density.smaller(k: Float): Density {
    if (k == 1f) return this
    val font = maxOf(fontScale * k, min(fontScale, 1f))
    return Density(density * k * fontScale / font, font)
}

/** h1, h2, h3 */
@Composable
fun H(text: String, size: Float, modifier: Modifier = Modifier, spacing: Float = -.022f, tabular: Boolean = false) =
    T(text, modifier, size, 620, 1.08f, spacing, tabular = tabular, heading = true)

// Pressing

/** Something to press: it dims under the finger, and a keyboard or a switch sees a ring around it. */
fun Modifier.press(label: String? = null, role: Role = Role.Button, enabled: Boolean = true, ring: Dp = 12.dp, onClick: () -> Unit) = composed {
    val touch = remember { MutableInteractionSource() }
    val pressed by touch.collectIsPressedAsState()
    val focused by touch.collectIsFocusedAsState()
    val dimmed by animateFloatAsState(if (pressed) .55f else 1f, tween(if (pressed) 40 else 200), label = "")
    val color = ink
    graphicsLayer { alpha = dimmed }
        .drawBehind { if (focused) drawRoundRect(color(), Offset(-2.dp.toPx(), 0f), Size(size.width + 4.dp.toPx(), size.height), CornerRadius(ring.toPx()), Stroke(3.dp.toPx())) }
        .clickable(touch, null, enabled, label, role, onClick)
}

@Composable
fun Go(text: String, modifier: Modifier = Modifier, icon: String? = "play", height: Dp = 64.dp, describe: String? = null, onClick: () -> Unit) {
    val p = LocalPalette.current
    Row(
        modifier.press(ring = 99.dp, onClick = onClick).then(if (describe != null) Modifier.semantics(mergeDescendants = true) { contentDescription = describe } else Modifier)
            .drawBehind { drawRoundRect(p.go.value, cornerRadius = CornerRadius(size.height / 2)) }
            .heightIn(min = height).padding(horizontal = 28.dp, vertical = 10.dp),
        Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally), Alignment.CenterVertically,
    ) {
        if (icon != null) Icon(icon, 26.dp) { p.onGo.value }
        // One word stays on one line, also where any letter may start a new one.
        T(text, size = 20f, weight = 640, line = 1.2f, color = { p.onGo.value }, align = TextAlign.Center, fit = true, oneLine = ' ' !in text)
    }
}

/** An underlined word to press. */
@Composable
fun Quiet(text: String, modifier: Modifier = Modifier, describe: String? = null, weight: Int = 440, onClick: () -> Unit) = Box(
    modifier.press(onClick = onClick).then(if (describe != null) Modifier.semantics(mergeDescendants = true) { contentDescription = describe } else Modifier).defaultMinSize(48.dp, 48.dp),
    Alignment.CenterStart,
) { T(text, Modifier.padding(vertical = 4.dp), underline = 1f, weight = weight, line = 1.4f) }

@Composable
fun IconButton(icon: String, describe: String, modifier: Modifier = Modifier, box: Dp = 48.dp, size: Dp = 24.dp, enabled: Boolean = true, onClick: () -> Unit) =
    Box(modifier.press(enabled = enabled, ring = 99.dp, onClick = onClick).semantics { contentDescription = describe }.size(box), Alignment.Center) { Icon(icon, size) }

// Icons: src/components/Icon.tsx, and three more by the same hand. d, stroke width (0 fills)

private val ICONS: Map<String, List<Pair<String, Float>>> = mapOf(
    "play" to listOf("M8.5 5.8v12.4L18.2 12z" to 0f, "M8.5 5.8v12.4L18.2 12z" to 2.6f),
    "pause" to listOf("M8 6.5v11M16 6.5v11" to 4.4f),
    "down" to listOf("M5 9l7 7 7-7" to 2.4f),
    "close" to listOf("M6.5 6.5l11 11m0-11l-11 11" to 2.4f),
    "moon" to listOf("M20 14.2A8.4 8.4 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2z" to 0f),
    "sun" to listOf("M12 7.6a4.4 4.4 0 1 0 0 8.8a4.4 4.4 0 1 0 0-8.8z" to 0f, "M12 2.6v1.8m0 15.2v1.8M2.6 12h1.8m15.2 0h1.8M5.4 5.4l1.2 1.2m10.8 10.8l1.2 1.2m0-13.2l-1.2 1.2M6.6 17.4l-1.2 1.2" to 2.2f),
    "back" to listOf("M8.625 4.125H12A8.25 8.25 0 1 1 4.2 9.75M11.625 1.125l-3 3 3 3" to 1.65f),
    "ahead" to listOf("M15.375 4.125H12A8.25 8.25 0 1 0 19.8 9.75M12.375 1.125l3 3-3 3" to 1.65f),
    "heart" to listOf("M12 20l-7.6-7.7a4.7 4.7 0 0 1 6.65-6.65L12 6.6l.95-.95a4.7 4.7 0 0 1 6.65 6.65z" to 2.2f),
    "loved" to listOf("M12 20l-7.6-7.7a4.7 4.7 0 0 1 6.65-6.65L12 6.6l.95-.95a4.7 4.7 0 0 1 6.65 6.65z" to 0f, "M12 20l-7.6-7.7a4.7 4.7 0 0 1 6.65-6.65L12 6.6l.95-.95a4.7 4.7 0 0 1 6.65 6.65z" to 2.2f),
    "load" to listOf("M12 4v10.6m-4.8-4.4l4.8 4.8 4.8-4.8M5.5 19.8h13" to 2.2f),
    "check" to listOf("M5 12.6l4.6 4.6L19 7.4" to 2.4f),
)
private val PATHS = HashMap<String, List<Pair<Path, Float>>>()

@Composable
fun Icon(name: String, size: Dp = 24.dp, color: (() -> Color)? = null) {
    val paint = color ?: ink
    val paths = remember(name) { PATHS.getOrPut(name) { ICONS.getValue(name).map { (d, w) -> PathParser().parsePathString(d).toPath() to w } } }
    val fifteen = if (name == "back" || name == "ahead") rememberTextMeasurer() else null
    Canvas(Modifier.size(size)) {
        scale(this.size.width / 24, Offset.Zero) {
            for ((path, width) in paths) if (width == 0f) drawPath(path, paint()) else drawPath(path, paint(), style = Stroke(width, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        fifteen?.measure("15", style((this.size.width * .297f).toSp(), 700, 1f))?.let {
            drawText(it, paint(), Offset(center.x - it.size.width / 2, center.y + this.size.height * .015f - it.size.height / 2 + it.size.height * .02f))
        }
    }
}

/** How far a download is: a ring that fills, around the square that stops it. */
@Composable
fun Ring(percent: Int?) {
    val paint = ink
    Canvas(Modifier.size(24.dp)) {
        val line = Stroke(2.2.dp.toPx(), cap = StrokeCap.Round); val r = 9.dp.toPx(); val at = Offset(center.x - r, center.y - r); val all = Size(2 * r, 2 * r)
        drawArc(paint().copy(alpha = .26f), 0f, 360f, false, at, all, style = line)
        if (percent != null) drawArc(paint(), -90f, 3.6f * percent.coerceAtLeast(2), false, at, all, style = line)
        drawRoundRect(paint(), Offset(center.x - 3.dp.toPx(), center.y - 3.dp.toPx()), Size(6.dp.toPx(), 6.dp.toPx()), CornerRadius(1.5.dp.toPx()))
    }
}

// Choosing and asking

private object Under : PopupPositionProvider {
    override fun calculatePosition(anchorBounds: IntRect, windowSize: IntSize, layoutDirection: LayoutDirection, popupContentSize: IntSize): IntOffset {
        val x = if (layoutDirection == LayoutDirection.Ltr) anchorBounds.left - 20 else anchorBounds.right - popupContentSize.width + 20
        val y = if (anchorBounds.bottom + popupContentSize.height > windowSize.height) anchorBounds.top - popupContentSize.height else anchorBounds.bottom
        return IntOffset(x.coerceIn(0, maxOf(0, windowSize.width - popupContentSize.width)), y.coerceIn(0, maxOf(0, windowSize.height - popupContentSize.height)))
    }
}

/** A short list to pick from, over what was pressed. */
@Composable
fun Menu(options: List<String>, chosen: Int?, onClose: () -> Unit, onPick: (Int) -> Unit) = Popup(Under, onClose, PopupProperties(focusable = true)) {
    val p = LocalPalette.current
    Column(
        Modifier.padding(8.dp).background(p.cloth.value, RoundedCornerShape(24.dp)).border(1.5.dp, p.ink.value, RoundedCornerShape(24.dp)).padding(vertical = 8.dp).widthIn(min = 160.dp, max = 320.dp).verticalScroll(rememberScrollState()),
    ) {
        options.forEachIndexed { i, text ->
            Box(Modifier.press(role = if (chosen == null) Role.Button else Role.RadioButton) { onClose(); onPick(i) }.semantics { if (chosen != null) this[androidx.compose.ui.semantics.SemanticsProperties.Selected] = i == chosen }.heightIn(min = 48.dp).padding(horizontal = 24.dp, vertical = 8.dp), Alignment.CenterStart) {
                T(text, weight = if (i == chosen) 640 else 440, line = 1.3f)
            }
        }
    }
}

/** A question over everything else. */
@Composable
fun Ask(title: String, onClose: () -> Unit, content: @Composable () -> Unit) = Dialog(onClose, DialogProperties(usePlatformDefaultWidth = false)) {
    val p = LocalPalette.current
    Column(
        Modifier.padding(20.dp).widthIn(max = 460.dp).background(p.cloth.value, RoundedCornerShape(28.dp)).verticalScroll(rememberScrollState()).padding(28.dp),
        Arrangement.spacedBy(12.dp),
    ) {
        H(title, 27f)
        content()
    }
}
