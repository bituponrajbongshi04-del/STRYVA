package com.stryva.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.stryva.app.capture.ScreenCaptureService
import com.stryva.app.overlay.FloatingOverlayService
import com.stryva.app.ui.ZyvorynApp
import com.stryva.app.updates.UpdateCheckWorker
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit
import com.stryva.app.ui.theme.StryvaTheme

class MainActivity : ComponentActivity() {
    private var launchOverlayAfterPermission = false
    private var pendingStreamEndpoint = ""

    private val captureLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == RESULT_OK && result.data != null) {
            if (Settings.canDrawOverlays(this)) startFloatingOverlay()
            val service = Intent(this, ScreenCaptureService::class.java).apply {
                putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, result.data)
                putExtra(ScreenCaptureService.EXTRA_ENDPOINT, pendingStreamEndpoint)
            }
            ContextCompat.startForegroundService(this, service)
        }
    }

    private val audioPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) requestScreenCapture()
    }

    private val overlayPermission = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (launchOverlayAfterPermission && Settings.canDrawOverlays(this)) startFloatingOverlay()
        launchOverlayAfterPermission = false
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        scheduleUpdateChecks()
        setContent { StryvaTheme { ZyvorynApp(onStartCapture = ::beginCapture, onStopCapture = ::stopCapture, onOpenOverlay = ::openFloatingOverlay) } }
    }

    private fun scheduleUpdateChecks() {
        val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        val request = PeriodicWorkRequestBuilder<UpdateCheckWorker>(12, TimeUnit.HOURS)
            .setConstraints(constraints)
            .build()
        WorkManager.getInstance(applicationContext).enqueueUniquePeriodicWork(
            "stryva-periodic-update-check", ExistingPeriodicWorkPolicy.KEEP, request
        )
    }

    private fun beginCapture(endpoint: String) {
        val cleaned = endpoint.trim()
        if (!cleaned.startsWith("rtmps://") && !cleaned.startsWith("rtmp://")) return
        pendingStreamEndpoint = cleaned
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            requestScreenCapture()
        } else {
            audioPermission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun stopCapture() {
        startService(Intent(this, ScreenCaptureService::class.java).setAction(ScreenCaptureService.ACTION_STOP))
    }

    private fun requestScreenCapture() {
        val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        captureLauncher.launch(manager.createScreenCaptureIntent())
    }

    private fun openFloatingOverlay() {
        if (Settings.canDrawOverlays(this)) {
            startFloatingOverlay()
        } else {
            launchOverlayAfterPermission = true
            val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))
            overlayPermission.launch(intent)
        }
    }

    private fun startFloatingOverlay() {
        ContextCompat.startForegroundService(this, Intent(this, FloatingOverlayService::class.java))
    }
}
