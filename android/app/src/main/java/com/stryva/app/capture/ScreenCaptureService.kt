package com.stryva.app.capture

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.pedro.common.ConnectChecker
import com.pedro.encoder.input.sources.audio.MicrophoneSource
import com.pedro.encoder.input.sources.audio.MixAudioSource
import com.pedro.encoder.input.sources.video.NoVideoSource
import com.pedro.encoder.input.sources.video.ScreenSource
import com.pedro.library.generic.GenericStream

/**
 * Native screen-to-RTMP(S) stream service.
 * The endpoint is supplied by the signed-in user and is never persisted or logged.
 */
class ScreenCaptureService : Service(), ConnectChecker {
    private var projection: MediaProjection? = null
    private var stream: GenericStream? = null
    private var connectedAt = 0L
    private var currentBitrate = 0L
    private lateinit var notificationManager: NotificationManager

    override fun onCreate() {
        super.onCreate()
        notificationManager = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            notificationManager.createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "ZYVORYN live stream", NotificationManager.IMPORTANCE_LOW)
            )
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val launchIntent = intent ?: run {
            stopSelf()
            return START_NOT_STICKY
        }
        if (launchIntent.action == ACTION_STOP) {
            stopStreaming()
            return START_NOT_STICKY
        }

        startForegroundCompat()
        val endpoint = launchIntent.getStringExtra(EXTRA_ENDPOINT)?.trim().orEmpty()
        val code = launchIntent.getIntExtra(EXTRA_RESULT_CODE, 0) ?: 0
        val data = if (Build.VERSION.SDK_INT >= 33) {
            launchIntent.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION") launchIntent.getParcelableExtra(EXTRA_RESULT_DATA)
        }
        if (endpoint.isBlank() || (!endpoint.startsWith("rtmps://") && !endpoint.startsWith("rtmp://")) || code == 0 || data == null) {
            publishStreamState(false)
            updateNotification("Stream not started. Check the destination URL and screen permission.")
            stopSelf()
            return START_NOT_STICKY
        }

        var pendingEncoder: GenericStream? = null
        try {
            val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
            projection = manager.getMediaProjection(code, data)
                ?: throw IllegalStateException("Android did not grant screen capture.")
            val metrics = resources.displayMetrics
            val portrait = metrics.heightPixels >= metrics.widthPixels
            val quality = launchIntent.getStringExtra(EXTRA_QUALITY).orEmpty()
            val requestedFps = launchIntent.getStringExtra(EXTRA_FPS).orEmpty()
            val baseWidth = if (quality == "1080p") 1080 else 720
            val baseHeight = if (quality == "1080p") 1920 else 1280
            val width = if (portrait) baseWidth else baseHeight
            val height = if (portrait) baseHeight else baseWidth
            val bitrate = if (quality == "1080p") 6_000_000 else 3_000_000
            val targetFps = if (requestedFps == "60 FPS") 60 else 30
            val encoder = GenericStream(applicationContext, this, NoVideoSource(), MicrophoneSource())
            pendingEncoder = encoder
            val videoReady = encoder.prepareVideo(width, height, bitrate, rotation = 0)
            val audioReady = encoder.prepareAudio(44_100, true, 128_000, echoCanceler = true, noiseSuppressor = true)
            if (!videoReady || !audioReady) {
                encoder.release()
                pendingEncoder = null
                throw IllegalStateException("This device could not prepare the selected video and microphone encoder settings.")
            }
            encoder.getGlInterface().setForceRender(true, targetFps)
            encoder.changeVideoSource(ScreenSource(applicationContext, projection!!))
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                encoder.changeAudioSource(MixAudioSource(projection!!))
            }
            stream = encoder
            pendingEncoder = null
            updateNotification("Connecting to your streaming destination…")
            encoder.startStream(endpoint)
        } catch (error: Exception) {
            try { pendingEncoder?.release() } catch (_: Exception) { }
            pendingEncoder = null
            updateNotification(error.message ?: "Could not start the stream.")
            stopStreaming()
        }
        return START_NOT_STICKY
    }

    private fun startForegroundCompat() {
        val notification = buildNotification("Preparing screen capture and audio…")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun buildNotification(message: String) =
        NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.presence_video_online)
            .setContentTitle("ZYVORYN live studio")
            .setContentText(message)
            .setOngoing(true)
            .addAction(
                android.R.drawable.ic_media_pause,
                "Stop stream",
                PendingIntent.getService(
                    this,
                    2,
                    Intent(this, ScreenCaptureService::class.java).setAction(ACTION_STOP),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
            )
            .build()

    private fun updateNotification(message: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            notificationManager.notify(NOTIFICATION_ID, buildNotification(message))
        }
    }

    private fun stopStreaming() {
        publishStreamState(false)
        connectedAt = 0L
        currentBitrate = 0L
        try { stream?.stopStream() } catch (_: Exception) { }
        try { stream?.release() } catch (_: Exception) { }
        stream = null
        try { projection?.stop() } catch (_: Exception) { }
        projection = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        try { stream?.stopStream() } catch (_: Exception) { }
        try { stream?.release() } catch (_: Exception) { }
        stream = null
        try { projection?.stop() } catch (_: Exception) { }
        projection = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun publishStreamState(connected: Boolean) {
        val update = Intent(com.stryva.app.overlay.FloatingOverlayService.ACTION_STREAM_STATE).setPackage(packageName)
            .putExtra(com.stryva.app.overlay.FloatingOverlayService.EXTRA_STREAMING, connected)
            .putExtra(com.stryva.app.overlay.FloatingOverlayService.EXTRA_STARTED_AT, connectedAt)
            .putExtra(com.stryva.app.overlay.FloatingOverlayService.EXTRA_BITRATE, currentBitrate)
        getSharedPreferences("stryva_overlay", MODE_PRIVATE).edit()
            .putBoolean("encoder_connected", connected)
            .putLong("encoder_started_at", if (connected) connectedAt else 0L)
            .putLong("encoder_bitrate_kbps", currentBitrate)
            .apply()
        sendBroadcast(update)
    }

    override fun onConnectionStarted(url: String) {
        connectedAt = 0L
        publishStreamState(false)
        updateNotification("Connecting to the streaming destination…")
    }
    override fun onConnectionSuccess() {
        connectedAt = System.currentTimeMillis()
        publishStreamState(true)
        updateNotification("Encoder connected. YouTube may still need you to start the broadcast.")
    }
    override fun onConnectionFailed(reason: String) {
        updateNotification("Connection failed. Check your network and destination settings.")
        stopStreaming()
    }
    override fun onNewBitrate(bitrate: Long) {
        currentBitrate = bitrate / 1000
        publishStreamState(connectedAt > 0L)
        updateNotification("Live encoder connected · " + currentBitrate + " kbps")
    }
    override fun onDisconnect() {
        publishStreamState(false)
        connectedAt = 0L
        updateNotification("Stream disconnected.")
    }
    override fun onAuthError() {
        updateNotification("Destination rejected the stream key. Check it and try again.")
        stopStreaming()
    }
    override fun onAuthSuccess() = updateNotification("Destination authentication accepted.")

    companion object {
        const val EXTRA_RESULT_CODE = "capture_result_code"
        const val EXTRA_RESULT_DATA = "capture_result_data"
        const val EXTRA_ENDPOINT = "stream_endpoint"
        const val EXTRA_QUALITY = "stream_quality"
        const val EXTRA_FPS = "stream_fps"
        const val ACTION_STOP = "com.stryva.app.action.STOP_STREAM"
        private const val CHANNEL_ID = "stryva_live_stream"
        private const val NOTIFICATION_ID = 41
    }
}
