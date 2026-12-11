package com.stryva.app.overlay

import android.app.Service
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.pm.ServiceInfo
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import androidx.core.app.NotificationCompat

/**
 * User-invoked floating creator controls. Chat messages are drafts until the
 * authenticated YouTube Live Chat API is connected; this overlay never fakes delivery.
 */
class FloatingOverlayService : Service() {
    private lateinit var windowManager: WindowManager
    private var bubble: TextView? = null
    private var panel: View? = null
    private var bubbleParams: WindowManager.LayoutParams? = null
    private var panelParams: WindowManager.LayoutParams? = null
    private var panelOpacity = 0.88f
    private var currentTab = "CHAT"
    private var textPreview: TextView? = null

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "STRYVA floating studio", NotificationManager.IMPORTANCE_LOW)
            )
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.presence_video_online)
            .setContentTitle("STRYVA floating studio")
            .setContentText("Floating controls are ready over your apps.")
            .setOngoing(true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Close", PendingIntent.getService(
                this, 3, Intent(this, FloatingOverlayService::class.java).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            ))
            .build()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
        showBubble()
        return START_STICKY
    }

    private fun overlayType(): Int = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE

    private fun params(width: Int, height: Int, flags: Int): WindowManager.LayoutParams =
        WindowManager.LayoutParams(width, height, overlayType(), flags, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 24
            y = 180
        }

    private fun rounded(color: Int, radius: Float): GradientDrawable =
        GradientDrawable().apply { setColor(color); cornerRadius = radius }

    private fun showBubble() {
        if (bubble != null) return
        val view = TextView(this).apply {
            text = "S"
            textSize = 22f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.rgb(17, 25, 12))
            gravity = Gravity.CENTER
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR,
                intArrayOf(Color.rgb(183, 243, 107), Color.rgb(88, 203, 181))).apply { shape = GradientDrawable.OVAL }
            elevation = dp(12).toFloat()
            setOnClickListener { togglePanel() }
        }
        val lp = params(dp(56), dp(56), WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        bubbleParams = lp
        view.setOnTouchListener(object : View.OnTouchListener {
            var downX = 0
            var downY = 0
            var startX = 0
            var startY = 0
            var moved = false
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
                        if (!moved) v.performClick()
                        return true
                    }
                }
                return false
            }
        })
        windowManager.addView(view, lp)
        bubble = view
    }

    private fun togglePanel() {
        if (panel != null) {
            removePanel()
            return
        }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = rounded(Color.argb((panelOpacity * 255).toInt(), 18, 23, 32), dp(20).toFloat())
            elevation = dp(18).toFloat()
        }
        val header = LinearLayout(this).apply { gravity = Gravity.CENTER_VERTICAL }
        val title = TextView(this).apply {
            text = "STRYVA  •  FLOATING STUDIO"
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
        val chatTab = tabButton("CHAT") { currentTab = "CHAT"; buildContent(root) }
        val textTab = tabButton("TEXT") { currentTab = "TEXT"; buildContent(root) }
        tabs.addView(chatTab, LinearLayout.LayoutParams(0, dp(42), 1f))
        tabs.addView(textTab, LinearLayout.LayoutParams(0, dp(42), 1f))
        root.addView(tabs)
        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; tag = "content" }
        root.addView(content)
        val opacityLabel = TextView(this).apply {
            text = "Panel transparency"; textSize = 11f; setTextColor(Color.LTGRAY)
            setPadding(0, dp(8), 0, 0)
        }
        root.addView(opacityLabel)
        val opacity = SeekBar(this).apply {
            max = 100; progress = (panelOpacity * 100).toInt()
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, value: Int, fromUser: Boolean) {
                    panelOpacity = (value.coerceIn(25, 100)) / 100f
                    root.background = rounded(Color.argb((panelOpacity * 255).toInt(), 18, 23, 32), dp(20).toFloat())
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) {}
                override fun onStopTrackingTouch(seekBar: SeekBar?) {}
            })
        }
        root.addView(opacity)
        val hint = TextView(this).apply {
            text = "Drag the S bubble to move it. Close this panel to return to the bubble."
            textSize = 10f; setTextColor(Color.LTGRAY)
        }
        root.addView(hint)
        panel = root
        val panelWidth = (resources.displayMetrics.widthPixels - dp(32)).coerceAtLeast(dp(240))
        panelParams = params(panelWidth.coerceAtMost(dp(340)), WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN)
        panelParams?.x = 16
        panelParams?.y = 250
        windowManager.addView(root, panelParams)
        buildContent(root)
    }

    private fun buildContent(root: LinearLayout) {
        val content = root.findViewWithTag<LinearLayout>("content") ?: return
        content.removeAllViews()
        if (currentTab == "CHAT") {
            val note = TextView(this).apply {
                text = "COMMENT COMPOSER\nDraft your live comment here. Sending is disabled until your YouTube Live Chat account is securely connected."
                textSize = 11f; setTextColor(Color.LTGRAY); setPadding(0, dp(10), 0, dp(8))
            }
            content.addView(note)
            val input = EditText(this).apply {
                hint = "Write a comment…"; textSize = 14f; setTextColor(Color.WHITE)
                setHintTextColor(Color.GRAY); minLines = 2; maxLines = 3
                setText(getSharedPreferences("stryva_overlay", Context.MODE_PRIVATE).getString("comment_draft", "") ?: "")
                background = rounded(Color.argb(90, 255, 255, 255), dp(12).toFloat())
                setPadding(dp(10), dp(8), dp(10), dp(8))
            }
            content.addView(input)
            val send = Button(this).apply {
                text = "Save comment draft"; setTextColor(Color.rgb(17, 25, 12))
                background = rounded(Color.rgb(183, 243, 107), dp(12).toFloat())
                setOnClickListener {
                    val value = input.text.toString().trim()
                    if (value.isNotEmpty()) {
                        getSharedPreferences("stryva_overlay", Context.MODE_PRIVATE).edit().putString("comment_draft", value).apply()
                        text = "Draft saved ✓"
                    }
                }
            }
            content.addView(send)
        } else {
            val note = TextView(this).apply {
                text = "ON-SCREEN TEXT\nAdd a label or message over your game/stream preview."
                textSize = 11f; setTextColor(Color.LTGRAY); setPadding(0, dp(10), 0, dp(8))
            }
            content.addView(note)
            val input = EditText(this).apply {
                hint = "Type text to show…"; textSize = 14f; setTextColor(Color.WHITE)
                setHintTextColor(Color.GRAY)
                background = rounded(Color.argb(90, 255, 255, 255), dp(12).toFloat())
                setPadding(dp(10), dp(8), dp(10), dp(8))
            }
            content.addView(input)
            val show = Button(this).apply {
                text = "Show text"; setTextColor(Color.rgb(17, 25, 12))
                background = rounded(Color.rgb(183, 243, 107), dp(12).toFloat())
                setOnClickListener { showTextOverlay(input.text.toString()) }
            }
            content.addView(show)
            val hide = Button(this).apply {
                text = "Hide text"; setTextColor(Color.WHITE)
                background = rounded(Color.DKGRAY, dp(12).toFloat())
                setOnClickListener { removeTextOverlay() }
            }
            content.addView(hide)
        }
    }

    private fun tabButton(label: String, action: () -> Unit) = Button(this).apply {
        text = label; textSize = 11f; setTextColor(Color.WHITE)
        background = rounded(Color.rgb(43, 54, 67), dp(10).toFloat())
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
            var downX = 0
            var downY = 0
            var startX = 0
            var startY = 0
            override fun onTouch(v: View, event: MotionEvent): Boolean {
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        downX = event.rawX.toInt(); downY = event.rawY.toInt()
                        startX = lp.x; startY = lp.y
                        return true
                    }
                    MotionEvent.ACTION_MOVE -> {
                        lp.x = startX + event.rawX.toInt() - downX
                        lp.y = startY + event.rawY.toInt() - downY
                        windowManager.updateViewLayout(v, lp)
                        return true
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

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        removePanel()
        removeTextOverlay()
        bubble?.let { runCatching { windowManager.removeView(it) } }
        bubble = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        private const val CHANNEL_ID = "stryva_floating_studio"
        private const val NOTIFICATION_ID = 42
        const val ACTION_STOP = "com.stryva.app.action.STOP_FLOATING_STUDIO"
    }
}
