package com.toshgate.filebrowser.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import com.toshgate.filebrowser.BuildConfig

@Composable
fun AboutDialog(onDismiss: () -> Unit) {
    val uriHandler = LocalUriHandler.current
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = {
            IconTile(
                Icons.Default.FolderOpen,
                MaterialTheme.colorScheme.primaryContainer,
                MaterialTheme.colorScheme.onPrimaryContainer,
                size = 56.dp,
            )
        },
        title = { Text("File Browser 安卓版") },
        text = {
            Column(
                Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text("版本 ${BuildConfig.VERSION_NAME}，MIT 许可证", style = MaterialTheme.typography.titleSmall)
                Text(
                    "File Browser 服务器客户端。本应用为非官方第三方应用，" +
                        "与 File Browser 项目无关联。",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    "登录凭据仅加密保存在本机，且只发送到你指定的服务器。",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    "安卓机器人图标基于 Google 创作并按知识共享 3.0 署名许可" +
                        "（Creative Commons 3.0 Attribution）使用或修改。",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(
                    "使用 Apache 2.0 许可的开源库：AndroidX 与 Jetpack Compose、" +
                        "Kotlin 与 kotlinx.coroutines、Retrofit、OkHttp、Gson 和 Coil。",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("关闭") } },
        dismissButton = {
            TextButton(onClick = { uriHandler.openUri("https://github.com/filebrowser/filebrowser") }) {
                Text("File Browser 项目")
            }
        },
    )
}
