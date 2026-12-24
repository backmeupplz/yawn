package com.borodutch.yawn

import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.system.ErrnoException
import android.system.OsConstants
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.edit
import androidx.core.net.toUri
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.security.MessageDigest

/** What a session's download button shows. */
sealed interface Dl {
    data object None : Dl
    data class Waiting(val wifi: Boolean) : Dl
    data class Progress(val percent: Int) : Dl
    data class Done(val bytes: Long) : Dl
    data class Failed(val noSpace: Boolean) : Dl
}

/** Sessions kept on the device. Android's own download manager does the fetching: it goes on without the app, resumes, waits for
 *  Wi-Fi and survives a reboot. What arrives is checked against its hash on the way to a folder no backup reads. */
class Downloads(private val app: App) {
    private class File_(val name: String, val sha: String, val bytes: Long)
    private class Job(val id: Long, val sha: String, val metered: Boolean)

    private val manager = app.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    private val prefs = app.store.prefs
    private val dir = File(app.noBackupFilesDir, "sessions").apply { mkdirs() }
    private val main = Handler(Looper.getMainLooper())
    private val files = mutableStateMapOf<String, File_>()
    private val jobs = HashMap<String, Job>()
    private val shown = mutableStateMapOf<String, Dl>()
    private val finishing = HashSet<Long>()

    var online by mutableStateOf(true); private set
    var metered by mutableStateOf(false); private set

    init {
        read("files") { id, o -> if (File(dir, o.getString("name")).exists()) files[id] = File_(o.getString("name"), o.getString("sha"), o.getLong("bytes")) }
        read("jobs") { id, o -> jobs[id] = Job(o.getLong("id"), o.getString("sha"), o.getBoolean("metered")); shown[id] = Dl.Waiting(false) }
        val connectivity = app.getSystemService(ConnectivityManager::class.java)
        val now = connectivity.getNetworkCapabilities(connectivity.activeNetwork)
        online = now != null
        metered = now?.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED) == false
        connectivity.registerDefaultNetworkCallback(object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
                main.post { online = true; metered = !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED); poll() }
            }
            override fun onLost(network: Network) { main.post { online = false; poll() } }
        })
        poll()
    }

    private fun read(key: String, each: (String, JSONObject) -> Unit) = try {
        JSONObject(prefs.getString(key, "{}")!!).let { all -> all.keys().forEach { each(it, all.getJSONObject(it)) } }
    } catch (_: Exception) { }
    private fun save() = prefs.edit {
        putString("files", JSONObject(files.mapValues { (_, f) -> JSONObject().put("name", f.name).put("sha", f.sha).put("bytes", f.bytes) }).toString())
        putString("jobs", JSONObject(jobs.mapValues { (_, j) -> JSONObject().put("id", j.id).put("sha", j.sha).put("metered", j.metered) }).toString())
    }

    /** A recording that was made again and is fetched in the background still counts as here. */
    fun state(id: String): Dl = files[id]?.let { Dl.Done(it.bytes) } ?: shown[id] ?: Dl.None
    fun has(id: String) = id in files
    val ids: Set<String> get() = files.keys + shown.keys
    val bytes: Long get() = files.values.sumOf { it.bytes }
    /** Whether it can be listened to right now. */
    fun ready(session: Session) = online || has(session.id)
    /** Where to play it from: the file, or the address. */
    fun play(session: Session): Uri = files[session.id]?.let { File(dir, it.name).takeIf(File::exists)?.toUri() } ?: address(session)
    private fun address(session: Session) = session.url.replace("https://useyawn.com", BuildConfig.BASE).toUri()

    /** True when it first needs a yes to using mobile data. */
    fun asks() = app.store.wifiOnly && online && metered

    fun start(session: Session, mobile: Boolean = !app.store.wifiOnly) {
        if (session.id in jobs || files[session.id]?.sha == session.sha256) return
        val replaces = session.id in files
        if (dir.usableSpace < session.bytes * 2 + 20_000_000) { // it exists twice while it is checked
            if (!replaces) shown[session.id] = Dl.Failed(true)
            return
        }
        val request = DownloadManager.Request(address(session)).setTitle(session.title).setAllowedOverMetered(mobile).setAllowedOverRoaming(false)
        // Without shared storage it lands in the download manager's own folder.
        if (app.getExternalFilesDir(null) != null) request.setDestinationInExternalFilesDir(app, null, "downloads/${session.sha256.take(16)}")
        try {
            jobs[session.id] = Job(manager.enqueue(request), session.sha256, mobile)
            if (!replaces) shown[session.id] = Dl.Waiting(false)
        } catch (_: Exception) { // the download manager is switched off
            if (!replaces) shown[session.id] = Dl.Failed(false)
        }
        save()
        poll()
    }

    fun remove(id: String) {
        jobs.remove(id)?.let { manager.remove(it.id) }
        files.remove(id)?.let { File(dir, it.name).delete() }
        shown.remove(id)
        save()
    }
    fun removeAll() = ids.toList().forEach(::remove)

    /** Recordings that were made again are fetched again, on Wi-Fi; until then the old file plays. */
    fun renew(all: List<Session>) = all.forEach { if (files[it.id]?.sha?.equals(it.sha256) == false) start(it, false) }

    private val again = Runnable { poll() }
    /** Looks at what the download manager is doing, and again twice a second while there is something to show. */
    fun poll() {
        main.removeCallbacks(again)
        if (jobs.isEmpty()) return
        val seen = HashMap<Long, Dl?>()
        manager.query(DownloadManager.Query().setFilterById(*jobs.values.map { it.id }.toLongArray()))?.use { c ->
            fun long(name: String) = c.getLong(c.getColumnIndexOrThrow(name))
            while (c.moveToNext()) {
                val reason = long(DownloadManager.COLUMN_REASON)
                seen[long(DownloadManager.COLUMN_ID)] = when (long(DownloadManager.COLUMN_STATUS).toInt()) {
                    DownloadManager.STATUS_RUNNING -> long(DownloadManager.COLUMN_TOTAL_SIZE_BYTES).let { total ->
                        Dl.Progress(if (total > 0) (long(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR) * 100 / total).toInt() else 0)
                    }
                    DownloadManager.STATUS_PAUSED, DownloadManager.STATUS_PENDING -> Dl.Waiting(reason == DownloadManager.PAUSED_QUEUED_FOR_WIFI.toLong() || metered && online)
                    DownloadManager.STATUS_FAILED -> Dl.Failed(reason == DownloadManager.ERROR_INSUFFICIENT_SPACE.toLong())
                    else -> null // it is here
                }
            }
        }
        for ((id, job) in jobs.toMap()) when (val now = if (job.id in seen) seen[job.id] else Dl.Failed(false)) {
            null -> finish(id, job)
            is Dl.Failed -> end(id, job, now)
            else -> if (id !in files) shown[id] = if (now is Dl.Waiting) Dl.Waiting(now.wifi && !job.metered) else now
        }
        if (jobs.isNotEmpty() && app.visible) main.postDelayed(again, 500)
    }

    private fun end(id: String, job: Job, failed: Dl.Failed?) {
        if (jobs[id] !== job) return // removed meanwhile
        jobs.remove(id)
        manager.remove(job.id)
        if (failed == null || id in files) shown.remove(id) else shown[id] = failed
        save()
    }

    private fun finish(id: String, job: Job) {
        if (!finishing.add(job.id)) return
        val name = "$id.${job.sha.take(8)}"
        Thread {
            var problem: Dl.Failed? = null
            val to = File(dir, name)
            try {
                val hash = MessageDigest.getInstance("SHA-256")
                ParcelFileDescriptor.AutoCloseInputStream(manager.openDownloadedFile(job.id)).use { from ->
                    to.outputStream().use { out ->
                        val buffer = ByteArray(1 shl 16)
                        while (true) { val n = from.read(buffer); if (n < 0) break; hash.update(buffer, 0, n); out.write(buffer, 0, n) }
                    }
                }
                if (hash.digest().joinToString("") { "%02x".format(it) } != job.sha) throw IOException("not the file it should be")
            } catch (e: Exception) {
                to.delete()
                problem = Dl.Failed((e.cause as? ErrnoException)?.errno == OsConstants.ENOSPC)
            }
            main.post {
                finishing.remove(job.id)
                if (jobs[id] !== job) return@post Unit.also { to.delete() }
                if (problem == null) {
                    files[id]?.takeIf { it.name != name }?.let { old -> if (app.deck.session?.id != id) File(dir, old.name).delete() } // else it is swept at the next start
                    files[id] = File_(name, job.sha, to.length())
                }
                end(id, job, problem)
                waiting.forEach { it() }
                waiting.clear()
            }
        }.start()
    }

    private val waiting = ArrayList<() -> Unit>()
    /** For the receiver: one more look, and a call when what arrived has been checked. */
    fun settle(done: () -> Unit) {
        poll()
        if (finishing.isEmpty()) done() else waiting += done
    }

    /** Files nothing points to any more. */
    fun sweep() = dir.listFiles()?.forEach { f -> if (files.values.none { it.name == f.name } && finishing.isEmpty()) f.delete() }
}

/** The download manager says it is done; this may be all that runs of the app. */
class DownloadDone : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val result = goAsync()
        (context.applicationContext as App).downloads.settle { result.finish() }
    }
}
