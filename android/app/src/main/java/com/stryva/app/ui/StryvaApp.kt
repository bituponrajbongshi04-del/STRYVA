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
fun StryvaApp(onStartCapture: () -> Unit) {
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
                Tab.Studio -> StudioScreen(onStartCapture)
                Tab.YouTube -> YouTubeScreen()
                Tab.Tools -> ToolsScreen()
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
                Text("BETA 0.2.0", color = Color(0xFFB7F36B), fontSize = 10.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun HomeScreen(onOpenStudio: () -> Unit, onOpenYouTube: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize().padding(horizontal = 20.dp), contentPadding = PaddingValues(top = 22.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
        item { BrandHeader() }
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
        item { UpdateCard() }
        item { Text("STRYVA Android • Beta 0.2.0", color = Color(0xFF657080), fontSize = 10.sp) }
    }
}

@Composable
private fun StudioScreen(onStartCapture: () -> Unit) {
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp), contentPadding = PaddingValues(bottom = 24.dp)) {
        item { BrandHeader() }
        item { Text("Live Studio", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { Text("Prepare your mobile stream setup.", color = Color(0xFF9AA3B2), fontSize = 13.sp) }
        item {
            Box(Modifier.fillMaxWidth().height(210.dp).clip(RoundedCornerShape(24.dp)).background(Color(0xFF171C26)), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.ScreenShare, null, tint = Color(0xFFB7F36B), modifier = Modifier.size(42.dp))
                    Text("Screen capture preview", fontWeight = FontWeight.Bold)
                    Text("Android will ask permission before capture.", color = Color(0xFF9AA3B2), fontSize = 11.sp)
                }
            }
        }
        item {
            Button(onClick = onStartCapture, modifier = Modifier.fillMaxWidth().height(54.dp), colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFB7F36B), contentColor = Color(0xFF14200B)), shape = RoundedCornerShape(16.dp)) {
                Icon(Icons.Rounded.ScreenShare, null); Spacer(Modifier.width(10.dp)); Text("Request screen capture", fontWeight = FontWeight.Bold)
            }
        }
        item { InfoCard("Capture foundation", "Permission-gated Android MediaProjection service is included. Live encoding and YouTube broadcast are not enabled in this build.") }
    }
}

@Composable
private fun YouTubeScreen() {
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item { BrandHeader() }
        item { Text("YouTube hub", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Connect your channel", "Your STRYVA web account already supports YouTube connection. Native account session sync is the next integration step; this screen does not invent a connected status.") }
        item { Text("Open STRYVA web to manage the secure YouTube connection.", color = Color(0xFF9AA3B2), fontSize = 12.sp) }
    }
}

@Composable
private fun ToolsScreen() {
    LazyColumn(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { BrandHeader() }
        item { Text("Creator tools", fontSize = 30.sp, fontWeight = FontWeight.ExtraBold) }
        item { InfoCard("Stream checklist", "Check your channel, connection, audio, orientation and network before starting.") }
        item { InfoCard("Stream presets", "Portrait and landscape presets are planned for the next build.") }
        item { InfoCard("Overlays", "Mobile overlay controls will be added after the capture and encoder pipeline is stable.") }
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
    var status by remember { mutableStateOf("Updates are checked against official STRYVA GitHub releases.") }
    var releaseUrl by remember { mutableStateOf("https://github.com/bituponrajbongshi04-del/STRYVA/releases") }
    var updateAvailable by remember { mutableStateOf(false) }
    var checking by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    Surface(color = Color(0xFF151A23), shape = RoundedCornerShape(18.dp)) {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.SystemUpdate, null, tint = Color(0xFFB7F36B))
                Spacer(Modifier.width(8.dp))
                Text("App updates", fontWeight = FontWeight.Bold)
            }
            Text(status, color = Color(0xFF9AA3B2), fontSize = 12.sp, lineHeight = 18.sp)
            Button(
                onClick = {
                    if (!checking) scope.launch {
                        checking = true
                        status = "Checking the latest STRYVA beta..."
                        try {
                            val result = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) {
                                val connection = java.net.URL("https://api.github.com/repos/bituponrajbongshi04-del/STRYVA/releases?per_page=10").openConnection() as java.net.HttpURLConnection
                                connection.requestMethod = "GET"
                                connection.connectTimeout = 8000
                                connection.readTimeout = 8000
                                connection.setRequestProperty("Accept", "application/vnd.github+json")
                                try {
                                    val json = org.json.JSONArray(connection.inputStream.bufferedReader().use { it.readText() })
                                    var foundTag = ""
                                    var foundUrl = "https://github.com/bituponrajbongshi04-del/STRYVA/releases"
                                    var apkUrl = ""
                                    for (i in 0 until json.length()) {
                                        val release = json.getJSONObject(i)
                                        if (!release.optBoolean("draft", true)) {
                                            foundTag = release.optString("tag_name")
                                            foundUrl = release.optString("html_url", foundUrl)
                                            val assets = release.optJSONArray("assets") ?: org.json.JSONArray()
                                            for (j in 0 until assets.length()) {
                                                val asset = assets.getJSONObject(j)
                                                if (asset.optString("name").endsWith(".apk", true)) apkUrl = asset.optString("browser_download_url")
                                            }
                                            break
                                        }
                                    }
                                    Triple(foundTag, foundUrl, apkUrl)
                                } finally { connection.disconnect() }
                            }
                            releaseUrl = if (result.third.isNotBlank()) result.third else result.second
                            val current = context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: "0.0.0"
                            updateAvailable = result.first.isNotBlank() && isNewerVersion(result.first, current)
                            status = when {
                                result.first.isBlank() -> "No official release has been published yet. Your beta build remains installed."
                                updateAvailable && result.third.isNotBlank() -> "New release ${result.first} is available. Open the APK download, then confirm installation in Android."
                                updateAvailable -> "Release ${result.first} is available, but its APK asset is not attached yet."
                                else -> "You are using the latest published release (${result.first})."
                            }
                        } catch (_: Exception) {
                            status = "Could not check updates. Please check your internet connection and try again."
                        } finally { checking = false }
                    }
                },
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
            if (updateAvailable) {
                OutlinedButton(
                    onClick = { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(releaseUrl))) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(13.dp),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFB7F36B))
                ) {
                    Icon(Icons.Rounded.Download, null)
                    Spacer(Modifier.width(8.dp))
                    Text("Download update")
                }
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
