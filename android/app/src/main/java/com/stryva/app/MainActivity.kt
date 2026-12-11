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
import com.stryva.app.ui.StryvaApp
import com.stryva.app.ui.theme.StryvaTheme

class MainActivity : ComponentActivity() {
    private var launchOverlayAfterPermission = false

    private val captureLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == RESULT_OK && result.data != null) {
            val service = Intent(this, ScreenCaptureService::class.java).apply {
                putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, result.data)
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
        setContent { StryvaTheme { StryvaApp(onStartCapture = ::beginCapture, onOpenOverlay = ::openFloatingOverlay) } }
    }

    private fun beginCapture() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            requestScreenCapture()
        } else {
            audioPermission.launch(Manifest.permission.RECORD_AUDIO)
        }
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
        startService(Intent(this, FloatingOverlayService::class.java))
    }
}
