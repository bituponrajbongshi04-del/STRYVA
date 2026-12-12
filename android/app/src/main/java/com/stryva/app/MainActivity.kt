package com.stryva.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.view.View
import android.view.Gravity
import android.content.res.ColorStateList
import android.graphics.Color
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.stryva.app.capture.ScreenCaptureService
import com.stryva.app.overlay.FloatingOverlayService
import com.stryva.app.updates.UpdateCheckWorker
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {
    private lateinit var webView: WebView
    private lateinit var pageProgress: ProgressBar
    private var launchOverlayAfterPermission = false
    private var pendingStreamEndpoint = ""
    private var pendingStreamQuality = "720p"
    private var pendingStreamFps = "30 FPS"
    private var pendingWebPermission: PermissionRequest? = null

    private val captureLauncher = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        if (result.resultCode == RESULT_OK && result.data != null) {
            if (Settings.canDrawOverlays(this)) startFloatingOverlay()
            val service = Intent(this, ScreenCaptureService::class.java).apply {
                putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, result.resultCode)
                putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, result.data)
                putExtra(ScreenCaptureService.EXTRA_ENDPOINT, pendingStreamEndpoint)
                putExtra(ScreenCaptureService.EXTRA_QUALITY, pendingStreamQuality)
                putExtra(ScreenCaptureService.EXTRA_FPS, pendingStreamFps)
            }
            ContextCompat.startForegroundService(this, service)
            Toast.makeText(this, "ZYVORYN is preparing your screen stream.", Toast.LENGTH_SHORT).show()
        } else {
            Toast.makeText(this, "Screen sharing was cancelled. No stream was started.", Toast.LENGTH_SHORT).show()
        }
    }

    private val audioPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) requestScreenCapture()
        else Toast.makeText(this, "Microphone permission is required for stream audio.", Toast.LENGTH_LONG).show()
    }

    private val overlayPermission = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (launchOverlayAfterPermission && Settings.canDrawOverlays(this)) startFloatingOverlay()
        launchOverlayAfterPermission = false
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        scheduleUpdateChecks()

        window.statusBarColor = Color.rgb(8, 11, 19)
        window.navigationBarColor = Color.rgb(8, 11, 19)
        webView = WebView(this).apply {
            setBackgroundColor(Color.rgb(8, 11, 19))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.loadsImagesAutomatically = true
            settings.mediaPlaybackRequiresUserGesture = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.userAgentString = settings.userAgentString + " ZYVORYNAndroid/0.4.1"
            CookieManagerCompat.enable(this)
            addJavascriptInterface(NativeBridge(), "ZyvorynNative")
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                if (url.startsWith(WEB_URL)) {
                    view.evaluateJavascript(
                        """
                        (function() {
                          if (window.__zyvorynNativeCopyHook) return;
                          window.__zyvorynNativeCopyHook = true;
                          const clipboard = navigator.clipboard;
                          if (!clipboard || !clipboard.writeText) return;
                          const originalWrite = clipboard.writeText.bind(clipboard);
                          Object.defineProperty(clipboard, 'writeText', {
                            configurable: true,
                            value: function(value) {
                              if (typeof value === 'string' && /^rtmps?:\/\//i.test(value) && window.ZyvorynNative) {
                                const container = document.activeElement && document.activeElement.closest
                                  ? document.activeElement.closest('.generated-copy') : null;
                                const target = container || document.querySelector('.generated-copy');
                                if (target && !target.querySelector('#zyvoryn-native-start') && !Array.from(target.querySelectorAll('button')).some(function(button) { return (button.textContent || '').includes('Start screen stream on this device'); })) {
                                  const start = document.createElement('button');
                                  start.id = 'zyvoryn-native-start';
                                  start.className = 'primary-btn';
                                  start.type = 'button';
                                  start.style.marginTop = '12px';
                                  start.textContent = 'Start screen stream on this device';
                                  start.addEventListener('click', function() {
                                    window.ZyvorynNative.startScreenStream(value, '720p', '30 FPS');
                                  });
                                  target.appendChild(start);
                                }
                              }
                              return originalWrite(value);
                            }
                          });
                        })();
                        """.trimIndent(),
                        null
                    )
                }
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val uri = request.url
                    val host = uri.host.orEmpty()
                    if (host == WEB_HOST || host.endsWith(".zyvoryn.com")) return false
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) { true }
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView, newProgress: Int) {
                    pageProgress.progress = newProgress
                    pageProgress.visibility = if (newProgress >= 100) View.GONE else View.VISIBLE
                }
                override fun onPermissionRequest(request: PermissionRequest) {
                    runOnUiThread {
                        val requested = request.resources
                        val missing = mutableListOf<String>()
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE in requested &&
                            ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                            missing += Manifest.permission.CAMERA
                        }
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE in requested &&
                            ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                            missing += Manifest.permission.RECORD_AUDIO
                        }
                        if (missing.isEmpty()) request.grant(requested)
                        else {
                            pendingWebPermission = request
                            requestPermissions(missing.toTypedArray(), WEB_PERMISSION_REQUEST)
                        }
                    }
                }

                override fun onPermissionRequestCanceled(request: PermissionRequest) {
                    if (pendingWebPermission == request) pendingWebPermission = null
                }
            }
        }
        pageProgress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progress = 0
            isIndeterminate = false
            progressTintList = ColorStateList.valueOf(Color.rgb(0, 231, 160))
            progressBackgroundTintList = ColorStateList.valueOf(Color.rgb(18, 24, 35))
        }
        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.rgb(8, 11, 19))
            addView(webView, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
            addView(pageProgress, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, (3 * resources.displayMetrics.density).toInt().coerceAtLeast(2)).apply { gravity = Gravity.TOP })
        }
        setContentView(root)
        if (savedInstanceState == null) webView.loadUrl(WEB_URL)
        else webView.restoreState(savedInstanceState)
    }

    @Deprecated("Deprecated in Java")
    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == WEB_PERMISSION_REQUEST) {
            val request = pendingWebPermission
            pendingWebPermission = null
            if (request != null) {
                if (grantResults.isNotEmpty() && grantResults.all { it == PackageManager.PERMISSION_GRANTED }) request.grant(request.resources)
                else request.deny()
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.removeJavascriptInterface("ZyvorynNative")
            webView.stopLoading()
            webView.destroy()
        }
        super.onDestroy()
    }

    private fun scheduleUpdateChecks() {
        val constraints = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        val request = PeriodicWorkRequestBuilder<UpdateCheckWorker>(12, TimeUnit.HOURS)
            .setConstraints(constraints)
            .build()
        WorkManager.getInstance(applicationContext).enqueueUniquePeriodicWork(
            "zyvoryn-periodic-update-check", ExistingPeriodicWorkPolicy.KEEP, request
        )
    }

    private fun beginCapture(endpoint: String, quality: String, fps: String) {
        val cleaned = endpoint.trim()
        if ((!cleaned.startsWith("rtmps://") && !cleaned.startsWith("rtmp://")) || cleaned.length > 2048) {
            runOnUiThread { Toast.makeText(this, "Invalid RTMP(S) destination.", Toast.LENGTH_LONG).show() }
            return
        }
        pendingStreamEndpoint = cleaned
        pendingStreamQuality = if (quality == "1080p") "1080p" else "720p"
        pendingStreamFps = if (fps == "60 FPS") "60 FPS" else "30 FPS"
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            requestScreenCapture()
        } else {
            audioPermission.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    private fun stopCapture() {
        startService(Intent(this, ScreenCaptureService::class.java).setAction(ScreenCaptureService.ACTION_STOP))
        Toast.makeText(this, "Stream stop requested.", Toast.LENGTH_SHORT).show()
    }

    private fun requestScreenCapture() {
        val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        captureLauncher.launch(manager.createScreenCaptureIntent())
    }

    private fun openFloatingOverlay() {
        if (Settings.canDrawOverlays(this)) startFloatingOverlay()
        else {
            launchOverlayAfterPermission = true
            val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))
            overlayPermission.launch(intent)
        }
    }

    private fun startFloatingOverlay() {
        ContextCompat.startForegroundService(this, Intent(this, FloatingOverlayService::class.java))
    }

    private inner class NativeBridge {
        @JavascriptInterface fun isAvailable(): Boolean = true
        @JavascriptInterface fun startScreenStream(endpoint: String, quality: String, fps: String) {
            runOnUiThread { beginCapture(endpoint, quality, fps) }
        }
        @JavascriptInterface fun stopScreenStream() {
            runOnUiThread { stopCapture() }
        }
        @JavascriptInterface fun openFloatingControls() {
            runOnUiThread { openFloatingOverlay() }
        }
    }

    companion object {
        private const val WEB_URL = "https://zyvoryn-web.vercel.app/"
        private const val WEB_HOST = "zyvoryn-web.vercel.app"
        private const val WEB_PERMISSION_REQUEST = 7401
    }
}

/** Keep first-party web cookies enabled for the signed-in workspace session. */
private object CookieManagerCompat {
    fun enable(view: WebView) {
        android.webkit.CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(view, false)
        }
    }
}
