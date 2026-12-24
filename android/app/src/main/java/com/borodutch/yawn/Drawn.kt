package com.borodutch.yawn

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.IntSize
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/* The bed without OpenGL: the same cloth, light and hem as in sheet.frag, the cloth coloured once per light and size.
   ponytail: it does not breathe, has no weave, and the week's hills throw no folds; those need the shader. */

private fun mix(a: Float, b: Float, t: Float) = a + (b - a) * t
private fun smooth(a: Float, b: Float, x: Float): Float { val t = ((x - a) / (b - a)).coerceIn(0f, 1f); return t * t * (3 - 2 * t) }

/** OKLab to sRGB. */
private fun rgb(l: Float, a: Float, b: Float): Int {
    val x = (l + .3963377774f * a + .2158037573f * b).pow(3); val y = (l - .1055613458f * a - .0638541728f * b).pow(3); val z = (l - .0894841775f * a - 1.291485548f * b).pow(3)
    fun one(v: Float) = v.coerceIn(0f, 1f).let { if (it <= .0031308f) 12.92f * it else 1.055f * it.pow(1 / 2.4f) - .055f }.let { (it * 255).roundToInt() }
    return 0xff shl 24 or (one(4.0767416621f * x - 3.3077115913f * y + .2309699292f * z) shl 16) or (one(-1.2684380046f * x + 2.6097574011f * y - .3413193965f * z) shl 8) or one(-.0041960863f * x - .7034186147f * y + 1.707614701f * z)
}

private const val FLAT = .62f

/** The cloth over the whole stage, one pixel per dp: what sheet.frag does below the hem. */
private fun cloth(context: Context, W: Int, H: Int, lie: Lie): ImageBitmap {
    val picture = context.assets.open(lie.shape.picture).use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = 2 })!! }
    val pw = picture.width; val ph = picture.height / 2 // the lower half is a breath in
    val map = IntArray(pw * ph).also { picture.getPixels(it, 0, pw, 0, 0, pw, ph) }
    picture.recycle()
    val colors = lie.light.cloth.map(::lab); val (lampX, lampY, falls, matters) = lie.light.lamp
    val shades = IntArray(256) { i ->
        val t = i / 255f * 4; val n = t.toInt().coerceAtMost(3); val s = smooth(0f, 1f, t - n)
        rgb(mix(colors[n][0], colors[n + 1][0], s), mix(colors[n][1], colors[n + 1][1], s), mix(colors[n][2], colors[n + 1][2], s))
    }
    val U = lie.word[2] / 31.5f; val tall = lie.word[3] / U; val (ax, ay, aw, ah) = lie.shape.area.asList()
    val out = IntArray(W * H)
    for (y in 0 until H) for (x in 0 until W) {
        val px = (x - lie.word[0]) / U; val py = (y - lie.word[1]) / U
        val qx = (px - ax) / aw; val qy = (py - ay) / ah
        val rim = smooth(0f, 1f, min(qx * aw * .5f, (1 - qx) * aw * .17f)) * smooth(0f, 1f, min(qy * ah * .5f, (1 - qy) * ah * .17f))
        val away = hypot(max(max(-px, px - 31.5f), 0f), max(max(-py, py - tall), 0f))
        val still = max(lie.calm * smooth(0f, 7f, away), 1 - rim)
        val v = if (still >= 1) FLAT else mix((map[(qy * ph).toInt().coerceIn(0, ph - 1) * pw + (qx * pw).toInt().coerceIn(0, pw - 1)] and 255) / 255f, FLAT, still)
        val lx = (x - lampX * W) / H; val ly = (y - lampY * H) / H
        var t = v * mix(1f, 1.12f / (1 + (lx * lx + ly * ly) * falls), matters) * 1.24f
        if (matters > .8f) t -= max(t - .72f, 0f) * .5f
        out[y * W + x] = shades[(t * 255).roundToInt().coerceIn(0, 255)]
    }
    return Bitmap.createBitmap(out, W, H, Bitmap.Config.ARGB_8888).asImageBitmap()
}

/** The hem, drawn around y = 0, in dp. */
private fun hemLine(W: Float, H: Float, lie: Lie) = Path().apply {
    val S = sqrt(W * H)
    for (i in 0..120) {
        val x = W * i / 120; val X = x / S
        var y = (.0076f * sin(X * 5.4f + 4) + .0046f * sin(X * 12.2f + 6) + .0019f * sin(X * 27.6f + 3)) * S
        if (lie.word[3] > 1) y *= 1 - .7f * smooth(.62f, .74f, x / W)
        lie.days.forEachIndexed { n, day -> val d = (x - lie.week[0]) / lie.week[1] - n; if (abs(d) < 1) y -= day * cos(d * PI.toFloat() / 2).pow(2) }
        if (i == 0) moveTo(x, y) else lineTo(x, y)
    }
}

/** How much brighter or darker than the cloth the rolled edge and its seam are, `e` rolls below the hem. */
private fun rolled(e: Float): Float {
    val s = (2 * e - 1).coerceIn(-.985f, .985f); val slope = -.7f * s / sqrt(1 - s * s)
    val roll = if (e < 1) (1 + .746f * slope) / hypot(1f, slope) else 1f
    return mix(1f, max(roll, .1f).pow(.8f), .8f) * (1 - .22f * exp(-((e - 1) / .16f).pow(2)))
}

/** The word "yawn" as one line, 31.5 wide and `tall` high: src/bed/letters.ts. */
fun letters(tall: Float): Path {
    val bottom = tall - 1; val bowl = 1 + (tall - 4.05f) / 2; val eye = 3.05f + (tall - 2) * .4f
    return PathParser().parsePathString(
        "M1 1V${bowl}a2.05 2.05 0 0 0 4.1 0M5.1 1V${bottom - 2.05f}a2.05 2.05 0 0 1-3.69 1.23" +
            "M8.3 4.15V3.05a2.05 2.05 0 0 1 4.1 0V${bottom - 2.05f}a2.05 2.05 0 0 1-4.1 0V${eye}a2.05 2.05 0 0 1 4.1 0" +
            "M15.6 1V${bottom - 1.9f}a1.9 1.9 0 0 0 3.8 0V1M19.4 ${bottom - 1.9f}a1.9 1.9 0 0 0 3.8 0V1" +
            "M26.4 ${bottom}V3.05a2.05 2.05 0 0 1 4.1 0V$bottom",
    ).toPath()
}

/** The word alone on the wall: what there is until the picture is ready. */
@Composable
fun Word(lie: Lie, color: () -> Color, modifier: Modifier = Modifier) {
    if (lie.shape == Shape.plain) return
    val path = remember(lie.shape) { letters(lie.shape.height) }
    Canvas(modifier.fillMaxSize()) {
        translate(lie.word[0] * density, lie.word[1] * density) {
            scale(lie.word[2] / 31.5f * density, Offset.Zero) { drawPath(path, color(), style = Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
        }
    }
}

@Composable
fun Drawn(W: Float, H: Float, lie: Lie, hem: () -> Float, lift: () -> Float) {
    val context = LocalContext.current.applicationContext
    val sheet by produceState<ImageBitmap?>(null, W, H, lie.light, lie.shape, lie.word, lie.calm) {
        value = withContext(Dispatchers.Default) { cloth(context, W.roundToInt().coerceAtLeast(1), H.roundToInt().coerceAtLeast(1), lie) }
    }
    val line = remember(W, H, lie.shape, lie.days, lie.week) { hemLine(W, H, lie) }
    val cut = remember(line, H) { Path().apply { addPath(line); lineTo(W, H * 2.5f); lineTo(0f, H * 2.5f); close() } }
    val (lampX, lampY, falls, matters) = lie.light.lamp
    fun lit(hex: Int) = lab(hex).let { c -> Array(17) { i -> i / 16f to Color(rgb(c[0] * mix(1f, .55f + .6f / (1 + (i / 6f).pow(2) * falls), matters), c[1], c[2])) } }
    val wall = remember(lie.light) { lit(lie.light.wall) }
    val ink = remember(lie.light) { lit(lie.light.ink) }
    val word = remember(lie.shape) { if (lie.shape == Shape.plain) null else letters(lie.shape.height) }
    val dark = Color(lie.light.cloth[0] or (0xff shl 24)); val bright = Color(lie.light.cloth[4] or (0xff shl 24))
    val roll = sqrt(W * H) * .02f
    Canvas(Modifier.fillMaxSize()) {
        scale(density, Offset.Zero) {
            fun glow(stops: Array<Pair<Float, Color>>) = Brush.radialGradient(*stops, center = Offset(lampX * W, lampY * H), radius = H * 16 / 6)
            val all = Size(W, H)
            drawRect(glow(wall), size = all)
            word?.let { path ->
                val u = lie.word[2] / 31.5f
                translate(lie.word[0], lie.word[1]) {
                    scale(u, Offset.Zero) {
                        drawPath(path, Brush.radialGradient(*ink, center = Offset((lampX * W - lie.word[0]) / u, (lampY * H - lie.word[1]) / u), radius = H * 16 / 6 / u), style = Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
                    }
                }
            }
            val y = hem() - lift()
            translate(0f, y) {
                for (i in 1..14) drawPath(line, dark, alpha = .021f, style = Stroke(sqrt(W * H) * .1f * (i / 14f).pow(3) * 2))
                clipPath(cut) {
                    translate(0f, -y) { sheet?.let { drawImage(it, dstSize = IntSize(W.roundToInt() + 1, H.roundToInt() + 1)) } ?: drawRect(Color(lie.light.cloth[3] or (0xff shl 24)), size = all) }
                    for (i in 0 until 16) {
                        val e = (i + .5f) / 16 * 1.4f; val by = rolled(e)
                        translate(0f, e * roll) { drawPath(line, if (by < 1) dark else bright, alpha = (abs(1 - by) * .9f).coerceAtMost(1f), style = Stroke(1.4f * roll / 16)) }
                    }
                }
            }
            if (lie.dim < 1) drawRect(Color.Black, alpha = 1 - lie.dim.pow(1.4f), size = all)
        }
    }
}
