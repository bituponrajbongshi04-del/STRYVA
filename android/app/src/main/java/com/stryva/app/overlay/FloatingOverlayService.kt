package com.stryva.app.overlay

import android.app.Service
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import androidx.core.app.NotificationCompat
import com.stryva.app.R
import com.stryva.app.capture.ScreenCaptureService

/**
 * Floating creator overlay. Stream state is received from the native encoder service.
 * The elapsed counter represents encoder connection time, not YouTube's official
 * broadcast timer. Chat remains draft-only until YouTube Live Chat OAuth is integrated.
 */
class FloatingOverlayService : Service() {
    private lateinit var windowManager: WindowManager
    private var bubble: View? = null
    private var panel: View? = null
    private var bubbleParams: WindowManager.LayoutParams? = null
    private var panelParams: WindowManager.LayoutParams? = null
    private var panelOpacity = 0.88f
    private var currentTab = "STREAM"
    private var textPreview: TextView? = null
    private var statusLabel: TextView? = null
    private var bubbleTimerLabel: TextView? = null
    private var timerLabel: TextView? = null
    private var streamStatusLabel: TextView? = null
    private var bitrateLabel: TextView? = null
    private var isStreaming = false
    private var streamStartedAt = 0L
    private var bitrateKbps = 0L
    private val handler = Handler(Looper.getMainLooper())
    private val timerTick = object : Runnable {
        override fun run() {
            updateStreamLabels()
            if (isStreaming) handler.postDelayed(this, 1000)
        }
    }
    private val streamReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action != ACTION_STREAM_STATE) return
            isStreaming = intent.getBooleanExtra(EXTRA_STREAMING, false)
            streamStartedAt = intent.getLongExtra(EXTRA_STARTED_AT, 0L)
            bitrateKbps = intent.getLongExtra(EXTRA_BITRATE, 0L)
            updateBubbleAppearance()
            updateStreamLabels()
            if (panel != null) buildContent(panel as LinearLayout)
            handler.removeCallbacks(timerTick)
            if (isStreaming) handler.post(timerTick)
        }
    }

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "STRYVA floating studio", NotificationManager.IMPORTANCE_LOW)
            )
        }
        val filter = IntentFilter(ACTION_STREAM_STATE)
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(streamReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("DEPRECATION")
            registerReceiver(streamReceiver, filter)
        }
        val saved = getSharedPreferences("stryva_overlay", Context.MODE_PRIVATE)
        isStreaming = saved.getBoolean("encoder_connected", false)
        streamStartedAt = saved.getLong("encoder_started_at", 0L)
        bitrateKbps = saved.getLong("encoder_bitrate_kbps", 0L)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.stryva_mark)
            .setContentTitle("STRYVA floating studio")
            .setContentText("Tap the STRYVA controls to reopen your studio.")
            .setOngoing(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Close", PendingIntent.getService(
                this, 3, Intent(this, FloatingOverlayService::class.java).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            ))
            .build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else startForeground(NOTIFICATION_ID, notification)
        showBubble()
        updateBubbleAppearance()
        handler.removeCallbacks(timerTick)
        if (isStreaming) handler.post(timerTick)
        return START_STICKY
    }

    private fun overlayType(): Int = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE

    private fun params(width: Int, height: Int, flags: Int) =
        WindowManager.LayoutParams(width, height, overlayType(), flags, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 24
            y = 180
        }

    private fun rounded(color: Int, radius: Float) =
        GradientDrawable().apply { setColor(color); cornerRadius = radius }

    private fun showBubble() {
        if (bubble != null) return
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(2), dp(2), dp(2), dp(2))
        }
        val iconFrame = FrameLayout(this)
        val logo = ImageView(this).apply {
            setImageResource(R.drawable.stryva_mark)
            scaleType = ImageView.ScaleType.FIT_CENTER
            background = rounded(Color.rgb(22, 29, 38), dp(30).toFloat())
            setPadding(dp(5), dp(5), dp(5), dp(5))
            elevation = dp(12).toFloat()
            setOnClickListener { togglePanel() }
        }
        iconFrame.addView(logo, FrameLayout.LayoutParams(dp(54), dp(54), Gravity.CENTER))
        val close = TextView(this).apply {
            text = "×"
            textSize = 15f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.rgb(190, 54, 66))
                setStroke(dp(1), Color.WHITE)
            }
            elevation = dp(16).toFloat()
            setOnClickListener { stopSelf() }
        }
        iconFrame.addView(close, FrameLayout.LayoutParams(dp(23), dp(23), Gravity.TOP or Gravity.END))
        root.addView(iconFrame, LinearLayout.LayoutParams(dp(62), dp(58)))
        statusLabel = TextView(this).apply {
            textSize = 9f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setShadowLayer(3f, 0f, 1f, Color.BLACK)
        }
        root.addView(statusLabel, LinearLayout.LayoutParams(dp(74), dp(16)))
        bubbleTimerLabel = TextView(this).apply {
            textSize = 9f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setShadowLayer(3f, 0f, 1f, Color.BLACK)
        }
        root.addView(bubbleTimerLabel, LinearLayout.LayoutParams(dp(74), dp(14)))
        val lp = params(dp(78), dp(92), WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        bubbleParams = lp
        root.setOnTouchListener(object : View.OnTouchListener {
            var downX = 0; var downY = 0; var startX = 0; var startY = 0; var moved = false
            override fun onTouch(v: View, event: MotionEvent): Boolean {
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        downX = event.rawX.toInt(); downY = event.rawY.toInt()
                        startX = lp.x; startY = lp.y; moved = false
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val dx = event.rawX.toInt() - downX
                        val dy = event.rawY.toInt() - downY
                        if (kotlin.math.abs(dx) + kotlin.math.abs(dy) > dp(5)) moved = true
                        lp.x = startX + dx; lp.y = startY + dy
                        windowManager.updateViewLayout(v, lp)
                        return true
                    }
                    MotionEvent.ACTION_UP -> {
                        if (!moved) togglePanel()
                        return true
                    }
                }
                return false
            }
        })
        windowManager.addView(root, lp)
        bubble = root
        updateBubbleAppearance()
    }

    private fun updateBubbleAppearance() {
        bubble?.alpha = if (isStreaming) 0.42f else 1f
        statusLabel?.text = if (isStreaming) "● ENCODER ON" else "STRYVA"
        statusLabel?.setTextColor(if (isStreaming) Color.rgb(183, 243, 107) else Color.WHITE)
        bubbleTimerLabel?.text = if (isStreaming) formatElapsed() else "Tap to open"
    }

    private fun formatElapsed(): String {
        val elapsed = if (streamStartedAt > 0) ((System.currentTimeMillis() - streamStartedAt).coerceAtLeast(0) / 1000) else 0
        return "%02d:%02d:%02d".format(elapsed / 3600, (elapsed % 3600) / 60, elapsed % 60)
    }

    private fun updateStreamLabels() {
        streamStatusLabel?.text = if (isStreaming) "ENCODER CONNECTED" else "NOT STREAMING"
        timerLabel?.text = if (isStreaming) formatElapsed() else "Tap to open"
        bitrateLabel?.text = if (isStreaming && bitrateKbps > 0) "$bitrateKbps kbps" else "Bitrate unavailable"
        statusLabel?.text = if (isStreaming) "● ENCODER ON" else "STRYVA"
        bubbleTimerLabel?.text = if (isStreaming) formatElapsed() else "Tap to open"
    }

    private fun togglePanel() {
        if (panel != null) { removePanel(); return }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = rounded(Color.argb((panelOpacity * 255).toInt(), 18, 23, 32), dp(20).toFloat())
            elevation = dp(18).toFloat()
        }
        val header = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val title = TextView(this).apply {
            text = "STRYVA  •  LIVE STUDIO"
            textSize = 12f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.rgb(183, 243, 107))
        }
        val close = Button(this).apply {
            text = "×"; textSize = 18f; setTextColor(Color.WHITE)
            background = rounded(Color.TRANSPARENT, dp(10).toFloat())
            setOnClickListener { removePanel() }
        }
        header.addView(title, LinearLayout.LayoutParams(0, dp(42), 1f))
        header.addView(close, LinearLayout.LayoutParams(dp(42), dp(42)))
        root.addView(header)
        val tabs = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf("STREAM", "CHAT", "TEXT", "SETTINGS").forEach { tab ->
            tabs.addView(tabButton(tab) { currentTab = tab; buildContent(root) },
                LinearLayout.LayoutParams(0, dp(40), 1f))
        }
        root.addView(tabs)
        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; tag = "content" }
        root.addView(content)
        val opacityLabel = TextView(this).apply {
            text = "Panel transparency"; textSize = 11f; setTextColor(Color.LTGRAY); setPadding(0, dp(8), 0, 0)
        }
        root.addView(opacityLabel)
        val opacity = SeekBar(this).apply {
            max = 100; progress = (panelOpacity * 100).toInt()
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, value: Int, fromUser: Boolean) {
                    panelOpacity = value.coerceIn(25, 100) / 100f
                    root.background = rounded(Color.argb((panelOpacity * 255).toInt(), 18, 23, 32), dp(20).toFloat())
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        root.addView(opacity)
        panel = root
        val panelWidth = (resources.displayMetrics.widthPixels - dp(32)).coerceAtLeast(dp(240))
        panelParams = params(panelWidth.coerceAtMost(dp(360)), WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        panelParams?.x = 16; panelParams?.y = 250
        windowManager.addView(root, panelParams)
        buildContent(root)
    }

    private fun buildContent(root: LinearLayout) {
        val content = root.findViewWithTag<LinearLayout>("content") ?: return
        content.removeAllViews()
        when (currentTab) {
            "STREAM" -> {
                streamStatusLabel = TextView(this).apply {
                    textSize = 13f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.rgb(183, 243, 107))
                    setPadding(0, dp(14), 0, dp(6))
                }
                content.addView(streamStatusLabel)
                val timer = TextView(this).apply {
                    textSize = 30f; typeface = Typeface.MONOSPACE; setTextColor(Color.WHITE)
                    setPadding(0, dp(4), 0, dp(4))
                }
                content.addView(timer)
                timerLabel = timer
                bitrateLabel = TextView(this).apply { textSize = 12f; setTextColor(Color.LTGRAY) }
                content.addView(bitrateLabel)
                content.addView(TextView(this).apply {
                    text = "Timer measures the native encoder connection. YouTube's official live state is not yet synced in this Android build."
                    textSize = 10f; setTextColor(Color.LTGRAY); setPadding(0, dp(8), 0, dp(8))
                })
                if (isStreaming) {
                    content.addView(actionButton("Stop stream", false) {
                        startService(Intent(this@FloatingOverlayService, ScreenCaptureService::class.java)
                            .setAction(ScreenCaptureService.ACTION_STOP))
                    })
                }
                updateStreamLabels()
            }
            "CHAT" -> {
                content.addView(TextView(this).apply {
                    text = "COMMENT COMPOSER\nDrafts are saved on this device. Live YouTube chat reading/sending is not connected yet."
                    textSize = 11f; setTextColor(Color.LTGRAY); setPadding(0, dp(10), 0, dp(8))
                })
                val input = EditText(this).apply {
                    hint = "Write a comment…"; textSize = 14f; setTextColor(Color.WHITE); setHintTextColor(Color.GRAY)
                    minLines = 2; maxLines = 3
                    setText(getSharedPreferences("stryva_overlay", Context.MODE_PRIVATE).getString("comment_draft", "") ?: "")
                    background = rounded(Color.argb(90, 255, 255, 255), dp(12).toFloat())
                    setPadding(dp(10), dp(8), dp(10), dp(8))
                }
                content.addView(input)
                content.addView(actionButton("Save comment draft") {
                    val value = input.text.toString().trim()
                    if (value.isNotEmpty()) {
                        getSharedPreferences("stryva_overlay", Context.MODE_PRIVATE).edit().putString("comment_draft", value).apply()
                    }
                })
            }
            "TEXT" -> {
                content.addView(TextView(this).apply {
                    text = "ON-SCREEN TEXT\nAdd a movable label over your game or other app."
                    textSize = 11f; setTextColor(Color.LTGRAY); setPadding(0, dp(10), 0, dp(8))
                })
                val input = EditText(this).apply {
                    hint = "Type text to show…"; textSize = 14f; setTextColor(Color.WHITE); setHintTextColor(Color.GRAY)
                    background = rounded(Color.argb(90, 255, 255, 255), dp(12).toFloat())
                    setPadding(dp(10), dp(8), dp(10), dp(8))
                }
                content.addView(input)
                content.addView(actionButton("Show text") { showTextOverlay(input.text.toString()) })
                content.addView(actionButton("Hide text", false) { removeTextOverlay() })
            }
            else -> {
                content.addView(TextView(this).apply {
                    text = "OVERLAY SETTINGS"; textSize = 12f; typeface = Typeface.DEFAULT_BOLD
                    setTextColor(Color.rgb(183, 243, 107)); setPadding(0, dp(12), 0, dp(8))
                })
                content.addView(TextView(this).apply {
                    text = "Bubble becomes translucent while the encoder is connected. Drag it anywhere. Use × on the bubble to close floating controls."
                    textSize = 11f; setTextColor(Color.LTGRAY)
                })
                content.addView(actionButton("Hide text overlay", false) { removeTextOverlay() })
            }
        }
    }

    private fun actionButton(label: String, primary: Boolean = true, action: () -> Unit) = Button(this).apply {
        text = label
        setTextColor(if (primary) Color.rgb(17, 25, 12) else Color.WHITE)
        background = rounded(if (primary) Color.rgb(183, 243, 107) else Color.DKGRAY, dp(12).toFloat())
        setOnClickListener { action() }
    }

    private fun tabButton(label: String, action: () -> Unit) = Button(this).apply {
        text = label; textSize = 9f; setTextColor(Color.WHITE)
        background = rounded(if (currentTab == label) Color.rgb(66, 88, 46) else Color.rgb(43, 54, 67), dp(9).toFloat())
        setOnClickListener { action() }
    }

    private fun showTextOverlay(value: String) {
        val clean = value.trim()
        if (clean.isEmpty()) return
        removeTextOverlay()
        val view = TextView(this).apply {
            text = clean; textSize = 20f; typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE); setShadowLayer(5f, 1f, 2f, Color.BLACK)
            setPadding(dp(12), dp(8), dp(12), dp(8))
            background = rounded(Color.argb(110, 0, 0, 0), dp(12).toFloat())
        }
        val lp = params(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        lp.x = dp(24); lp.y = dp(110)
        view.setOnTouchListener(object : View.OnTouchListener {
            var downX = 0; var downY = 0; var startX = 0; var startY = 0
            override fun onTouch(v: View, event: MotionEvent): Boolean {
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> { downX = event.rawX.toInt(); downY = event.rawY.toInt(); startX = lp.x; startY = lp.y; return true }
                    MotionEvent.ACTION_MOVE -> {
                        lp.x = startX + event.rawX.toInt() - downX; lp.y = startY + event.rawY.toInt() - downY
                        windowManager.updateViewLayout(v, lp); return true
                    }
                    MotionEvent.ACTION_UP -> return true
                }
                return false
            }
        })
        windowManager.addView(view, lp)
        textPreview = view
    }

    private fun removeTextOverlay() {
        textPreview?.let { runCatching { windowManager.removeView(it) } }
        textPreview = null
    }

    private fun removePanel() {
        panel?.let { runCatching { windowManager.removeView(it) } }
        panel = null; panelParams = null
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        try { unregisterReceiver(streamReceiver) } catch (_: Exception) { }
        removePanel(); removeTextOverlay()
        bubble?.let { runCatching { windowManager.removeView(it) } }
        bubble = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        private const val CHANNEL_ID = "stryva_floating_studio"
        private const val NOTIFICATION_ID = 42
        const val ACTION_STOP = "com.stryva.app.action.STOP_FLOATING_STUDIO"
        const val ACTION_STREAM_STATE = "com.stryva.app.action.STREAM_STATE"
        const val EXTRA_STREAMING = "is_streaming"
        const val EXTRA_STARTED_AT = "stream_started_at"
        const val EXTRA_BITRATE = "stream_bitrate"
    }
}
