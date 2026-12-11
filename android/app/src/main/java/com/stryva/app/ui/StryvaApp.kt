package com.stryva.app.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private enum class Tab(val label: String) { Home("Home"), Studio("Studio"), YouTube("YouTube"), Tools("Tools"), Profile("Profile") }

@Composable
fun StryvaApp(onStartCapture: (String) -> Unit, onStopCapture: () -> Unit, onOpenOverlay: () -> Unit) {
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
                            selectedIconColor = Color(0xFFB7F36B),
                            selectedTextColor = Color(0xFFB7F36B),
                            indicatorColor = Color(0xFF26351A),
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
            transitionSpec = { fadeIn() togetherWith fadeOut() },
            label = "stryva-tab-transition",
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
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(Modifier.size(42.dp).clip(RoundedCornerShape(14.dp)).background(Brush.linearGradient(listOf(Color(0xFFB7F36B), Color(0xFF58CBB5)))), contentAlignment = Alignment.Center) {
            Text("S", color = Color(0xFF10170A), fontWeight = FontWeight.Black, fontSize = 25.sp)
        }
        Column {
            Text("STRYVA", fontWeight = FontWeight.Black, letterSpacing = 2.sp, fontSize = 20.sp)
            Text("CREATE • CONNECT • GO LIVE", color = Color(0xFF929BAA), fontSize = 9.sp, letterSpacing = 1.3.sp)
        }
        Spacer(Modifier.weight(1f))
        val pulse = rememberInfiniteTransition(label = "beta-pulse").animateFloat(initialValue = 0.55f, targetValue = 1f, animationSpec = infiniteRepeatable(tween(1100), RepeatMode.Reverse), label = "beta-alpha").value
        Surface(shape = CircleShape, color = Color(0xFF1D2820)) {
            Row(Modifier.padding(horizontal = 10.dp, vertical = 7.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(6.dp).clip(CircleShape).background(Color(0xFFB7F36B).copy(alpha = pulse)))
                Spacer(Modifier.width(6.dp))
                Text("BETA 0.3.1", color = Color(0xFFB7F36B), fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun HomeScreen(onOpenStudio: () -> Unit, onOpenYouTube: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize().padding(horizontal = 20.dp), contentPadding = PaddingValues(top = 22.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
        item { BrandHeader() }
        item { UpdateCard() }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("YOUR CREATOR SPACE", color = Color(0xFFB7F36B), fontSize = 10.sp, letterSpacing = 2.sp, fontWeight = FontWeight.Bold)
                Text("Ready when\\nyou are.", fontSize = 36.sp, lineHeight = 40.sp, fontWeight = FontWeight.ExtraBold)
                Text("Your studio, channel and creator tools — together.", color = Color(0xFF9AA3B2), fontSize = 13.sp)
            }
        }
        item {
            Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp)).background(Brush.linearGradient(listOf(Color(0xFF25351C), Color(0xFF142A2B), Color(0xFF171D2A)))).padding(20.dp)) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("LIVE STUDIO", color = Color(0xFFB7F36B), fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.5.sp)
                        Spacer(Modifier.weight(1f))
                        Icon(Icons.Rounded.GraphicEq, null, tint = Color(0xFFB7F36B))
                    }
                    Text("Make your next\\nstream count.", fontSize = 26.sp, lineHeight = 30.sp, fontWeight = FontWeight.Bold)
                    Text("Prepare your screen, audio and stream setup.", color = Color(0xFFC2C9D3), fontSize = 12.sp)
                    Button(onClick = onOpenStudio, colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)), shape = RoundedCornerShape(14.dp)) {
                        Text("Open studio", fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(8.dp)); Icon(Icons.Rounded.ArrowForward, null)
                    }
                }
            }
        }
        item { SectionTitle("YOUR CONNECTIONS") }
        item {
            ConnectionCard("YouTube", "Connect your channel to STRYVA", Icons.Rounded.PlayCircle, onOpenYouTube)
        }
        item { SectionTitle("CREATOR WORKSPACE") }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                MiniCard("Stream manager", Icons.Rounded.VideoLibrary, Modifier.weight(1f))
                MiniCard("Creator tools", Icons.Rounded.AutoAwesome, Modifier.weight(1f))
            }
        }
        item { Text("STRYVA Android • Beta 0.3.1", color = Color(0xFF657080), fontSize = 10.sp) }
    }
}

@Composable
private fun StudioScreen(onStartCapture: (String) -> Unit, onStopCapture: () -> Unit, onOpenOverlay: () -> Unit) {
    var destinationUrl by remember { mutableStateOf("") }
    var destinationError by remember { mutableStateOf("") }
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp), contentPadding = PaddingValues(bottom = 24.dp)) {
        item { BrandHeader() }
        item { Text("Live Studio", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { Text("Stream your Android screen and microphone to an RTMP/RTMPS destination.", color = Color(0xFF9AA3B2), fontSize = 13.sp) }
        item {
            Box(Modifier.fillMaxWidth().height(190.dp).clip(RoundedCornerShape(24.dp)).background(Color(0xFF171C26)), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.ScreenShare, null, tint = Color(0xFFB7F36B), modifier = Modifier.size(42.dp))
                    Text("Screen broadcast capture", fontWeight = FontWeight.Bold)
                    Text("Android asks permission before sharing your screen.", color = Color(0xFF9AA3B2), fontSize = 11.sp)
                }
            }
        }
        item {
            Text("STREAM DESTINATION", color = Color(0xFFB7F36B), fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 1.4.sp)
            OutlinedTextField(
                value = destinationUrl,
                onValueChange = { destinationUrl = it; destinationError = "" },
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
                label = { Text("RTMPS / RTMP URL + stream key") },
                placeholder = { Text("rtmps://…/your-stream-key") },
                visualTransformation = PasswordVisualTransformation(),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Color(0xFFB7F36B),
                    unfocusedBorderColor = Color(0xFF3A4351),
                    focusedLabelColor = Color(0xFFB7F36B),
                    cursorColor = Color(0xFFB7F36B)
                )
            )
            Text("The destination URL contains a private stream key. It stays in app memory and is not saved to your profile.", color = Color(0xFF929BAA), fontSize = 11.sp, lineHeight = 16.sp)
            if (destinationError.isNotBlank()) Text(destinationError, color = Color(0xFFFF7777), fontSize = 12.sp)
        }
        item {
            Button(
                onClick = {
                    val cleaned = destinationUrl.trim()
                    if (!cleaned.startsWith("rtmps://") && !cleaned.startsWith("rtmp://")) {
                        destinationError = "Paste a complete RTMPS or RTMP destination URL, including the stream key."
                    } else {
                        destinationError = ""
                        onStartCapture(cleaned)
                    }
                },
                modifier = Modifier.fillMaxWidth().height(54.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Rounded.Podcasts, null); Spacer(Modifier.width(10.dp)); Text("Start screen stream", fontWeight = FontWeight.Bold)
            }
        }
        item {
            OutlinedButton(onClick = onStopCapture, modifier = Modifier.fillMaxWidth().height(50.dp), shape = RoundedCornerShape(16.dp)) {
                Icon(Icons.Rounded.StopCircle, null); Spacer(Modifier.width(8.dp)); Text("Stop stream")
            }
        }
        item {
            Button(onClick = onOpenOverlay, modifier = Modifier.fillMaxWidth().height(54.dp), colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF26351A), contentColor = Color(0xFFB7F36B)), shape = RoundedCornerShape(16.dp)) {
                Icon(Icons.Rounded.PictureInPictureAlt, null); Spacer(Modifier.width(10.dp)); Text("Enable floating studio bubble", fontWeight = FontWeight.Bold)
            }
        }
        item { InfoCard("Native encoder", "STRYVA now uses a native Android screen encoder and RTMP/RTMPS transport. YouTube event creation and live-chat sync still require the separate secure YouTube Live connection.") }
    }
}

@Composable
private fun YouTubeScreen() {
    val context = LocalContext.current
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { BrandHeader() }
        item { Text("YouTube hub", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Your YouTube connection", "Manage the connected channel, permissions and live event setup in the STRYVA web workspace. Native Android token sync is not enabled yet, so this app will not display a guessed connected state.") }
        item {
            Button(
                onClick = { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://stryva-web.vercel.app"))) },
                modifier = Modifier.fillMaxWidth().height(54.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)),
                shape = RoundedCornerShape(15.dp)
            ) {
                Icon(Icons.Rounded.OpenInBrowser, null)
                Spacer(Modifier.width(8.dp))
                Text("Open STRYVA YouTube workspace", fontWeight = FontWeight.Bold)
            }
        }
        item { InfoCard("Live chat and official live timer", "YouTube Live Chat API and YouTube's official broadcast state still need native OAuth scopes and secure session sync. The floating timer currently measures the native encoder connection only.") }
    }
}

@Composable
private fun ToolsScreen(onOpenOverlay: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { BrandHeader() }
        item { Text("Creator tools", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Stream checklist", "Check your channel, connection, audio, orientation and network before starting.") }
        item { InfoCard("Stream presets", "Portrait and landscape presets are planned for the next build.") }
        item {
            Button(onClick = onOpenOverlay, modifier = Modifier.fillMaxWidth().height(52.dp), colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)), shape = RoundedCornerShape(14.dp)) {
                Icon(Icons.Rounded.Widgets, null); Spacer(Modifier.width(8.dp)); Text("Launch floating controls", fontWeight = FontWeight.Bold)
            }
        }
        item { InfoCard("Floating controls", "Move the S bubble anywhere. Open the translucent CHAT or TEXT panel, adjust opacity, save comment drafts and place text over other apps. YouTube comment delivery requires the Live Chat API connection.") }
    }
}

@Composable
private fun ProfileScreen() {
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { BrandHeader() }
        item { Text("Your workspace", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Private by default", "Your STRYVA profile and workspace remain private to your signed-in account.") }
        item { InfoCard("Account sync", "Native sign-in and secure session sync will be connected in the next integration milestone.") }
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
            Icon(icon, null, tint = Color(0xFFB7F36B), modifier = Modifier.size(24.dp))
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
    val prefs = remember { context.getSharedPreferences("stryva_updates", android.content.Context.MODE_PRIVATE) }
    var autoDownload by remember { mutableStateOf(prefs.getBoolean("auto_download", false)) }
    var status by remember { mutableStateOf("Updates are checked securely against official STRYVA releases.") }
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
                        status = "Update $latestVersion downloaded. Open STRYVA and tap Install update when you are ready."
                    }
                    android.app.DownloadManager.STATUS_FAILED -> {
                        downloadReady = false
                        status = "Update download failed. Check your connection and retry."
                    }
                    else -> status = "Update is downloading in the background. You can keep using STRYVA."
                }
            }
        }
    }

    suspend fun checkAndMaybeDownload() {
        checking = true
        status = "Checking the latest STRYVA release..."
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
                        .setTitle("STRYVA $latestVersion update")
                        .setDescription("Downloading update in the background")
                        .setMimeType("application/vnd.android.package-archive")
                        .setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        .setAllowedOverMetered(true)
                        .setAllowedOverRoaming(false)
                        .setDestinationInExternalFilesDir(context, android.os.Environment.DIRECTORY_DOWNLOADS, "STRYVA-$latestVersion.apk")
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
                Icon(Icons.Rounded.SystemUpdate, null, tint = Color(0xFFB7F36B))
                Spacer(Modifier.width(8.dp))
                Text("App updates", fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                Text("BETA", color = Color(0xFFB7F36B), fontSize = 10.sp, fontWeight = FontWeight.Bold)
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
                        status = if (it) "Permission saved. STRYVA will check and download future updates in the background; installation always needs your tap."
                            else "Automatic downloads are off. You can check and download updates manually."
                        if (it) scope.launch { checkAndMaybeDownload() }
                    },
                    colors = SwitchDefaults.colors(checkedThumbColor = Color(0xFF14200B), checkedTrackColor = Color(0xFFB7F36B))
                )
            }
            Button(
                onClick = { if (!checking) scope.launch { checkAndMaybeDownload() } },
                modifier = Modifier.fillMaxWidth(),
                enabled = !checking,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)),
                shape = RoundedCornerShape(13.dp)
            ) {
                if (checking) CircularProgressIndicator(Modifier.size(17.dp), strokeWidth = 2.dp, color = Color(0xFF14200B))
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
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)),
                    shape = RoundedCornerShape(13.dp)
                ) {
                    Icon(Icons.Rounded.InstallMobile, null)
                    Spacer(Modifier.width(8.dp))
                    Text("Install update")
                }
                Text("Android will show its installer and ask you to confirm. STRYVA will not install without your approval.", color = Color(0xFF8993A3), fontSize = 10.sp)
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
