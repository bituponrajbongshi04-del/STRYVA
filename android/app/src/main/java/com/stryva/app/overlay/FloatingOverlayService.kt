package com.stryva.app.overlay

import android.animation.ObjectAnimator
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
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
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import androidx.core.app.NotificationCompat
import com.stryva.app.R
import com.stryva.app.capture.ScreenCaptureService
import java.util.ArrayDeque

/**
 * ZYVORYN game overlay:
 * - The live-comment strip is deliberately NOT_TOUCHABLE so every game tap passes through it.
 * - The small control bubble is separately touchable and draggable.
 * - Only real chat messages delivered by an authenticated chat bridge are rendered.
 *   This service never fabricates demo comments.
 */
class FloatingOverlayService : Service() {
    private lateinit var wm: WindowManager
    private var bubble: View? = null
    private var panel: View? = null
    private var chatStrip: LinearLayout? = null
    private var chatStripParams: WindowManager.LayoutParams? = null
    private var bubbleParams: WindowManager.LayoutParams? = null
    private var panelParams: WindowManager.LayoutParams? = null
    private var statusText: TextView? = null
    private var timerText: TextView? = null
    private var bitrateText: TextView? = null
    private var panelOpacity = 0.78f
    private var chatOpacity = 0.72f
    private var chatTopDp = 44
    private var chatFontSp = 12f
    private var streaming = false
    private var encoderStartedAt = 0L
    private var bitrate = 0L
    private var chatConnected = false
    private var chatVisible = true
    private val comments = ArrayDeque<Pair<String, String>>()
    private val handler = Handler(Looper.getMainLooper())
    private val ticker = object : Runnable {
        override fun run() {
            updateStatus()
            if (streaming) handler.postDelayed(this, 1000L)
        }
    }

    private val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            when (intent?.action) {
                ACTION_STREAM_STATE -> {
                    streaming = intent.getBooleanExtra(EXTRA_STREAMING, false)
                    encoderStartedAt = intent.getLongExtra(EXTRA_STARTED_AT, 0L)
                    bitrate = intent.getLongExtra(EXTRA_BITRATE, 0L)
                    if (streaming) {
                        showChatStrip()
                        animateIn(chatStrip)
                    } else {
                        removeChatStrip()
                    }
                    updateStatus()
                    handler.removeCallbacks(ticker)
                    if (streaming) handler.post(ticker)
                    panel?.let { rebuildPanel() }
                }
                ACTION_CHAT_MESSAGE -> {
                    val author = intent.getStringExtra(EXTRA_AUTHOR).orEmpty().take(48)
                    val message = intent.getStringExtra(EXTRA_MESSAGE).orEmpty().take(240)
                    if (author.isNotBlank() && message.isNotBlank()) {
                        comments.addLast(author to message)
                        while (comments.size > 3) comments.removeFirst()
                        chatConnected = true
                        renderComments()
                    }
                }
                ACTION_CHAT_CONNECTION -> {
                    chatConnected = intent.getBooleanExtra(EXTRA_CHAT_CONNECTED, false)
                    updateChatHeader()
                }
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        wm = getSystemService(WINDOW_SERVICE) as WindowManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "ZYVORYN game overlay", NotificationManager.IMPORTANCE_LOW)
            )
        }
        val filter = IntentFilter().apply {
            addAction(ACTION_STREAM_STATE)
            addAction(ACTION_CHAT_MESSAGE)
            addAction(ACTION_CHAT_CONNECTION)
        }
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(receiver, filter, RECEIVER_NOT_EXPORTED)
        else {
            @Suppress("DEPRECATION")
            registerReceiver(receiver, filter)
        }
        val prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        streaming = prefs.getBoolean("encoder_connected", false)
        encoderStartedAt = prefs.getLong("encoder_started_at", 0L)
        bitrate = prefs.getLong("encoder_bitrate_kbps", 0L)
        panelOpacity = prefs.getInt("panel_alpha", 78) / 100f
        chatOpacity = prefs.getInt("chat_alpha", 72) / 100f
        chatTopDp = prefs.getInt("chat_top_dp", 44).coerceIn(24, 180)
        chatFontSp = prefs.getInt("chat_font_sp", 12).toFloat().coerceIn(10f, 18f)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.stryva_mark)
            .setContentTitle("ZYVORYN game overlay")
            .setContentText("Floating controls are ready. Game touches pass through the comment strip.")
            .setOngoing(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Close overlay",
                PendingIntent.getService(this, 7, Intent(this, FloatingOverlayService::class.java).setAction(ACTION_STOP),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            .build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        else startForeground(NOTIFICATION_ID, notification)

        showBubble()
        if (streaming) {
            showChatStrip()
            handler.removeCallbacks(ticker)
            handler.post(ticker)
        }
        updateStatus()
        return START_STICKY
    }

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private fun bg(color: Int, radius: Float) = GradientDrawable().apply { setColor(color); cornerRadius = radius }
    private fun overlayType() = if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
    private fun lp(w: Int, h: Int, flags: Int) = WindowManager.LayoutParams(w, h, overlayType(), flags, PixelFormat.TRANSLUCENT).apply {
        gravity = Gravity.TOP or Gravity.START
        x = dp(18)
        y = dp(150)
    }

    private fun showBubble() {
        if (bubble != null) return
        val frame = FrameLayout(this)
        val logo = ImageView(this).apply {
            setImageResource(R.drawable.stryva_mark)
            scaleType = ImageView.ScaleType.FIT_CENTER
            background = bg(Color.rgb(18, 23, 31), dp(22).toFloat())
            setPadding(dp(7), dp(7), dp(7), dp(7))
            elevation = dp(8).toFloat()
            contentDescription = "Open ZYVORYN controls"
            setOnClickListener { togglePanel() }
        }
        frame.addView(logo, FrameLayout.LayoutParams(dp(52), dp(52), Gravity.CENTER))
        val close = TextView(this).apply {
            text = "×"
            textSize = 17f
            gravity = Gravity.CENTER
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.rgb(208, 65, 77))
                setStroke(dp(1), Color.WHITE)
            }
            elevation = dp(12).toFloat()
            contentDescription = "Close ZYVORYN overlay"
            setOnClickListener { stopSelf() }
        }
        frame.addView(close, FrameLayout.LayoutParams(dp(24), dp(24), Gravity.TOP or Gravity.END))
        val params = lp(dp(58), dp(58), WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        bubbleParams = params

        // Drag is attached only to the logo; the close button remains independently clickable.
        logo.setOnTouchListener(object : View.OnTouchListener {
            var sx = 0; var sy = 0; var dx = 0f; var dy = 0f; var moved = false
            override fun onTouch(v: View, e: MotionEvent): Boolean {
                when (e.action) {
                    MotionEvent.ACTION_DOWN -> { sx = params.x; sy = params.y; dx = e.rawX; dy = e.rawY; moved = false; return true }
                    MotionEvent.ACTION_MOVE -> {
                        val x = e.rawX - dx; val y = e.rawY - dy
                        if (kotlin.math.abs(x) + kotlin.math.abs(y) > dp(6)) moved = true
                        params.x = sx + x.toInt(); params.y = sy + y.toInt()
                        runCatching { wm.updateViewLayout(frame, params) }
                        return true
                    }
                    MotionEvent.ACTION_UP -> { if (!moved) togglePanel(); return true }
                }
                return false
            }
        })
        wm.addView(frame, params)
        bubble = frame
        updateStatus()
    }

    private fun showChatStrip() {
        if (!chatVisible || chatStrip != null) return
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(9), dp(14), dp(10))
            background = bg(Color.argb((chatOpacity * 255).toInt(), 9, 13, 19), dp(18).toFloat())
            elevation = dp(12).toFloat()
        }
        val header = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val liveDot = TextView(this).apply {
            text = "●"; textSize = 10f; setTextColor(Color.rgb(255, 76, 91))
        }
        val label = TextView(this).apply {
            text = "  LIVE CHAT"; textSize = 10f; letterSpacing = 0.12f
            typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.WHITE)
        }
        val state = TextView(this).apply {
            text = if (chatConnected) "CONNECTED" else "WAITING FOR YOUTUBE CHAT"
            textSize = 8f; typeface = Typeface.DEFAULT_BOLD
            setTextColor(if (chatConnected) Color.rgb(183, 243, 107) else Color.LTGRAY)
            tag = "chat-state"
        }
        header.addView(liveDot)
        header.addView(label)
        header.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f))
        header.addView(state)
        root.addView(header)
        val rows = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; tag = "comment-rows" }
        root.addView(rows)
        chatStripParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT,
            overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            x = dp(8)
            y = dp(chatTopDp)
        }
        wm.addView(root, chatStripParams)
        chatStrip = root
        renderComments()
        updateChatHeader()
    }

    private fun renderComments() {
        val root = chatStrip ?: return
        val rows = root.findViewWithTag<LinearLayout>("comment-rows") ?: return
        rows.removeAllViews()
        if (comments.isEmpty()) {
            rows.addView(TextView(this).apply {
                text = if (chatConnected) "Waiting for the next live message…" else "Connect YouTube Live Chat to show real viewer comments here."
                textSize = chatFontSp; setTextColor(Color.LTGRAY); setPadding(0, dp(7), 0, dp(2))
            })
            return
        }
        comments.forEach { (author, message) ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.TOP
                setPadding(0, dp(5), 0, dp(3))
            }
            val name = TextView(this).apply {
                text = author
                textSize = 12f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.rgb(183, 243, 107))
                maxWidth = dp(108)
            }
            val body = TextView(this).apply {
                text = "  $message"
                textSize = 12f
                setTextColor(Color.WHITE)
                maxLines = 2
            }
            row.addView(name)
            row.addView(body, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            rows.addView(row)
            row.alpha = 0f
            row.translationY = dp(8).toFloat()
            row.animate().alpha(1f).translationY(0f).setDuration(220).setInterpolator(DecelerateInterpolator()).start()
        }
    }

    private fun updateChatHeader() {
        val state = chatStrip?.findViewWithTag<TextView>("chat-state") ?: return
        state.text = if (chatConnected) "CONNECTED" else "WAITING FOR YOUTUBE CHAT"
        state.setTextColor(if (chatConnected) Color.rgb(183, 243, 107) else Color.LTGRAY)
    }

    private fun animateIn(view: View?) {
        view ?: return
        view.alpha = 0f
        view.translationY = -dp(10).toFloat()
        view.animate().alpha(1f).translationY(0f).setDuration(260).setInterpolator(DecelerateInterpolator()).start()
    }

    private fun removeChatStrip() {
        chatStrip?.let { runCatching { wm.removeView(it) } }
        chatStrip = null
        chatStripParams = null
    }

    private fun updateStatus() {
        bubble?.alpha = if (streaming) 0.46f else 1f
        statusText?.text = if (streaming) "● ENCODER LIVE" else "ZYVORYN"
        statusText?.setTextColor(if (streaming) Color.rgb(183, 243, 107) else Color.WHITE)
        timerText?.text = if (streaming) elapsed() else "STANDBY"
        bitrateText?.text = if (streaming && bitrate > 0) "$bitrate kbps" else "Bitrate unavailable"
    }

    private fun elapsed(): String {
        val seconds = if (encoderStartedAt > 0L) ((System.currentTimeMillis() - encoderStartedAt).coerceAtLeast(0) / 1000) else 0
        return "%02d:%02d:%02d".format(seconds / 3600, (seconds % 3600) / 60, seconds % 60)
    }

    private fun togglePanel() {
        if (panel != null) { removePanel(); return }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(14), dp(16), dp(14))
            background = bg(Color.argb((panelOpacity * 255).toInt(), 15, 20, 28), dp(22).toFloat())
            elevation = dp(18).toFloat()
        }
        val header = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val title = TextView(this).apply {
            text = "ZYVORYN  /  GAME OVERLAY"
            textSize = 12f; typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.rgb(183, 243, 107))
        }
        val close = TextView(this).apply {
            text = "×"; textSize = 24f; gravity = Gravity.CENTER; setTextColor(Color.WHITE)
            setOnClickListener { removePanel() }
        }
        header.addView(title, LinearLayout.LayoutParams(0, dp(42), 1f))
        header.addView(close, LinearLayout.LayoutParams(dp(42), dp(42)))
        root.addView(header)
        val streamLine = TextView(this).apply {
            text = if (streaming) "● STREAM CONNECTED" else "○ NOT STREAMING"
            textSize = 11f; typeface = Typeface.DEFAULT_BOLD
            setTextColor(if (streaming) Color.rgb(183, 243, 107) else Color.LTGRAY)
            setPadding(0, dp(8), 0, dp(2))
        }
        root.addView(streamLine)
        statusText = streamLine
        timerText = TextView(this).apply {
            textSize = 27f; typeface = Typeface.MONOSPACE; setTextColor(Color.WHITE)
            setPadding(0, dp(2), 0, dp(2))
        }
        root.addView(timerText)
        bitrateText = TextView(this).apply { textSize = 11f; setTextColor(Color.LTGRAY) }
        root.addView(bitrateText)
        root.addView(sectionLabel("GAME COMMENT BAR"))
        root.addView(TextView(this).apply {
            text = "Pinned at the top of your screen. It is touch-through, so game controls underneath remain playable."
            textSize = 10f; setTextColor(Color.LTGRAY); setPadding(0, dp(3), 0, dp(6))
        })
        root.addView(action("Hide comment bar", false) {
            chatVisible = false
            removeChatStrip()
        })
        root.addView(action("Show comment bar", true) {
            chatVisible = true
            if (streaming) showChatStrip()
        })
        root.addView(sectionLabel("COMMENT BAR OPACITY"))
        root.addView(opacitySlider(chatOpacity) { value ->
            chatOpacity = value
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putInt("chat_alpha", (value * 100).toInt()).apply()
            chatStrip?.background = bg(Color.argb((value * 255).toInt(), 9, 13, 19), dp(18).toFloat())
        })
        root.addView(sectionLabel("TOP POSITION"))
        root.addView(rangeSlider(chatTopDp.toFloat(), 24f, 180f) { value ->
            chatTopDp = value.toInt()
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putInt("chat_top_dp", chatTopDp).apply()
            chatStripParams?.y = dp(chatTopDp)
            chatStrip?.let { runCatching { wm.updateViewLayout(it, chatStripParams) } }
        })
        root.addView(sectionLabel("COMMENT TEXT SIZE"))
        root.addView(rangeSlider(chatFontSp, 10f, 18f) { value ->
            chatFontSp = value
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putInt("chat_font_sp", value.toInt()).apply()
            renderComments()
        })
        root.addView(sectionLabel("CONTROL PANEL OPACITY"))
        root.addView(opacitySlider(panelOpacity) { value ->
            panelOpacity = value
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putInt("panel_alpha", (value * 100).toInt()).apply()
            root.background = bg(Color.argb((value * 255).toInt(), 15, 20, 28), dp(22).toFloat())
        })
        root.addView(action("Stop stream", false) {
            startService(Intent(this@FloatingOverlayService, ScreenCaptureService::class.java).setAction(ScreenCaptureService.ACTION_STOP))
        })
        root.addView(action("Close floating controls", false) { stopSelf() })
        panel = root
        val width = (resources.displayMetrics.widthPixels - dp(28)).coerceAtMost(dp(390))
        panelParams = lp(width, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        panelParams?.x = dp(14); panelParams?.y = dp(170)
        wm.addView(root, panelParams)
        root.alpha = 0f
        root.scaleX = 0.96f
        root.scaleY = 0.96f
        root.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(180).setInterpolator(DecelerateInterpolator()).start()
        updateStatus()
    }

    private fun rebuildPanel() {
        val old = panel ?: return
        val posX = panelParams?.x ?: dp(14)
        val posY = panelParams?.y ?: dp(170)
        removePanel()
        togglePanel()
        panelParams?.x = posX
        panelParams?.y = posY
        panel?.let { runCatching { wm.updateViewLayout(it, panelParams) } }
    }

    private fun sectionLabel(text: String) = TextView(this).apply {
        this.text = text; textSize = 9f; letterSpacing = 0.14f
        typeface = Typeface.DEFAULT_BOLD; setTextColor(Color.rgb(183, 243, 107))
        setPadding(0, dp(12), 0, dp(4))
    }

    private fun action(label: String, primary: Boolean, callback: () -> Unit) = TextView(this).apply {
        text = label; textSize = 12f; gravity = Gravity.CENTER
        typeface = Typeface.DEFAULT_BOLD
        setTextColor(if (primary) Color.rgb(15, 22, 10) else Color.WHITE)
        background = bg(if (primary) Color.rgb(183, 243, 107) else Color.rgb(43, 51, 62), dp(12).toFloat())
        setPadding(dp(12), dp(11), dp(12), dp(11))
        setOnClickListener { callback() }
    }

    private fun opacitySlider(initial: Float, changed: (Float) -> Unit) = SeekBar(this).apply {
        max = 100
        progress = (initial * 100).toInt()
        setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, value: Int, fromUser: Boolean) {
                if (fromUser) changed(value.coerceIn(20, 100) / 100f)
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        })
    }

    private fun rangeSlider(initial: Float, minimum: Float, maximum: Float, changed: (Float) -> Unit) = SeekBar(this).apply {
        max = (maximum - minimum).toInt()
        progress = (initial - minimum).toInt().coerceIn(0, max)
        setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, value: Int, fromUser: Boolean) {
                if (fromUser) changed(minimum + value)
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        })
    }

    private fun removePanel() {
        panel?.let { runCatching { wm.removeView(it) } }
        panel = null
        panelParams = null
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        runCatching { unregisterReceiver(receiver) }
        removePanel()
        removeChatStrip()
        bubble?.let { runCatching { wm.removeView(it) } }
        bubble = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        private const val CHANNEL_ID = "stryva_game_overlay"
        private const val NOTIFICATION_ID = 42
        private const val PREFS = "stryva_overlay"
        const val ACTION_STOP = "com.stryva.app.action.STOP_FLOATING_STUDIO"
        const val ACTION_STREAM_STATE = "com.stryva.app.action.STREAM_STATE"
        const val ACTION_CHAT_MESSAGE = "com.stryva.app.action.YOUTUBE_CHAT_MESSAGE"
        const val ACTION_CHAT_CONNECTION = "com.stryva.app.action.YOUTUBE_CHAT_CONNECTION"
        const val EXTRA_STREAMING = "is_streaming"
        const val EXTRA_STARTED_AT = "stream_started_at"
        const val EXTRA_BITRATE = "stream_bitrate"
        const val EXTRA_AUTHOR = "chat_author"
        const val EXTRA_MESSAGE = "chat_message"
        const val EXTRA_CHAT_CONNECTED = "chat_connected"
    }
}
