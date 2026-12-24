package com.borodutch.yawn

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.BitmapFactory
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLSurface
import android.opengl.GLES20.*
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.SystemClock
import android.view.Choreographer
import android.view.Surface
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cbrt
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt

/* The bed: a wall, the word "yawn", and a sheet pulled over it. A port of src/bed/bed.ts, with its numbers; the shader and the
   pictures of the cloth are the web's own files. The rest of the app only says where the hem is and where the word lies, in dp. */

/** A light is a wall, the letters, and the cloth from its deepest shadow to its brightest crest.
 *  lamp: x, y on the screen (0..1), how fast it falls off, how much it matters. */
enum class Light(val wall: Int, val ink: Int, val cloth: List<Int>, val lamp: List<Float>) {
    morning(0xffcc57, 0x43257a, listOf(0x7a5a9e, 0xb99ccc, 0xddcbe4, 0xf8f2f4, 0xffffff), listOf(.2f, 0f, .25f, .5f)),
    day(0xc4d3f7, 0xe8452b, listOf(0x4a5da6, 0x8297dc, 0xb9c8f2, 0xeef2fd, 0xffffff), listOf(.2f, 0f, .25f, .5f)),
    evening(0xf2a19a, 0x7a1330, listOf(0x6a4460, 0xb47f92, 0xdfbcc0, 0xf8edea, 0xffffff), listOf(.2f, 0f, .25f, .5f)),
    night(0x13070b, 0xcf6f60, listOf(0x0a0306, 0x26080f, 0x5b1622, 0xa13c40, 0xe08d7c), listOf(.12f, .1f, .9f, .85f));

    /** cloth (15), wall (3), ink (3), lamp (4): one flat list, so changing the light is one blend. */
    val paint: FloatArray by lazy { (cloth.flatMap { lab(it).asList() } + lab(wall).asList() + lab(ink).asList() + lamp).toFloatArray() }
}

fun lightAt(hour: Int, dark: Boolean) = when {
    dark -> Light.night
    hour in 5..10 -> Light.morning
    hour in 11..16 -> Light.day
    else -> Light.evening
}

/** What each baked picture covers, in half letter strokes from the word's top left corner: x, y, width, height.
 *  `height` is how high the letters are in the same unit; the word is always 31.5 wide. */
enum class Shape(val picture: String, val area: FloatArray, val height: Float) {
    wide("wide.webp", floatArrayOf(-5f, -6f, 56f, 36f), 19.5f),
    tall("tall.webp", floatArrayOf(-4f, -9f, 46f, 81f), 30f),
    plain("plain.webp", floatArrayOf(-8f, -8f, 68f, 42.5f), 0f), // a sheet with nobody under it
}

/** How the bed lies. */
data class Lie(
    val light: Light, val shape: Shape,
    /** Where the word is: x, y, width, height. */
    val word: List<Float>,
    /** Height of the hem. */
    val edge: Float,
    /** How smooth the cloth lies away from the word, 0..1. */
    val calm: Float = .45f,
    val dim: Float = 1f,
    /** How far each day of the week lifts the sheet, and where the days are: first x, column width. */
    val days: List<Float> = List(7) { 0f }, val week: List<Float> = listOf(0f, 1f, 0f),
    /** Below 1 is a slower, heavier pull. */
    val pace: Float = 1f,
    /** The sheet moves up over the wall with the page. */
    val scrolls: Boolean = true,
)

fun lab(hex: Int): FloatArray {
    val (r, g, b) = listOf(16, 8, 0).map { (hex shr it and 255) / 255f }.map { if (it <= .04045f) it / 12.92f else ((it + .055f) / 1.055f).pow(2.4f) }
    val l = cbrt(.4122214708f * r + .5363325363f * g + .0514459929f * b)
    val m = cbrt(.2119034982f * r + .6806995451f * g + .1073969566f * b)
    val s = cbrt(.0883024619f * r + .2817188376f * g + .6299787005f * b)
    return floatArrayOf(.2104542553f * l + .793617785f * m - .0040720468f * s, 1.9779984951f * l - 2.428592205f * m + .4505937099f * s, .0259040371f * l + .7827717662f * m - .808675766f * s)
}

// Breathing changes the light by less than one step of brightness per frame at this rate, so more frames only heat the device.
private const val CALM = 1000L / 15

/** Moves the sheet. All of it runs on the main thread, one step per frame of the display, so the words that lie on the sheet move
 *  with it; only the drawing is on a thread of its own. */
class Bed(context: Context) : Choreographer.FrameCallback {
    /** Where the hem is. */
    var hem by mutableFloatStateOf(0f); private set
    /** Whether the sheet reaches the top of the screen. */
    var covered by mutableStateOf(false); private set
    /** What there is to see: the picture, the simple bed drawn in its place, or neither yet. */
    var live by mutableStateOf(false); private set
    var broken by mutableStateOf(false); private set
    /** How far the page is scrolled, in dp. */
    var scroll: () -> Float = { 0f }

    private val painter = Painter(context.applicationContext, ::onDrawn) { live = false; broken = true }
    private val clock = Choreographer.getInstance()
    private val handler = Handler(Looper.getMainLooper())

    private var to = Lie(Light.day, Shape.plain, listOf(0f, 0f, 1f, 1f), 0f, 0f)
    private val word = floatArrayOf(0f, 0f, 1f, 1f)
    private val days = FloatArray(7)
    private var paint = Light.day.paint.copyOf()
    private var edge = 0f; private var side = 0f; private var calm = 0f; private var dim = 1f
    private var speed = 0f; private var sideSpeed = 0f; private var lift = 0f; private var slip = 0f; private var breath = 0f
    private var last = 0L; private var laid = false; private var shown = false
    private var due = false; private var resting = false
    private var width = 1f; private var height = 1f; private var density = 1f

    private fun onDrawn() { if (!live && shown) live = true }

    fun view(context: Context): View = painter.view(context)

    fun lie(next: Lie, w: Float, h: Float, density: Float, jump: Boolean = false) {
        width = w; height = h; this.density = density
        if (next == to && laid && !jump) return
        val up = if (next.scrolls) scroll() else 0f
        if (next.scrolls != to.scrolls) slip += lift - up // let go of the difference slowly
        val soon = resting && !jump && abs(next.edge - to.edge) < 2 // the next calm frame will do
        if (next.shape != to.shape || !laid) next.word.forEachIndexed { i, v -> word[i] = v } // another picture hangs elsewhere: go there at once
        to = next
        laid = true
        if (jump) {
            settle()
            step0(0f)
        }
        if (!soon) wake()
    }

    private fun settle() {
        edge = to.edge; side = to.edge; calm = to.calm; dim = to.dim
        to.word.forEachIndexed { i, v -> word[i] = v }
        to.days.forEachIndexed { i, v -> days[i] = v }
        to.light.paint.copyInto(paint)
        speed = 0f; sideSpeed = 0f; slip = 0f
    }

    /** One step towards `to`. Says whether anything still moves enough to need every frame. */
    private fun step(dt: Float): Boolean {
        // The sheet is a heavy spring; its sides trail behind the hand.
        val k = 70 * to.pace * to.pace; val damp = 13.5f * to.pace
        repeat(4) {
            speed += ((to.edge - edge) * k - speed * damp) * (dt / 4)
            edge += speed * (dt / 4)
            sideSpeed += ((edge - side) * k * .9f - sideSpeed * damp) * (dt / 4)
            side += sideSpeed * (dt / 4)
        }
        var busy = abs(speed) + abs(sideSpeed) > 12 || abs(to.edge - edge) > 1
        val ease = 1 - exp(-dt * 5.5f * to.pace); val slower = 1 - exp(-dt * 2.6f * to.pace)
        fun near(a: Float, b: Float, by: Float, visible: Float): Float {
            if (abs(b - a) > visible) busy = true
            return a + (b - a) * by
        }
        slip = near(slip, 0f, ease, .7f)
        for (i in word.indices) word[i] = near(word[i], to.word[i], ease, .7f)
        for (i in days.indices) days[i] = near(days[i], to.days[i], ease, .7f)
        calm = near(calm, to.calm, ease, .02f)
        dim = near(dim, to.dim, slower, .02f)
        val target = to.light.paint
        for (i in paint.indices) paint[i] = near(paint[i], target[i], slower, .004f)
        return busy
    }

    /** Moves by `dt` seconds and hands the frame to the painter. */
    private fun step0(dt: Float): Boolean {
        val still = !ValueAnimator.areAnimatorsEnabled()
        val up = if (to.scrolls) scroll() else 0f; val scrolled = up != lift
        lift = up
        breath += dt
        val moving = if (still) { settle(); false } else step(dt) || scrolled
        if (hem != edge) hem = edge
        val under = edge < lift + slip
        if (covered != under) covered = under
        val air = if (still) 0f else .5f - .5f * cos(2 * PI.toFloat() * (breath / 6.6f % 1).pow(1.25f))
        painter.draw(Frame(width, height, density, to.shape, floatArrayOf(edge, side), word.copyOf(), paint.copyOf(), to.week.toFloatArray(), days.copyOf(), air, dim, calm, lift + slip, moving))
        return moving
    }

    override fun doFrame(nanos: Long) {
        due = false
        resting = false
        if (!shown || !laid) return
        val ms = nanos / 1_000_000
        val moving = step0(((ms - last) / 1000f).coerceIn(0f, .1f))
        last = ms
        if (moving) next()
        else if (ValueAnimator.areAnimatorsEnabled()) {
            resting = true
            handler.postDelayed(calmly, CALM)
        }
    }
    private val calmly = Runnable { next() }
    private fun next() {
        if (due) return
        due = true
        clock.postFrameCallback(this)
    }
    private fun stop() {
        handler.removeCallbacks(calmly)
        clock.removeFrameCallback(this)
        due = false
        resting = false
    }
    /** Something changed: draw the next frame, not the next calm one. */
    fun wake() {
        if (!shown || !laid || due) return
        stop()
        next()
    }

    /** Whether the stage was another size until now. */
    fun resized(w: Float, h: Float) = w != width || h != height
    /** Leaves the canvas for the drawn bed, as when OpenGL fails. */
    fun breakOff() { live = false; broken = true }

    fun show(yes: Boolean) {
        shown = yes
        if (yes) wake() else stop()
    }
    fun destroy() {
        shown = false
        stop()
        painter.destroy()
    }
}

/** Everything one picture needs. */
class Frame(
    val width: Float, val height: Float, val density: Float, val shape: Shape, val edge: FloatArray, val word: FloatArray, val paint: FloatArray,
    val week: FloatArray, val days: FloatArray, val breath: Float, val dim: Float, val calm: Float, val lift: Float, val moving: Boolean,
)

/** Draws the bed with OpenGL on its own thread. A frame that comes while another is being drawn replaces the one that waits. */
private class Painter(private val context: Context, private val onDrawn: () -> Unit, private val onBroken: () -> Unit) {
    private val thread = HandlerThread("bed").apply { start() }
    /** Not `handler`: inside a View that is the View's own. */
    private val own = Handler(thread.looper)
    private val main = Handler(Looper.getMainLooper())
    private val latest = AtomicReference<Frame?>()
    private var current: Frame? = null

    private var display: EGLDisplay = EGL14.EGL_NO_DISPLAY
    private var egl: EGLContext = EGL14.EGL_NO_CONTEXT
    private var config: EGLConfig? = null
    private var window: EGLSurface = EGL14.EGL_NO_SURFACE
    private var surface: Surface? = null
    private var at = emptyMap<String, Int>()
    private val cloths = HashMap<Shape, Int>()
    private var bufferW = 0; private var bufferH = 0
    @Volatile private var buffer: (Int, Int) -> Unit = { _, _ -> }
    @Volatile private var broken = false
    private var ready = false
    private var waited = 0; private var late = 0
    /** The size of the surface, as the system says. */
    private var haveW = 0; private var haveH = 0

    fun draw(frame: Frame) {
        if (latest.getAndSet(frame) == null) own.post(::paint)
    }
    fun destroy() {
        own.post(::release)
        thread.quitSafely()
    }

    private fun check(ok: Boolean, what: String) { if (!ok) throw IllegalStateException("$what ${EGL14.eglGetError()} ${glGetError()}") }

    private fun attach(to: Surface) = guarded {
        detach()
        if (egl == EGL14.EGL_NO_CONTEXT) setUp()
        window = EGL14.eglCreateWindowSurface(display, config, to, intArrayOf(EGL14.EGL_NONE), 0)
        check(window != EGL14.EGL_NO_SURFACE, "surface")
        surface = to
        check(EGL14.eglMakeCurrent(display, window, window, egl), "current")
        if (at.isEmpty()) program()
        current?.let(::render)
    }
    private fun detach() {
        if (window == EGL14.EGL_NO_SURFACE) return
        EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT)
        EGL14.eglDestroySurface(display, window)
        window = EGL14.EGL_NO_SURFACE
        surface = null
    }
    private fun release() {
        detach()
        if (egl != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, egl)
        egl = EGL14.EGL_NO_CONTEXT
        at = emptyMap()
        cloths.clear()
    }

    private fun setUp() {
        display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
        check(EGL14.eglInitialize(display, IntArray(1), 0, IntArray(1), 0), "display")
        val found = arrayOfNulls<EGLConfig>(1)
        val want = intArrayOf(EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGL14.EGL_NONE)
        check(EGL14.eglChooseConfig(display, want, 0, found, 0, 1, IntArray(1), 0) && found[0] != null, "config")
        config = found[0]
        egl = EGL14.eglCreateContext(display, config, EGL14.EGL_NO_CONTEXT, intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE), 0)
        check(egl != EGL14.EGL_NO_CONTEXT, "context")
    }
    private fun program() {
        val program = glCreateProgram()
        for ((type, source) in listOf(GL_VERTEX_SHADER to "attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }", GL_FRAGMENT_SHADER to context.assets.open("sheet.frag").use { it.reader().readText() })) {
            val shader = glCreateShader(type)
            glShaderSource(shader, source)
            glCompileShader(shader)
            glAttachShader(program, shader)
        }
        glBindAttribLocation(program, 0, "a")
        glLinkProgram(program)
        val linked = IntArray(1)
        glGetProgramiv(program, GL_LINK_STATUS, linked, 0)
        check(linked[0] == GL_TRUE, "program ${glGetProgramInfoLog(program)}")
        glUseProgram(program)
        glEnableVertexAttribArray(0)
        val corners = ByteBuffer.allocateDirect(24).order(ByteOrder.nativeOrder()).asFloatBuffer().put(floatArrayOf(-1f, -1f, 3f, -1f, -1f, 3f)).apply { rewind() }
        val buffer = IntArray(1)
        glGenBuffers(1, buffer, 0)
        glBindBuffer(GL_ARRAY_BUFFER, buffer[0])
        glBufferData(GL_ARRAY_BUFFER, 24, corners, GL_STATIC_DRAW)
        glVertexAttribPointer(0, 2, GL_FLOAT, false, 0, 0)
        at = "res edge word area lamp cloth wall ink week dpr breath dim calm lift days".split(' ').associateWith { glGetUniformLocation(program, it) }
        cloths.clear()
    }
    private fun cloth(shape: Shape) = cloths.getOrPut(shape) {
        val picture = context.assets.open(shape.picture).use { BitmapFactory.decodeStream(it) }
        val w = picture.width; val h = picture.height
        val grey = ByteBuffer.allocateDirect(w * h)
        val row = IntArray(w); val bytes = ByteArray(w)
        for (y in 0 until h) { picture.getPixels(row, 0, w, 0, y, w, 1); for (x in 0 until w) bytes[x] = row[x].toByte(); grey.put(bytes) }
        grey.rewind()
        picture.recycle()
        val name = IntArray(1)
        glGenTextures(1, name, 0)
        glBindTexture(GL_TEXTURE_2D, name[0])
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE)
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE)
        glTexParameteri(GL_TEXTURE_2D, GL_TEXTURE_MIN_FILTER, GL_LINEAR)
        glPixelStorei(GL_UNPACK_ALIGNMENT, 1)
        glTexImage2D(GL_TEXTURE_2D, 0, GL_LUMINANCE, w, h, 0, GL_LUMINANCE, GL_UNSIGNED_BYTE, grey)
        check(glGetError() == GL_NO_ERROR, "picture")
        name[0]
    }

    /** Whatever goes wrong with OpenGL ends in the drawn bed, never in a black screen. */
    private fun guarded(work: () -> Unit) {
        if (broken) return
        try { work() } catch (e: Exception) {
            android.util.Log.w("yawn", "no canvas: ${e.message}")
            broken = true
            try { release() } catch (_: Exception) { }
            main.post(onBroken)
        }
    }

    private fun paint() {
        val frame = latest.getAndSet(null) ?: return
        current = frame
        if (window != EGL14.EGL_NO_SURFACE) guarded { render(frame) }
    }
    private fun render(f: Frame) {
        val ratio = min(f.density, 2f) * scale
        val w = (f.width * ratio).roundToInt(); val h = (f.height * ratio).roundToInt()
        if (w < 1 || h < 1) return
        if (w != bufferW || h != bufferH) { bufferW = w; bufferH = h; buffer(w, h) }
        // The surface follows a change of size a little later. Until then the old picture stays, but not for ever.
        fun fits(w: Int, h: Int) = abs(w * f.height / (h * f.width) - 1) < .02f
        if (haveH > 0 && !fits(haveW, haveH) && ++waited < 30) return
        waited = 0
        glBindTexture(GL_TEXTURE_2D, cloth(f.shape))
        val size = IntArray(2)
        EGL14.eglQuerySurface(display, window, EGL14.EGL_WIDTH, size, 0)
        EGL14.eglQuerySurface(display, window, EGL14.EGL_HEIGHT, size, 1)
        glViewport(0, 0, size[0], size[1])
        glUniform2f(at.getValue("res"), size[0].toFloat(), size[1].toFloat())
        glUniform1f(at.getValue("dpr"), size[0] / f.width)
        glUniform2fv(at.getValue("edge"), 1, f.edge, 0)
        glUniform4fv(at.getValue("word"), 1, f.word, 0)
        glUniform4fv(at.getValue("area"), 1, f.shape.area, 0)
        glUniform3fv(at.getValue("cloth"), 5, f.paint, 0)
        glUniform3fv(at.getValue("wall"), 1, f.paint, 15)
        glUniform3fv(at.getValue("ink"), 1, f.paint, 18)
        glUniform4fv(at.getValue("lamp"), 1, f.paint, 21)
        glUniform3fv(at.getValue("week"), 1, f.week, 0)
        glUniform1fv(at.getValue("days"), 7, f.days, 0)
        glUniform1f(at.getValue("breath"), f.breath)
        glUniform1f(at.getValue("dim"), f.dim)
        glUniform1f(at.getValue("calm"), f.calm)
        glUniform1f(at.getValue("lift"), f.lift)
        glDrawArrays(GL_TRIANGLES, 0, 3)
        if (!EGL14.eglSwapBuffers(display, window)) {
            val error = EGL14.eglGetError()
            if (error == EGL14.EGL_CONTEXT_LOST) { val s = surface; release(); s?.let(::attach); return }
            if (error != EGL14.EGL_BAD_SURFACE && error != EGL14.EGL_BAD_NATIVE_WINDOW) check(false, "swap $error")
            return
        }
        if (!fits(size[0], size[1]) && ++late < 4) return render(f) // that buffer still had the old size, the next one has not
        late = 0
        drawn.forEach(Runnable::run)
        drawn.clear()
        if (!ready) { ready = true; main.post(onDrawn); own.post { guarded { cloth(Shape.plain) } } } // the other pages lie on it, so have it ready
        val ms = SystemClock.uptimeMillis()
        if (f.moving && wasMoving && ms - lastDrawn < 500) watch((ms - lastDrawn).toInt())
        wasMoving = f.moving
        lastDrawn = ms
    }

    // If motion keeps missing frames, draw fewer pixels. If that does not help, the device is only saving power: go back.
    private var lastDrawn = 0L; private var wasMoving = false
    private var scale = 1f; private var watched = 0; private var spent = 0; private var before = Float.MAX_VALUE
    private fun watch(gap: Int) {
        spent += gap
        if (++watched < 20) return
        val mean = spent / watched.toFloat()
        watched = 0
        spent = 0
        if (mean < 24 || before == 0f) return
        val helped = mean < before * .9f
        if (helped && scale <= .5f) return
        scale = if (helped) scale * .75f else 1f
        before = if (helped) mean else 0f
    }

    /** A surface of its own, not a TextureView: breathing costs 2% of a core that way instead of 26%, as the text above is not drawn again with every
     *  frame. The price is that sheet and text are two pictures, so on a new size the sheet waits until its surface has that size too. */
    fun view(context: Context): View = SurfaceView(context).apply {
        this@Painter.buffer = { w, h -> main.post { holder.setFixedSize(w, h) } }
        holder.addCallback(object : SurfaceHolder.Callback2 {
            override fun surfaceCreated(holder: SurfaceHolder) { own.post { attach(holder.surface) } }
            override fun surfaceChanged(holder: SurfaceHolder, format: Int, w: Int, h: Int) { own.post { haveW = w; haveH = h; again() } }
            override fun surfaceDestroyed(holder: SurfaceHolder) {
                val gone = java.util.concurrent.CountDownLatch(1) // the surface may not be touched after this returns
                own.post { detach(); gone.countDown() }
                gone.await(1, java.util.concurrent.TimeUnit.SECONDS)
            }
            override fun surfaceRedrawNeeded(holder: SurfaceHolder) = Unit
            override fun surfaceRedrawNeededAsync(holder: SurfaceHolder, done: Runnable) {
                own.post { drawn += done; again() }
                own.postDelayed({ if (drawn.remove(done)) done.run() }, 500)
            }
        })
    }
    /** Who waits for a picture that fits. */
    private val drawn = mutableListOf<Runnable>()
    private fun again() { current?.let { f -> if (window != EGL14.EGL_NO_SURFACE) guarded { render(f) } } }
}
