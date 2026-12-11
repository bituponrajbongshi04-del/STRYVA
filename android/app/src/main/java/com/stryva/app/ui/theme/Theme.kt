package com.stryva.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val StryvaColors = darkColorScheme(
    primary = Color(0xFFB7F36B),
    onPrimary = Color(0xFF17220C),
    secondary = Color(0xFF7BD8C7),
    background = Color(0xFF090B10),
    surface = Color(0xFF12151D),
    surfaceVariant = Color(0xFF1B202B),
    onBackground = Color(0xFFF5F7FA),
    onSurface = Color(0xFFF5F7FA)
)

@Composable
fun StryvaTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = StryvaColors, content = content)
}
