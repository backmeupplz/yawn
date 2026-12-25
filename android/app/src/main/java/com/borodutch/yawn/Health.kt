package com.borodutch.yawn

import android.content.Context
import android.content.pm.PackageManager
import android.health.connect.HealthConnectException
import android.health.connect.HealthConnectManager
import android.health.connect.InsertRecordsResponse
import android.health.connect.datatypes.Metadata
import android.health.connect.datatypes.MindfulnessSessionRecord
import android.os.Build
import android.os.OutcomeReceiver
import android.os.ext.SdkExtensions
import android.util.Log
import androidx.annotation.RequiresApi
import java.time.Instant

/** Adds what you finish to Health Connect as mindfulness, for those who turn it on. It only writes.
 *  ponytail: the Health Connect inside Android 14 and newer, no library. On 9 to 13 it is an app of its own that needs
 *  androidx.health.connect:connect-client, whose support for mindfulness there is still in alpha. */
object Health {
    const val NAME = "Health Connect" // the same in every language
    const val PERMISSION = "android.permission.health.WRITE_MINDFULNESS"

    /** Mindfulness came with Android 16 and, through a system update, to 14 and 15. */
    private val knows = Build.VERSION.SDK_INT >= 36 || Build.VERSION.SDK_INT >= 34 && SdkExtensions.getExtensionVersion(Build.VERSION_CODES.UPSIDE_DOWN_CAKE) >= 15
    fun isThere(context: Context) = knows && context.getSystemService(HealthConnectManager::class.java) != null
    fun isAllowed(context: Context) = isThere(context) && context.checkSelfPermission(PERMISSION) == PackageManager.PERMISSION_GRANTED

    /** Whatever goes wrong here, the session has ended and is in Yawn's own history. */
    fun save(context: Context, entry: Entry, rested: Int) {
        if (isAllowed(context)) try { insert(context, entry, rested) } catch (e: Exception) { Log.w("yawn", "health", e) }
    }

    @RequiresApi(34) // with the update `knows` asks about
    private fun insert(context: Context, entry: Entry, rested: Int) {
        val end = Instant.ofEpochMilli(entry.at)
        val record = MindfulnessSessionRecord.Builder(
            Metadata.Builder().setClientRecordId(entry.id).setRecordingMethod(Metadata.RECORDING_METHOD_ACTIVELY_RECORDED).build(),
            end.minusSeconds(rested.toLong()), end, // as long as you rested: neither pauses nor what was skipped count
            if (entry.timer) MindfulnessSessionRecord.MINDFULNESS_SESSION_TYPE_UNGUIDED else MindfulnessSessionRecord.MINDFULNESS_SESSION_TYPE_MEDITATION,
        ).setTitle(entry.title).build()
        context.getSystemService(HealthConnectManager::class.java).insertRecords(listOf(record), context.mainExecutor, object : OutcomeReceiver<InsertRecordsResponse, HealthConnectException> {
            override fun onResult(result: InsertRecordsResponse) { }
            override fun onError(error: HealthConnectException) { Log.w("yawn", "health", error) }
        })
    }
}

/** Health Connect's link to the privacy policy. Without somewhere to show it, Android refuses the permission. */
class PrivacyActivity : android.app.Activity() {
    override fun onCreate(savedInstanceState: android.os.Bundle?) {
        super.onCreate(savedInstanceState)
        try { startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(PRIVACY))) } catch (_: android.content.ActivityNotFoundException) { }
        finish()
    }
}
const val PRIVACY = "https://useyawn.com/privacy.html"
