package com.borodutch.yawn

import kotlin.math.max
import kotlin.math.min
import kotlin.math.sqrt

/** What is not free along the edges of the window, in dp. */
data class Edges(val left: Float = 0f, val top: Float = 0f, val right: Float = 0f, val bottom: Float = 0f)

/** A hinge that is half open or takes away a strip of the screen: from and to, in dp, across (a table-top) or down (a book). */
data class Hinge(val across: Boolean, val from: Float, val to: Float)

data class Layout(
    val W: Float, val H: Float,
    /** One narrow column, a phone on its side, or the ruler beside the bed. */
    val phone: Boolean, val low: Boolean, val side: Boolean,
    val pad: Float, val shape: Shape, val word: List<Float>,
    /** Where the hem is at the longest and at the shortest rest. */
    val hi: Float, val lo: Float,
    /** Under the word, on the You page, and how thick the rolled edge is. */
    val foot: Float, val week: Float, val roll: Float,
    /** Where the second column starts, from the side the page starts on. */
    val col: Float,
    /** Where a hinge says the lower half starts, or 0. */
    val fold: Float,
    /** Half open like a book: a page on each side of the hinge. */
    val book: Boolean = false,
) {
    val columns get() = low || side
    /** A small phone on its side: everything a little closer together. */
    val tight get() = low && H < 400
    /** How wide the words are, in dp. */
    val text get() = W - pad - if (columns) col else pad
}

/** Where everything is on a stage of this size, as in src/bed/layout.ts. Four things are Android's own: `header` is how high the
 *  menu really is with this language and text size, `scale` is that text size, `deck` is what the player needs under the word,
 *  and a hinge puts the word on one half and everything else on the other. */
fun layoutFor(W: Float, H: Float, edges: Edges = Edges(), scale: Float = 1f, header: Float = 0f, deck: Float = 0f, hinge: Hinge? = null, rtl: Boolean = false): Layout {
    val book = hinge?.takeIf { !it.across && it.from > 280 && W - it.to > 280 }
    val table = hinge?.takeIf { it.across && it.from > 240 && H - it.to > 240 }
    val phone = W <= 600
    val low = H <= 500 && W > H
    val side = !low && (book != null || W >= 840 && W > H && W / scale >= 700) // large text needs the whole width
    val pad = if (phone && !low) 20f else maxOf(if (side && W >= 1024) 56f else 40f, edges.left + 8, edges.right + 8)
    val top = max(if (phone) 72f else if (low) 68f else 88f, header) + edges.top
    val shape = if (H > W * 1.1f && book == null && table == null) Shape.tall else Shape.wide
    val rem = min(scale, 1.3f)
    val under = if (table != null) H - table.from + 24 else max(deck, (if (phone) 346 * rem else if (low) 20f else if (side) 344 * rem else 290 * rem) + edges.bottom) // kept free for the sessions and the button
    val across = if (book != null) book.from - pad - 24 else if (low) W * (if (W < 760) .37f else .42f) else if (side) min(W * .63f, W - 466) else W - 2 * pad
    val unit = max(5f, min(across / 31.5f, (H - top - under) / shape.height))
    val w = 31.5f * unit; val h = shape.height * unit
    val col = if (book != null) (if (rtl) W - book.from else book.to) + 24 else pad + w + if (low) 36 else if (W < 1024) 44 else 64
    return Layout(
        W, H, phone, low, side, pad, shape,
        listOf(if (rtl) W - pad - w else pad, top, w, h),
        hi = top + h * if (side) .15f else .06f, // beside the word is the ruler, and its first line keeps clear of the header
        lo = top + h * if (side) .95f else .86f,
        foot = top + h, week = H * if (low) .72f else .62f, roll = sqrt(W * H) * .02f, col = col, fold = table?.to ?: 0f, book = book != null,
    )
}
