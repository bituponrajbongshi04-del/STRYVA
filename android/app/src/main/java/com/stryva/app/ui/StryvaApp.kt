package com.stryva.app.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.ui.platform.LocalContext
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private enum class Tab(val label: String) { Home("Home"), Studio("Studio"), YouTube("YouTube"), Tools("Tools"), Profile("Profile") }

@Composable
fun ZyvorynApp(onStartCapture: (String, String, String) -> Unit, onStopCapture: () -> Unit, onOpenOverlay: () -> Unit) {
    var selected by remember { mutableStateOf(Tab.Home) }
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(containerColor = Color(0xFF10131A), tonalElevation = 0.dp) {
                Tab.values().forEach { tab ->
                    val icon = when (tab) {
                        Tab.Home -> Icons.Rounded.SpaceDashboard
                        Tab.Studio -> Icons.Rounded.Podcasts
                        Tab.YouTube -> Icons.Rounded.PlayCircle
                        Tab.Tools -> Icons.Rounded.AutoAwesome
                        Tab.Profile -> Icons.Rounded.AccountCircle
                    }
                    NavigationBarItem(
                        selected = selected == tab,
                        onClick = { selected = tab },
                        icon = { Icon(icon, contentDescription = tab.label) },
                        label = { Text(tab.label, fontSize = 10.sp) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Color(0xFF9BA3FF),
                            selectedTextColor = Color(0xFF9BA3FF),
                            indicatorColor = Color(0xFF282D55),
                            unselectedIconColor = Color(0xFF8B93A2),
                            unselectedTextColor = Color(0xFF8B93A2)
                        )
                    )
                }
            }
        }
    ) { padding ->
        AnimatedContent(
            targetState = selected,
            transitionSpec = { (slideInHorizontally { it / 8 } + fadeIn(tween(280))) togetherWith (slideOutHorizontally { -it / 14 } + fadeOut(tween(210))) },
            label = "zyvoryn-tab-transition",
            modifier = Modifier.padding(padding)
        ) { tab ->
            when (tab) {
                Tab.Home -> HomeScreen(onOpenStudio = { selected = Tab.Studio }, onOpenYouTube = { selected = Tab.YouTube })
                Tab.Studio -> StudioScreen(onStartCapture, onStopCapture, onOpenOverlay)
                Tab.YouTube -> YouTubeScreen()
                Tab.Tools -> ToolsScreen(onOpenOverlay)
                Tab.Profile -> ProfileScreen()
            }
        }
    }
}

@Composable
private fun BrandHeader() {
    val pulse = rememberInfiniteTransition(label = "brand-pulse")
        .animateFloat(0.72f, 1f, infiniteRepeatable(tween(1250), RepeatMode.Reverse), label = "brand-glow").value
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(11.dp)) {
        Box(Modifier.size(46.dp).shadow(12.dp, RoundedCornerShape(16.dp)).clip(RoundedCornerShape(16.dp))
            .background(Brush.linearGradient(listOf(Color(0xFFB4B9FF), Color(0xFF7D87F5), Color(0xFF4B54B5)))), contentAlignment = Alignment.Center) {
            Icon(Icons.Rounded.PlayArrow, contentDescription = "ZYVORYN", tint = Color(0xFF11162E), modifier = Modifier.size(30.dp))
        }
        Column {
            Text("ZYVORYN", fontWeight = FontWeight.Black, letterSpacing = 2.4.sp, fontSize = 19.sp)
            Text("YOUR LIVE CREATOR OS", color = Color(0xFF8793A4), fontSize = 8.sp, letterSpacing = 1.7.sp)
        }
        Spacer(Modifier.weight(1f))
        Surface(shape = CircleShape, color = Color(0xFF202544)) {
            Row(Modifier.padding(horizontal = 10.dp, vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(6.dp).clip(CircleShape).background(Color(0xFF9BA3FF).copy(alpha = pulse)))
                Spacer(Modifier.width(6.dp))
                Text("BETA 0.4.0", color = Color(0xFF9BA3FF), fontSize = 9.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun HomeScreen(onOpenStudio: () -> Unit, onOpenYouTube: () -> Unit) {
    val transition = rememberInfiniteTransition(label = "hero-motion")
    val glow = transition.animateFloat(0.35f, 0.78f, infiniteRepeatable(tween(1800), RepeatMode.Reverse), label = "hero-glow").value
    LazyColumn(Modifier.fillMaxSize().background(Color(0xFF080B13)).padding(horizontal = 19.dp),
        contentPadding = PaddingValues(top = 20.dp, bottom = 28.dp), verticalArrangement = Arrangement.spacedBy(19.dp)) {
        item { BrandHeader() }
        item { UpdateCard() }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("YOUR CREATOR SPACE", color = Color(0xFF9BA3FF), fontSize = 9.sp, letterSpacing = 2.2.sp, fontWeight = FontWeight.Bold)
                Text("Make every\nsecond live.", fontSize = 38.sp, lineHeight = 40.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = (-1.1).sp)
                Text("A focused studio for streaming, chat and your audience.", color = Color(0xFF9AA5B4), fontSize = 12.sp, lineHeight = 18.sp)
            }
        }
        item {
            Box(Modifier.fillMaxWidth().shadow(18.dp, RoundedCornerShape(28.dp)).clip(RoundedCornerShape(28.dp))
                .background(Brush.linearGradient(listOf(Color(0xFF252B55), Color(0xFF1B2445), Color(0xFF171D2D)))).padding(20.dp)) {
                Box(Modifier.align(Alignment.TopEnd).size(120.dp).clip(CircleShape).background(Color(0xFF9BA3FF).copy(alpha = glow * 0.10f)))
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Surface(color = Color(0xFF9BA3FF).copy(alpha = 0.13f), shape = CircleShape) {
                            Text("  CREATOR STUDIO  ", Modifier.padding(vertical = 7.dp), color = Color(0xFF9BA3FF), fontSize = 9.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        }
                        Spacer(Modifier.weight(1f))
                        Icon(Icons.Rounded.GraphicEq, null, tint = Color(0xFF9BA3FF), modifier = Modifier.size(26.dp))
                    }
                    Text("Your game.\nYour audience.\nYour moment.", fontSize = 26.sp, lineHeight = 29.sp, fontWeight = FontWeight.ExtraBold)
                    Text("Start a screen stream and keep live comments visible while you play.", color = Color(0xFFD0D4E8), fontSize = 11.sp, lineHeight = 17.sp)
                    Button(onClick = onOpenStudio, modifier = Modifier.fillMaxWidth().height(51.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)), shape = RoundedCornerShape(15.dp)) {
                        Icon(Icons.Rounded.PlayArrow, null); Spacer(Modifier.width(7.dp)); Text("Open live studio", fontWeight = FontWeight.ExtraBold)
                        Spacer(Modifier.weight(1f)); Icon(Icons.Rounded.ArrowForward, null)
                    }
                }
            }
        }
        item { SectionTitle("YOUR WORKSPACE") }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(11.dp)) {
                DashboardTile("YouTube", "Channel & live setup", Icons.Rounded.PlayCircle, Modifier.weight(1f), onOpenYouTube)
                DashboardTile("Game overlay", "Live chat on top", Icons.Rounded.ChatBubble, Modifier.weight(1f), onOpenStudio)
            }
        }
        item {
            Surface(color = Color(0xFF111823), shape = RoundedCornerShape(20.dp)) {
                Row(Modifier.fillMaxWidth().padding(15.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Security, null, tint = Color(0xFF9BA3FF), modifier = Modifier.size(23.dp))
                    Spacer(Modifier.width(11.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Private creator workspace", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        Text("Your channel connection stays under your control.", fontSize = 10.sp, color = Color(0xFF8F9BAC))
                    }
                    Icon(Icons.Rounded.ChevronRight, null, tint = Color(0xFF667486))
                }
            }
        }
        item { Text("ZYVORYN ANDROID  •  BETA 0.4.0", color = Color(0xFF586575), fontSize = 9.sp, letterSpacing = 1.3.sp) }
    }
}

@Composable
private fun StudioScreen(onStartCapture: (String, String, String) -> Unit, onStopCapture: () -> Unit, onOpenOverlay: () -> Unit) {
    var destinationUrl by remember { mutableStateOf("") }
    var destinationError by remember { mutableStateOf("") }
    var showKey by remember { mutableStateOf(false) }
    var quality by remember { mutableStateOf("720p") }
    var fps by remember { mutableStateOf("30 FPS") }
    LazyColumn(Modifier.fillMaxSize().background(Color(0xFF080B13)).padding(horizontal = 19.dp),
        contentPadding = PaddingValues(top = 20.dp, bottom = 30.dp), verticalArrangement = Arrangement.spacedBy(15.dp)) {
        item { BrandHeader() }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Text("BROADCAST CONTROL", color = Color(0xFF9BA3FF), fontSize = 9.sp, letterSpacing = 2.sp, fontWeight = FontWeight.Bold)
                Text("Live Studio", fontSize = 32.sp, fontWeight = FontWeight.ExtraBold)
                Text("Configure your stream, then launch your game overlay.", color = Color(0xFF95A1B0), fontSize = 12.sp)
            }
        }
        item {
            Surface(Modifier.fillMaxWidth(), color = Color(0xFF141C26), shape = RoundedCornerShape(23.dp),
                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF2A3542))) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(42.dp).clip(RoundedCornerShape(13.dp)).background(Color(0xFF282F5A)), contentAlignment = Alignment.Center) {
                            Icon(Icons.Rounded.ScreenShare, null, tint = Color(0xFF9BA3FF), modifier = Modifier.size(22.dp))
                        }
                        Spacer(Modifier.width(11.dp))
                        Column(Modifier.weight(1f)) {
                            Text("SCREEN BROADCAST", fontSize = 10.sp, color = Color(0xFF9BA3FF), fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                            Text("Android screen + audio capture", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        Surface(color = Color(0xFF242B50), shape = CircleShape) {
                            Text("READY", Modifier.padding(horizontal = 9.dp, vertical = 6.dp), color = Color(0xFF9BA3FF), fontSize = 8.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Text("Choose a profile", color = Color(0xFF8F9BAC), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("720p", "1080p").forEach { option ->
                            FilterChip(selected = quality == option, onClick = { quality = option }, label = { Text(option) },
                                colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Color(0xFF9BA3FF), selectedLabelColor = Color(0xFF10152B)))
                        }
                        Spacer(Modifier.weight(1f))
                        listOf("30 FPS", "60 FPS").forEach { option ->
                            FilterChip(selected = fps == option, onClick = { fps = option }, label = { Text(option) },
                                colors = FilterChipDefaults.filterChipColors(selectedContainerColor = Color(0xFF9BA3FF), selectedLabelColor = Color(0xFF10152B)))
                        }
                    }
                    Text("Resolution and frame-rate selections are passed to the native encoder. Actual stability and supported limits depend on your device and network.", color = Color(0xFF758394), fontSize = 9.sp, lineHeight = 14.sp)
                }
            }
        }
        item {
            Surface(color = Color(0xFF141C26), shape = RoundedCornerShape(22.dp), border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF2A3542))) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("STREAM DESTINATION", color = Color(0xFF9BA3FF), fontSize = 9.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
                    Text("Paste the RTMPS URL and stream key created in your ZYVORYN YouTube workspace.", color = Color(0xFF9AA5B4), fontSize = 11.sp, lineHeight = 16.sp)
                    OutlinedTextField(value = destinationUrl, onValueChange = { destinationUrl = it; destinationError = "" },
                        modifier = Modifier.fillMaxWidth(), singleLine = true, label = { Text("RTMPS destination + stream key") },
                        placeholder = { Text("rtmps://…") },
                        visualTransformation = if (showKey) androidx.compose.ui.text.input.VisualTransformation.None else PasswordVisualTransformation(),
                        trailingIcon = { IconButton(onClick = { showKey = !showKey }) {
                            Icon(if (showKey) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility, null, tint = Color(0xFF9AA5B4))
                        } },
                        colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = Color(0xFF9BA3FF), unfocusedBorderColor = Color(0xFF394554), focusedLabelColor = Color(0xFF9BA3FF), cursorColor = Color(0xFF9BA3FF)))
                    if (destinationError.isNotBlank()) Text(destinationError, color = Color(0xFFFF7B83), fontSize = 11.sp)
                    Button(onClick = {
                        val cleaned = destinationUrl.trim()
                        if (!cleaned.startsWith("rtmps://") && !cleaned.startsWith("rtmp://")) destinationError = "Paste the complete RTMPS/RTMP URL, including the stream key."
                        else { destinationError = ""; onStartCapture(cleaned, quality, fps) }
                    }, modifier = Modifier.fillMaxWidth().height(52.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)), shape = RoundedCornerShape(15.dp)) {
                        Icon(Icons.Rounded.Podcasts, null); Spacer(Modifier.width(8.dp)); Text("Start screen stream", fontWeight = FontWeight.ExtraBold)
                    }
                    OutlinedButton(onClick = onStopCapture, modifier = Modifier.fillMaxWidth().height(47.dp), shape = RoundedCornerShape(14.dp)) {
                        Icon(Icons.Rounded.StopCircle, null); Spacer(Modifier.width(7.dp)); Text("Stop stream")
                    }
                }
            }
        }
        item {
            Surface(color = Color(0xFF171D36), shape = RoundedCornerShape(21.dp), border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF343B68))) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(9.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.ChatBubble, null, tint = Color(0xFF9BA3FF))
                        Spacer(Modifier.width(8.dp)); Text("GAME COMMENT OVERLAY", fontWeight = FontWeight.ExtraBold, fontSize = 11.sp, color = Color(0xFF9BA3FF))
                    }
                    Text("Viewer comments appear in a slim transparent bar at the top. The bar is touch-through, so your game controls remain usable.", fontSize = 11.sp, color = Color(0xFFB8BED8), lineHeight = 17.sp)
                    Button(onClick = onOpenOverlay, modifier = Modifier.fillMaxWidth().height(49.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)), shape = RoundedCornerShape(14.dp)) {
                        Icon(Icons.Rounded.Widgets, null); Spacer(Modifier.width(8.dp)); Text("Preview overlay controls", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
        item { InfoCard("YouTube chat connection", "Android still needs secure native session pairing to receive authenticated YouTube Live Chat messages. The overlay will not invent comments or claim chat is connected.") }
    }
}

@Composable
private fun YouTubeScreen() {
    val context = LocalContext.current
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { BrandHeader() }
        item { Text("YouTube hub", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Your YouTube connection", "Manage the connected channel, permissions and live event setup in the ZYVORYN web workspace. Native Android token sync is not enabled yet, so this app will not display a guessed connected state.") }
        item {
            Button(
                onClick = { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://zyvoryn-web.vercel.app"))) },
                modifier = Modifier.fillMaxWidth().height(54.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)),
                shape = RoundedCornerShape(15.dp)
            ) {
                Icon(Icons.Rounded.OpenInBrowser, null)
                Spacer(Modifier.width(8.dp))
                Text("Open ZYVORYN YouTube workspace", fontWeight = FontWeight.Bold)
            }
        }
        item { InfoCard("Live chat and official live timer", "YouTube Live Chat API and YouTube's official broadcast state still need native OAuth scopes and secure session sync. The floating timer currently measures the native encoder connection only.") }
    }
}

@Composable
private fun ToolsScreen(onOpenOverlay: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize().background(Color(0xFF080B13)).padding(horizontal = 19.dp),
        contentPadding = PaddingValues(top = 20.dp, bottom = 28.dp), verticalArrangement = Arrangement.spacedBy(15.dp)) {
        item { BrandHeader() }
        item {
            Text("CREATOR TOOLKIT", color = Color(0xFF9BA3FF), fontSize = 9.sp, letterSpacing = 2.sp, fontWeight = FontWeight.Bold)
            Text("Tools & overlays", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold)
            Text("Keep the controls you need close while you play.", color = Color(0xFF95A1B0), fontSize = 12.sp)
        }
        item { InfoCard("Transparent live comments", "A pinned top-of-screen comment bar with adjustable opacity. It does not intercept touch input, so gameplay stays responsive.") }
        item { InfoCard("Movable ZYVORYN controls", "A compact logo bubble opens the studio panel. The close control is separate from drag handling.") }
        item { InfoCard("Text overlay", "Place a custom text label over your stream. You can move or hide it without stopping the encoder.") }
        item {
            Button(onClick = onOpenOverlay, modifier = Modifier.fillMaxWidth().height(53.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)), shape = RoundedCornerShape(15.dp)) {
                Icon(Icons.Rounded.Widgets, null); Spacer(Modifier.width(8.dp)); Text("Open floating controls", fontWeight = FontWeight.ExtraBold)
            }
        }
        item { InfoCard("Automatic updates", "Enable background APK downloads in the update panel. Android always asks you to confirm installation.") }
    }
}

@Composable
private fun ProfileScreen() {
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { BrandHeader() }
        item { Text("Your workspace", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Private by default", "Your ZYVORYN profile and workspace remain private to your signed-in account.") }
        item { InfoCard("Account sync", "Native sign-in and secure session sync will be connected in the next integration milestone.") }
    }
}

@Composable
private fun DashboardTile(title: String, subtitle: String, icon: androidx.compose.ui.graphics.vector.ImageVector, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Surface(onClick = onClick, modifier = modifier, color = Color(0xFF151D28), shape = RoundedCornerShape(19.dp),
        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF283443))) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Icon(icon, null, tint = Color(0xFF9BA3FF), modifier = Modifier.size(25.dp))
            Text(title, fontWeight = FontWeight.Bold, fontSize = 12.sp)
            Text(subtitle, color = Color(0xFF8F9BAC), fontSize = 9.sp)
        }
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(text, color = Color(0xFF8993A3), fontSize = 10.sp, letterSpacing = 1.8.sp, fontWeight = FontWeight.Bold)
}

@Composable
private fun ConnectionCard(title: String, subtitle: String, icon: androidx.compose.ui.graphics.vector.ImageVector, onClick: () -> Unit) {
    Surface(onClick = onClick, color = Color(0xFF151A23), shape = RoundedCornerShape(18.dp)) {
        Row(Modifier.fillMaxWidth().padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(icon, null, tint = Color(0xFFFF5555), modifier = Modifier.size(30.dp))
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) { Text(title, fontWeight = FontWeight.Bold); Text(subtitle, color = Color(0xFF929BAA), fontSize = 11.sp) }
            Icon(Icons.Rounded.ChevronRight, null, tint = Color(0xFF8993A3))
        }
    }
}

@Composable
private fun MiniCard(title: String, icon: androidx.compose.ui.graphics.vector.ImageVector, modifier: Modifier = Modifier) {
    Surface(modifier = modifier, color = Color(0xFF151A23), shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Icon(icon, null, tint = Color(0xFF9BA3FF), modifier = Modifier.size(24.dp))
            Text(title, fontWeight = FontWeight.Bold, fontSize = 13.sp)
        }
    }
}

@Composable
private fun InfoCard(title: String, body: String) {
    Surface(color = Color(0xFF151A23), shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(title, fontWeight = FontWeight.Bold)
            Text(body, color = Color(0xFF9AA3B2), fontSize = 12.sp, lineHeight = 18.sp)
        }
    }
}


@Composable
private fun UpdateCard() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("zyvoryn_updates", android.content.Context.MODE_PRIVATE) }
    var autoDownload by remember { mutableStateOf(prefs.getBoolean("auto_download", false)) }
    var status by remember { mutableStateOf("Updates are checked securely against official ZYVORYN releases.") }
    var checking by remember { mutableStateOf(false) }
    var downloadId by remember { mutableStateOf(prefs.getLong("download_id", -1L)) }
    var downloadReady by remember { mutableStateOf(false) }
    var updateAvailable by remember { mutableStateOf(false) }
    var latestVersion by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    fun refreshDownloadState() {
        if (downloadId < 0L) return
        val manager = context.getSystemService(android.content.Context.DOWNLOAD_SERVICE) as android.app.DownloadManager
        val cursor = manager.query(android.app.DownloadManager.Query().setFilterById(downloadId))
        cursor?.use {
            if (it.moveToFirst()) {
                when (it.getInt(it.getColumnIndexOrThrow(android.app.DownloadManager.COLUMN_STATUS))) {
                    android.app.DownloadManager.STATUS_SUCCESSFUL -> {
                        downloadReady = true
                        status = "Update $latestVersion downloaded. Open ZYVORYN and tap Install update when you are ready."
                    }
                    android.app.DownloadManager.STATUS_FAILED -> {
                        downloadReady = false
                        status = "Update download failed. Check your connection and retry."
                    }
                    else -> status = "Update is downloading in the background. You can keep using ZYVORYN."
                }
            }
        }
    }

    suspend fun checkAndMaybeDownload() {
        checking = true
        status = "Checking the latest ZYVORYN release..."
        try {
            val release = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                val connection = java.net.URL("https://api.github.com/repos/bituponrajbongshi04-del/STRYVA/releases?per_page=10").openConnection() as java.net.HttpURLConnection
                connection.requestMethod = "GET"
                connection.connectTimeout = 10000
                connection.readTimeout = 10000
                connection.setRequestProperty("Accept", "application/vnd.github+json")
                try {
                    val json = org.json.JSONArray(connection.inputStream.bufferedReader().use { it.readText() })
                    var tag = ""
                    var apk = ""
                    for (i in 0 until json.length()) {
                        val item = json.getJSONObject(i)
                        if (!item.optBoolean("draft", true)) {
                            tag = item.optString("tag_name")
                            val assets = item.optJSONArray("assets") ?: org.json.JSONArray()
                            for (j in 0 until assets.length()) {
                                val asset = assets.getJSONObject(j)
                                if (asset.optString("name").endsWith(".apk", true)) apk = asset.optString("browser_download_url")
                            }
                            if (apk.isNotBlank()) break
                        }
                    }
                    Pair(tag, apk)
                } finally { connection.disconnect() }
            }
            val current = context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: "0.0.0"
            latestVersion = release.first
            updateAvailable = release.first.isNotBlank() && isNewerVersion(release.first, current) && release.second.isNotBlank()
            if (!updateAvailable) {
                status = if (release.first.isBlank()) "No signed public release is available yet. Your current beta remains installed."
                    else "No newer downloadable release found. Current version: $current."
            } else if (autoDownload) {
                val savedTag = prefs.getString("download_tag", "")
                if (savedTag != release.first || downloadId < 0L) {
                    val manager = context.getSystemService(android.content.Context.DOWNLOAD_SERVICE) as android.app.DownloadManager
                    val request = android.app.DownloadManager.Request(Uri.parse(release.second))
                        .setTitle("ZYVORYN $latestVersion update")
                        .setDescription("Downloading update in the background")
                        .setMimeType("application/vnd.android.package-archive")
                        .setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        .setAllowedOverMetered(true)
                        .setAllowedOverRoaming(false)
                        .setDestinationInExternalFilesDir(context, android.os.Environment.DIRECTORY_DOWNLOADS, "ZYVORYN-$latestVersion.apk")
                    downloadId = manager.enqueue(request)
                    prefs.edit().putLong("download_id", downloadId).putString("download_tag", release.first).apply()
                    downloadReady = false
                    status = "New version $latestVersion found. Download started in the background; installation will wait for your tap."
                } else {
                    refreshDownloadState()
                }
            } else {
                status = "New version $latestVersion is available. Enable automatic downloads or download it manually."
            }
        } catch (_: Exception) {
            status = "Could not check updates. Please check your internet connection and retry."
        } finally { checking = false }
    }

    LaunchedEffect(Unit) {
        refreshDownloadState()
        checkAndMaybeDownload()
    }

    Surface(color = Color(0xFF151A23), shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.SystemUpdate, null, tint = Color(0xFF9BA3FF))
                Spacer(Modifier.width(8.dp))
                Text("App updates", fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                Text("BETA", color = Color(0xFF9BA3FF), fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
            Text(status, color = Color(0xFF9AA3B2), fontSize = 12.sp, lineHeight = 18.sp)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Automatic background downloads", fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                    Text("Only after you enable this permission. Never auto-installs.", color = Color(0xFF8993A3), fontSize = 10.sp)
                }
                Switch(
                    checked = autoDownload,
                    onCheckedChange = {
                        autoDownload = it
                        prefs.edit().putBoolean("auto_download", it).apply()
                        status = if (it) "Permission saved. ZYVORYN will check and download future updates in the background; installation always needs your tap."
                            else "Automatic downloads are off. You can check and download updates manually."
                        if (it) scope.launch { checkAndMaybeDownload() }
                    },
                    colors = SwitchDefaults.colors(checkedThumbColor = Color(0xFF10152B), checkedTrackColor = Color(0xFF9BA3FF))
                )
            }
            Button(
                onClick = { if (!checking) scope.launch { checkAndMaybeDownload() } },
                modifier = Modifier.fillMaxWidth(),
                enabled = !checking,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)),
                shape = RoundedCornerShape(13.dp)
            ) {
                if (checking) CircularProgressIndicator(Modifier.size(17.dp), strokeWidth = 2.dp, color = Color(0xFF10152B))
                else Icon(Icons.Rounded.Refresh, null)
                Spacer(Modifier.width(8.dp))
                Text(if (checking) "Checking..." else "Check for updates")
            }
            if (downloadReady) {
                Button(
                    onClick = {
                        val manager = context.getSystemService(android.content.Context.DOWNLOAD_SERVICE) as android.app.DownloadManager
                        val apkUri = manager.getUriForDownloadedFile(downloadId)
                        if (apkUri != null) {
                            if (android.os.Build.VERSION.SDK_INT >= 26 && !context.packageManager.canRequestPackageInstalls()) {
                                val settings = Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
                                context.startActivity(settings)
                            } else {
                                val install = Intent(Intent.ACTION_VIEW).setDataAndType(apkUri, "application/vnd.android.package-archive")
                                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                                context.startActivity(install)
                            }
                        } else {
                            status = "Downloaded APK could not be opened. Please download the update again."
                            downloadReady = false
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF9BA3FF), contentColor = Color(0xFF10152B)),
                    shape = RoundedCornerShape(13.dp)
                ) {
                    Icon(Icons.Rounded.InstallMobile, null)
                    Spacer(Modifier.width(8.dp))
                    Text("Install update")
                }
                Text("Android will show its installer and ask you to confirm. ZYVORYN will not install without your approval.", color = Color(0xFF8993A3), fontSize = 10.sp)
            }
        }
    }
}


private fun isNewerVersion(latest: String, current: String): Boolean {
    fun parts(value: String): List<Int> = value.removePrefix("v").substringBefore("-")
        .split(".").map { it.toIntOrNull() ?: 0 }
    val a = parts(latest)
    val b = parts(current)
    for (i in 0 until maxOf(a.size, b.size)) {
        val left = a.getOrElse(i) { 0 }
        val right = b.getOrElse(i) { 0 }
        if (left != right) return left > right
    }
    return false
}
