package com.stryva.app.updates

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL

class UpdateCheckWorker(appContext: Context, params: WorkerParameters) : CoroutineWorker(appContext, params) {
    override suspend fun doWork() = withContext(Dispatchers.IO) {
        val prefs = applicationContext.getSharedPreferences("stryva_updates", Context.MODE_PRIVATE)
        if (!prefs.getBoolean("auto_download", false)) return@withContext Result.success()

        var connection: HttpURLConnection? = null
        try {
            connection = URL(RELEASES_URL).openConnection() as HttpURLConnection
            connection.requestMethod = "GET"
            connection.connectTimeout = 12_000
            connection.readTimeout = 12_000
            connection.setRequestProperty("Accept", "application/vnd.github+json")
            if (connection.responseCode !in 200..299) return@withContext Result.retry()

            val releases = JSONArray(connection.inputStream.bufferedReader().use { it.readText() })
            var tag = ""
            var apkUrl = ""
            for (i in 0 until releases.length()) {
                val release = releases.getJSONObject(i)
                if (release.optBoolean("draft", true)) continue
                tag = release.optString("tag_name")
                val assets = release.optJSONArray("assets") ?: JSONArray()
                for (j in 0 until assets.length()) {
                    val asset = assets.getJSONObject(j)
                    if (asset.optString("name").endsWith(".apk", ignoreCase = true)) {
                        apkUrl = asset.optString("browser_download_url")
                        break
                    }
                }
                if (apkUrl.isNotBlank()) break
            }
            if (tag.isBlank() || apkUrl.isBlank()) return@withContext Result.success()

            val installedVersion = applicationContext.packageManager
                .getPackageInfo(applicationContext.packageName, 0).versionName ?: "0.0.0"
            if (!isNewer(tag, installedVersion)) return@withContext Result.success()

            val manager = applicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            val oldId = prefs.getLong("download_id", -1L)
            if (prefs.getString("download_tag", "") == tag && oldId >= 0L) {
                val cursor = manager.query(DownloadManager.Query().setFilterById(oldId))
                cursor?.use {
                    if (it.moveToFirst()) {
                        val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                        if (status == DownloadManager.STATUS_PENDING ||
                            status == DownloadManager.STATUS_RUNNING ||
                            status == DownloadManager.STATUS_PAUSED ||
                            status == DownloadManager.STATUS_SUCCESSFUL) {
                            return@withContext Result.success()
                        }
                    }
                }
            }

            val request = DownloadManager.Request(Uri.parse(apkUrl))
                .setTitle("ZYVORYN $tag update")
                .setDescription("Downloading the official ZYVORYN update in the background")
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(false)
                .setDestinationInExternalFilesDir(
                    applicationContext,
                    Environment.DIRECTORY_DOWNLOADS,
                    "ZYVORYN-$tag.apk"
                )
            val id = manager.enqueue(request)
            prefs.edit().putLong("download_id", id).putString("download_tag", tag).apply()
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        } finally {
            connection?.disconnect()
        }
    }

    private fun isNewer(remote: String, local: String): Boolean {
        fun parts(value: String) = value.removePrefix("v").split(".").map { it.takeWhile { it.isDigit() }.toIntOrNull() ?: 0 }
        val a = parts(remote)
        val b = parts(local)
        for (i in 0 until maxOf(a.size, b.size)) {
            val left = a.getOrElse(i) { 0 }
            val right = b.getOrElse(i) { 0 }
            if (left != right) return left > right
        }
        return false
    }

    companion object {
        private const val RELEASES_URL = "https://api.github.com/repos/bituponrajbongshi04-del/STRYVA/releases?per_page=10"
    }
}
