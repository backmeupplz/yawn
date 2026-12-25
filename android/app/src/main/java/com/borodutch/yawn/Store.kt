package com.borodutch.yawn

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

/** Everything the app remembers, on this device only. Read and written on the main thread. */
class Store(private val context: Context) {
    val prefs = context.getSharedPreferences("yawn", Context.MODE_PRIVATE)

    var history by mutableStateOf(parseHistory(prefs.getString("history", null))); private set
    /** Latest first. */
    var favorites by mutableStateOf(readList("favorites")); private set
    var pillar by mutableStateOf(Pillar.entries.find { it.name == prefs.getString("pillar", null) } ?: Pillar.nsdr); private set
    /** Null follows the system. */
    var dark by mutableStateOf(if (prefs.contains("dark")) prefs.getBoolean("dark", false) else null); private set
    var wifiOnly by mutableStateOf(prefs.getBoolean("wifiOnly", true)); private set
    /** Finished sessions also go to Health Connect. */
    var health by mutableStateOf(prefs.getBoolean("health", false)); private set
    private val positions = HashMap<String, Double>().apply { read(prefs.getString("positions", null)) }
    /** Goes up when a position changes enough for a button to say something else. */
    var positionsVersion by mutableStateOf(0); private set

    private fun readList(key: String): List<String> = try {
        JSONArray(prefs.getString(key, "[]")).let { a -> List(a.length()) { a.getString(it) } }
    } catch (_: Exception) { emptyList() }

    private fun HashMap<String, Double>.read(text: String?) = try {
        JSONObject(text ?: "{}").let { o -> o.keys().forEach { id -> o.optDouble(id).takeIf { it > 0 }?.let { put(id, it) } } }
    } catch (_: Exception) { }

    private fun save(entries: List<Entry>) {
        history = entries.take(300)
        prefs.edit { putString("history", JSONArray(history.map { it.json() }).toString()) }
    }
    /** `rested`: how many seconds of it were really heard, for Health Connect. */
    fun log(session: Session?, title: String, seconds: Int, rested: Int = seconds) {
        val entry = Entry(UUID.randomUUID().toString(), session?.id, session?.title ?: title, session?.pillar ?: Pillar.meditation, seconds, System.currentTimeMillis(), session == null, null)
        save(listOf(entry) + history)
        if (health && rested > 0) Health.save(context, entry, rested.coerceAtMost(seconds))
    }
    fun rate(id: String, feeling: Feeling?) = save(history.map { if (it.id == id) it.with(feeling) else it })
    fun clearHistory() = save(emptyList())

    fun isFavorite(id: String) = id in favorites
    fun toggleFavorite(id: String) {
        favorites = if (id in favorites) favorites - id else listOf(id) + favorites
        prefs.edit { putString("favorites", JSONArray(favorites).toString()) }
    }

    fun choose(next: Pillar) { pillar = next; prefs.edit { putString("pillar", next.name) } }
    fun choose(isDark: Boolean) { dark = isDark; prefs.edit { putBoolean("dark", isDark) } }
    fun chooseWifiOnly(only: Boolean) { wifiOnly = only; prefs.edit { putBoolean("wifiOnly", only) } }

    fun chooseHealth(on: Boolean) { health = on; prefs.edit { putBoolean("health", on) } }

    fun position(id: String) = positions[id] ?: 0.0
    /** Where this recording picks up again, in seconds; 0 from the start. */
    fun resumeAt(session: Session): Double = position(session.id).let { if (it > 10 && it < session.duration - 15) it else 0.0 }
    fun savePosition(id: String, seconds: Double) {
        if (seconds > 0) positions[id] = seconds else positions.remove(id)
        positionsVersion++
        prefs.edit { putString("positions", JSONObject(positions as Map<*, *>).toString()) }
    }

    // What 1.x kept in its WebView moves over once, and is deleted at the first start after that worked.

    private val old = File(context.dataDir, "app_webview")

    /** Calls back at once when there is nothing to move. The timer reads its settings after this. */
    @SuppressLint("SetJavaScriptEnabled")
    fun moveFrom1x(systemDark: Boolean, done: () -> Unit) {
        if (prefs.getBoolean("moved", false)) {
            if (old.exists()) Thread { old.deleteRecursively() }.start()
            return done()
        }
        if (!old.exists()) {
            prefs.edit { putBoolean("moved", true) }
            return done()
        }
        val web = try { WebView(context) } catch (_: Exception) { return done() } // the WebView is being updated: next time
        val timeout = Handler(Looper.getMainLooper())
        var finished = false
        fun finish(read: String?) {
            if (finished) return
            finished = true
            timeout.removeCallbacksAndMessages(null)
            if (read != null) take(read, systemDark)
            web.destroy()
            done()
        }
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.webViewClient = object : WebViewClient() {
            // The page 1.x lived on, but empty: only its origin matters, and nothing goes to the network.
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = WebResourceResponse("text/html", "utf-8", "<!doctype html>".byteInputStream())
            override fun onPageFinished(view: WebView, url: String) = view.evaluateJavascript(
                "(()=>{const o={};for(const k of ['history','positions','theme','pillar','timer']){const v=localStorage.getItem('yawn.v1.'+k);if(v!==null)o[k]=v}return o})()",
            ) { finish(it) }
        }
        web.loadUrl("https://localhost/")
        timeout.postDelayed({ finish(null) }, 60_000)
    }

    /** `read` is the old localStorage as JSON of JSON texts. Anything already done in 2.0 stays. */
    fun take(read: String, systemDark: Boolean) {
        val from = try { JSONObject(read) } catch (_: Exception) { return }
        fun text(key: String) = if (from.has(key)) from.getString(key) else null
        val known = history.mapTo(HashSet()) { it.id }
        save((history + parseHistory(text("history")).filter { it.id !in known }).sortedByDescending { it.at })
        val mine = HashMap(positions)
        positions.read(text("positions"))
        positions.putAll(mine)
        positionsVersion++
        fun word(key: String) = text(key)?.trim('"')
        if (!prefs.contains("pillar")) word("pillar")?.let { name -> Pillar.entries.find { it.name == name }?.let(::choose) }
        // 1.x always wrote a theme, so only one that differs from the system was a choice.
        if (dark == null) word("theme")?.let { if ((it == "dark") != systemDark) choose(it == "dark") }
        prefs.edit(commit = true) {
            putString("positions", JSONObject(positions as Map<*, *>).toString())
            text("timer")?.let { if (!prefs.contains("timer")) putString("timer", it) }
            putBoolean("moved", true)
        }
    }
}
