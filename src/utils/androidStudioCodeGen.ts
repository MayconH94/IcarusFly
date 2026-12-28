import { GliderSkin, PhysicsConfig } from '../types/game';

export interface AndroidStudioFileEntry {
  id: string;
  filename: string;
  path: string;
  language: 'kotlin' | 'gradle' | 'xml';
  summary: string;
  content: string;
}

export function generateAndroidStudioFiles(
  physics: PhysicsConfig,
  skin: GliderSkin
): AndroidStudioFileEntry[] {
  const buildGradleKts = `plugins {
    id("com.android.application") version "8.7.2"
    id("org.jetbrains.kotlin.android") version "2.0.21"
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21"
}

android {
    namespace = "com.asasdesol.android"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.asasdesol.android"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.11.00"))
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    // Google Play Billing Library v7 para skins premium in-app
    implementation("com.android.billingclient:billing-ktx:7.1.1")
}
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.VIBRATE" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@mipmap/ic_launcher"
        android:label="Asas de Sol"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:hardwareAccelerated="true"
            android:screenOrientation="portrait"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

  const mainActivityKt = `package com.asasdesol.android

import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.asasdesol.android.ui.GameCanvasScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        configureImmersiveGameMode()

        setContent {
            GameCanvasScreen()
        }
    }

    private fun configureImmersiveGameMode() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }

        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
    }
}
`;

  const gameEngineKt = `package com.asasdesol.android.engine

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.random.Random

enum class GamePhase {
    TITLE_MENU,
    PLAYING,
    PAUSED,
    VICTORY,
    GAME_OVER
}

/**
 * Constantes sincronizadas com o simulador Voo de Ícaro.
 */
object GamePhysicsConfig {
    const val BASE_SPEED = ${physics.baseSpeed.toFixed(1)}f
    const val LATERAL_AGILITY = ${physics.lateralAgility.toFixed(1)}f
    const val OBSTACLE_RATE = ${physics.obstacleRate.toFixed(2)}f
    const val DASH_IMPULSE = ${physics.dashImpulse.toFixed(2)}f
    const val DIFFICULTY_RAMP = ${physics.difficultyRamp.toFixed(2)}f
    const val SUN_POINTS_TARGET = 16
    const val DASH_DURATION = 0.42f
    const val DASH_COOLDOWN = 3.20f
    const val COMBO_WINDOW = 2.60f

    const val SKIN_PRIMARY_HEX = ${skin.flutterPrimaryHex}L
    const val SKIN_ACCENT_HEX = ${skin.flutterAccentHex}L
}

data class ObstacleEntity(
    var x: Float,
    var y: Float,
    val width: Float,
    val height: Float,
    var vx: Float,
    val isStorm: Boolean,
    var passed: Boolean = false
)

data class ShardEntity(
    var x: Float,
    var y: Float,
    val radius: Float = 18f,
    val isShield: Boolean = false
)

class AsasDeSolEngine {
    var phase by mutableStateOf(GamePhase.TITLE_MENU)
    var score by mutableIntStateOf(0)
    var bestScore by mutableIntStateOf(0)
    var distanceMeters by mutableIntStateOf(0)
    var shardsCollected by mutableIntStateOf(0)
    var sunTarget by mutableIntStateOf(GamePhysicsConfig.SUN_POINTS_TARGET)
    var combo by mutableIntStateOf(1)
    var hasShield by mutableStateOf(false)

    var playerX by mutableFloatStateOf(0f)
    var playerY by mutableFloatStateOf(0f)
    var targetX by mutableFloatStateOf(0f)
    var bankAngle by mutableFloatStateOf(0f)
    var dashTimer by mutableFloatStateOf(0f)
    var dashCooldown by mutableFloatStateOf(0f)

    val obstacles = mutableStateListOf<ObstacleEntity>()
    val collectibles = mutableStateListOf<ShardEntity>()

    private var viewportW = 1080f
    private var viewportH = 2200f
    private var elapsed = 0f
    private var comboTimer = 0f
    private var invulnTimer = 0f
    private var obstacleAcc = 0f
    private var shardAcc = 0f
    private var shieldAcc = 0f
    private var rawScore = 0f
    private var rawDistance = 0f

    fun updateViewport(width: Float, height: Float) {
        if (width <= 0f || height <= 0f) return
        val wasUninitialized = playerX == 0f
        viewportW = width
        viewportH = height
        playerY = height * 0.76f
        if (wasUninitialized) {
            playerX = width / 2f
            targetX = playerX
        }
    }

    fun startRun() {
        obstacles.clear()
        collectibles.clear()
        elapsed = 0f
        rawScore = 0f
        rawDistance = 0f
        score = 0
        distanceMeters = 0
        shardsCollected = 0
        combo = 1
        comboTimer = 0f
        hasShield = false
        invulnTimer = 0.5f
        dashTimer = 0f
        dashCooldown = 0f
        obstacleAcc = 0f
        shardAcc = 0f
        shieldAcc = 0f
        playerX = viewportW / 2f
        targetX = playerX
        playerY = viewportH * 0.76f
        bankAngle = 0f
        phase = GamePhase.PLAYING
    }

    fun moveTargetBy(deltaX: Float) {
        if (phase != GamePhase.PLAYING) return
        val margin = viewportW * 0.08f
        targetX = (targetX + deltaX).coerceIn(margin, viewportW - margin)
    }

    fun triggerDash(): Boolean {
        if (phase != GamePhase.PLAYING || dashCooldown > 0f || dashTimer > 0f) return false
        dashTimer = GamePhysicsConfig.DASH_DURATION
        dashCooldown = GamePhysicsConfig.DASH_COOLDOWN
        invulnTimer = max(invulnTimer, GamePhysicsConfig.DASH_DURATION + 0.14f)
        return true
    }

    fun step(dtRaw: Float, onHapticHit: () -> Unit) {
        if (phase != GamePhase.PLAYING) return
        val dt = dtRaw.coerceAtMost(0.05f)
        elapsed += dt

        // Escala de velocidade proporcional à densidade de pixels Android
        val pxScale = (viewportH / 700f).coerceAtLeast(1f)
        val ramp = 1f + min(1.15f, (elapsed / 55f) * GamePhysicsConfig.DIFFICULTY_RAMP)
        val dashBoost = if (dashTimer > 0f) GamePhysicsConfig.DASH_IMPULSE else 1f
        val worldSpeed = GamePhysicsConfig.BASE_SPEED * pxScale * ramp * dashBoost

        rawDistance += (worldSpeed / pxScale) * dt / 18f
        rawScore += (worldSpeed / pxScale) * dt * 0.055f * (if (dashTimer > 0f) 1.5f else 1f)
        distanceMeters = rawDistance.toInt()
        score = rawScore.toInt()

        dashTimer = max(0f, dashTimer - dt)
        dashCooldown = max(0f, dashCooldown - dt)
        invulnTimer = max(0f, invulnTimer - dt)

        if (comboTimer > 0f) {
            comboTimer = max(0f, comboTimer - dt)
            if (comboTimer == 0f) combo = 1
        }

        val prevX = playerX
        val lerp = 1f - exp(-GamePhysicsConfig.LATERAL_AGILITY * dt)
        playerX += (targetX - playerX) * lerp
        val vx = (playerX - prevX) / max(dt, 0.001f)
        val desiredBank = ((vx / pxScale) * 0.06f).coerceIn(-24f, 24f)
        bankAngle += (desiredBank - bankAngle) * min(1f, dt * 14f)

        // Geração de obstáculos
        val interval = max(0.36f, 1f / (GamePhysicsConfig.OBSTACLE_RATE * ramp))
        obstacleAcc += dt
        if (obstacleAcc >= interval) {
            obstacleAcc = 0f
            val isStorm = Random.nextFloat() < 0.35f
            val w = (if (isStorm) 76f else 48f) * pxScale
            val h = (if (isStorm) 42f else 56f) * pxScale
            val margin = w / 2f + 16f * pxScale
            val x = margin + Random.nextFloat() * max(10f, viewportW - margin * 2f)
            val drift = if (isStorm) (if (Random.nextBoolean()) 1f else -1f) * 38f * pxScale else 0f
            obstacles.add(ObstacleEntity(x = x, y = -h, width = w, height = h, vx = drift, isStorm = isStorm))
        }

        // Geração de fragmentos solares
        shardAcc += dt
        if (shardAcc >= 1.35f) {
            shardAcc = 0f
            val x = 44f * pxScale + Random.nextFloat() * max(20f, viewportW - 88f * pxScale)
            collectibles.add(ShardEntity(x = x, y = -32f * pxScale, radius = 14f * pxScale))
        }

        // Geração periódica de escudo
        shieldAcc += dt
        if (shieldAcc >= 9.0f && !hasShield) {
            shieldAcc = 0f
            val x = 56f * pxScale + Random.nextFloat() * max(20f, viewportW - 112f * pxScale)
            collectibles.add(ShardEntity(x = x, y = -36f * pxScale, radius = 18f * pxScale, isShield = true))
        }

        // Atualizar coletáveis (pontos de luz até o Sol)
        val collectRadius = 24f * pxScale
        for (i in collectibles.lastIndex downTo 0) {
            val item = collectibles[i]
            item.y += worldSpeed * 0.92f * dt
            if (hypot(item.x - playerX, item.y - playerY) < item.radius + collectRadius) {
                if (item.isShield) {
                    hasShield = true
                    rawScore += 40f
                } else {
                    shardsCollected += 1
                    combo = if (comboTimer > 0f) min(5, combo + 1) else 1
                    comboTimer = GamePhysicsConfig.COMBO_WINDOW
                    rawScore += 20f * combo
                    if (shardsCollected >= sunTarget) {
                        rawScore += 300f
                        score = rawScore.toInt()
                        bestScore = max(bestScore, score)
                        obstacles.clear()
                        collectibles.clear()
                        onHapticHit()
                        phase = GamePhase.VICTORY
                        return
                    }
                }
                collectibles.removeAt(i)
            } else if (item.y > viewportH + 80f) {
                collectibles.removeAt(i)
            }
        }

        // Atualizar obstáculos e colisões
        val hitRadius = 12f * pxScale
        for (i in obstacles.lastIndex downTo 0) {
            val ob = obstacles[i]
            ob.y += worldSpeed * dt
            ob.x += ob.vx * dt
            if (ob.x - ob.width / 2f < 12f || ob.x + ob.width / 2f > viewportW - 12f) {
                ob.vx = -ob.vx
            }

            val halfW = ob.width * 0.42f
            val halfH = ob.height * 0.40f
            val cx = playerX.coerceIn(ob.x - halfW, ob.x + halfW)
            val cy = playerY.coerceIn(ob.y - halfH, ob.y + halfH)

            if (hypot(playerX - cx, playerY - cy) < hitRadius) {
                if (dashTimer > 0f) {
                    rawScore += 35f
                    onHapticHit()
                    obstacles.removeAt(i)
                    continue
                } else if (invulnTimer <= 0f) {
                    if (hasShield) {
                        hasShield = false
                        invulnTimer = 0.95f
                        onHapticHit()
                        obstacles.removeAt(i)
                        continue
                    } else {
                        bestScore = max(bestScore, rawScore.toInt())
                        onHapticHit()
                        phase = GamePhase.GAME_OVER
                        return
                    }
                }
            }

            if (!ob.passed && ob.y - ob.height / 2f > playerY + 12f * pxScale) {
                ob.passed = true
                if (abs(ob.x - playerX) - ob.width / 2f < 32f * pxScale) {
                    rawScore += 25f
                }
            }

            if (ob.y - ob.height > viewportH + 80f) {
                obstacles.removeAt(i)
            }
        }
    }
}
`;

  const gameCanvasScreenKt = `package com.asasdesol.android.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.imageResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.asasdesol.android.R
import com.asasdesol.android.engine.AsasDeSolEngine
import com.asasdesol.android.engine.GamePhase
import com.asasdesol.android.engine.GamePhysicsConfig

@Composable
fun GameCanvasScreen() {
    val engine = remember { AsasDeSolEngine() }
    val haptics = LocalHapticFeedback.current
    val icarusBitmap = ImageBitmap.imageResource(id = R.drawable.icarus_sprite)

    // Loop de simulação 60 FPS sincronizado ao VSync do Android
    LaunchedEffect(engine.phase) {
        if (engine.phase == GamePhase.PLAYING) {
            var lastNanos = withFrameNanos { it }
            while (engine.phase == GamePhase.PLAYING) {
                val now = withFrameNanos { it }
                val dt = (now - lastNanos) / 1_000_000_000f
                lastNanos = now
                engine.step(dt) {
                    haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .onSizeChanged { engine.updateViewport(it.width.toFloat(), it.height.toFloat()) }
            .pointerInput(engine.phase) {
                detectHorizontalDragGestures { change, dragAmount ->
                    change.consume()
                    engine.moveTargetBy(dragAmount)
                }
            }
            .pointerInput(engine.phase) {
                detectTapGestures(
                    onDoubleTap = {
                        if (engine.triggerDash()) {
                            haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        }
                    }
                )
            }
    ) {
        // Canvas nativo Compose (Skia / Impeller GPU)
        Canvas(modifier = Modifier.fillMaxSize()) {
            // 1. Céu crepuscular
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF131A36),
                        Color(0xFF332854),
                        Color(0xFF9A5451),
                        Color(0xFFE89B54)
                    )
                )
            )

            // 1.5. O Sol crescendo no topo conforme Ícaro recolhe pontos
            val sunProgress = (engine.shardsCollected.toFloat() / engine.sunTarget).coerceIn(0f, 1f)
            val sunY = (-30f + sunProgress * 110f) * (size.height / 700f)
            val sunRadius = (26f + sunProgress * 32f) * (size.height / 700f)
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xCCFEF08A), Color(0x44F59E0B), Color.Transparent),
                    center = Offset(size.width / 2f, sunY),
                    radius = sunRadius * 2.5f
                ),
                radius = sunRadius * 2.5f,
                center = Offset(size.width / 2f, sunY)
            )
            drawCircle(
                color = Color(0xFFFDE047),
                radius = sunRadius,
                center = Offset(size.width / 2f, sunY)
            )

            // 2. Pontos de luz solares e escudos
            engine.collectibles.forEach { item ->
                if (item.isShield) {
                    drawCircle(
                        color = Color(0x3338BDF8),
                        radius = item.radius,
                        center = Offset(item.x, item.y)
                    )
                    drawCircle(
                        color = Color(0xFF38BDF8),
                        radius = item.radius,
                        center = Offset(item.x, item.y),
                        style = Stroke(width = 4f)
                    )
                } else {
                    val diamond = Path().apply {
                        moveTo(item.x, item.y - item.radius)
                        lineTo(item.x + item.radius * 0.7f, item.y)
                        lineTo(item.x, item.y + item.radius)
                        lineTo(item.x - item.radius * 0.7f, item.y)
                        close()
                    }
                    drawPath(diamond, color = Color(0xFFFBBF24))
                }
            }

            // 3. Monólitos e nuvens de tempestade
            engine.obstacles.forEach { ob ->
                val hw = ob.width / 2f
                val hh = ob.height / 2f
                val path = Path().apply {
                    moveTo(ob.x, ob.y - hh)
                    lineTo(ob.x + hw, ob.y - hh * 0.35f)
                    lineTo(ob.x + hw * 0.82f, ob.y + hh)
                    lineTo(ob.x - hw * 0.82f, ob.y + hh)
                    lineTo(ob.x - hw, ob.y - hh * 0.35f)
                    close()
                }
                drawPath(path, color = Color(0xFF181E34))
                drawPath(path, color = Color(0xB8FB923C), style = Stroke(width = 3f))
            }

            // 4. Sprite de Ícaro (salve a imagem em app/src/main/res/drawable/icarus_sprite.png)
            if (engine.phase != GamePhase.GAME_OVER && engine.phase != GamePhase.VICTORY) {
                val scale = (size.height / 700f).coerceAtLeast(1f)
                val spriteW = (82f * scale).toInt()
                val spriteH = (74f * scale).toInt()
                rotate(degrees = engine.bankAngle, pivot = Offset(engine.playerX, engine.playerY)) {
                    drawImage(
                        image = icarusBitmap,
                        dstOffset = androidx.compose.ui.unit.IntOffset(
                            (engine.playerX - spriteW / 2f).toInt(),
                            (engine.playerY - spriteH / 2f).toInt()
                        ),
                        dstSize = androidx.compose.ui.unit.IntSize(spriteW, spriteH)
                    )

                    if (engine.hasShield) {
                        drawCircle(
                            color = Color(0xCC38BDF8),
                            radius = 38f * scale,
                            center = Offset(engine.playerX, engine.playerY),
                            style = Stroke(width = 4f)
                        )
                    }
                }
            }
        }

        // HUD durante a partida
        if (engine.phase == GamePhase.PLAYING || engine.phase == GamePhase.PAUSED) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 28.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top
            ) {
                Column {
                    Text(
                        text = engine.score.toString(),
                        color = Color.White,
                        fontSize = 30.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "\${engine.shardsCollected}/\${engine.sunTarget} até o Sol · \${engine.combo}x",
                        color = Color(0xFFFDE68A),
                        fontSize = 13.sp
                    )
                }

                FilledIconButton(
                    onClick = {
                        engine.phase = if (engine.phase == GamePhase.PLAYING) {
                            GamePhase.PAUSED
                        } else {
                            GamePhase.PLAYING
                        }
                    },
                    colors = IconButtonDefaults.filledIconButtonColors(
                        containerColor = Color(0xAA0D111A),
                        contentColor = Color.White
                    )
                ) {
                    Icon(
                        imageVector = if (engine.phase == GamePhase.PLAYING) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = "Pausar"
                    )
                }
            }
        }

        // Botão ergonômico de Impulso (polegar direito)
        if (engine.phase == GamePhase.PLAYING) {
            val dashReady = engine.dashCooldown <= 0.01f
            FilledIconButton(
                onClick = {
                    if (engine.triggerDash()) {
                        haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    }
                },
                enabled = dashReady,
                shape = CircleShape,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(24.dp)
                    .size(60.dp),
                colors = IconButtonDefaults.filledIconButtonColors(
                    containerColor = if (dashReady) Color(0xFFF59E0B) else Color(0xAA0D111A),
                    contentColor = if (dashReady) Color(0xFF0D111A) else Color(0xFF94A3B8)
                )
            ) {
                Icon(Icons.Rounded.Bolt, contentDescription = "Impulso Solar")
            }
        }

        // Tela Inicial / Vitória no Sol / Fim de Jogo
        if (engine.phase == GamePhase.TITLE_MENU || engine.phase == GamePhase.VICTORY || engine.phase == GamePhase.GAME_OVER) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0xC80D111A))
                    .padding(28.dp)
            ) {
                Column(
                    modifier = Modifier.align(Alignment.Center),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = when (engine.phase) {
                            GamePhase.TITLE_MENU -> "Voo de Ícaro"
                            GamePhase.VICTORY -> "Ícaro Chegou ao Sol!"
                            else -> "Queda de Ícaro"
                        },
                        color = Color.White,
                        fontSize = 32.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = when (engine.phase) {
                            GamePhase.TITLE_MENU -> "Recolha \${engine.sunTarget} pontos de luz para chegar ao Sol"
                            GamePhase.VICTORY -> "Ascensão concluída! Pontos: \${engine.score}"
                            else -> "Pontos: \${engine.score} · \${engine.shardsCollected}/\${engine.sunTarget} até o Sol"
                        },
                        color = Color(0xFFCBD5E1),
                        fontSize = 14.sp
                    )
                }

                Button(
                    onClick = { engine.startRun() },
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .height(54.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFF59E0B),
                        contentColor = Color(0xFF0D111A)
                    )
                ) {
                    Text(
                        text = if (engine.phase == GamePhase.TITLE_MENU) "Iniciar Voo" else "Voar Novamente",
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp
                    )
                }
            }
        }
    }
}
`;

  const billingManagerKt = `package com.asasdesol.android.billing

import android.app.Activity
import android.content.Context
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Gerenciador de compras In-App (Google Play Billing v7) para skins premium de Ícaro.
 * Cadastre os 3 SKUs abaixo no Google Play Console > Monetização > Produtos no app.
 */
object IcarusSkinSkus {
    const val PHOENIX = "sku_icarus_phoenix"   // Ícaro Fênix — R$ 4,90
    const val ASTRAL = "sku_icarus_astral"     // Ícaro Astral — R$ 7,90
    const val HELIOS = "sku_icarus_helios"     // Ícaro Divino (Hélio) — R$ 12,90

    val ALL = listOf(PHOENIX, ASTRAL, HELIOS)
}

class BillingManager(context: Context) : PurchasesUpdatedListener {

    private val _products = MutableStateFlow<Map<String, ProductDetails>>(emptyMap())
    val products: StateFlow<Map<String, ProductDetails>> = _products.asStateFlow()

    private val _ownedSkus = MutableStateFlow<Set<String>>(emptySet())
    val ownedSkus: StateFlow<Set<String>> = _ownedSkus.asStateFlow()

    private val billingClient: BillingClient = BillingClient.newBuilder(context)
        .setListener(this)
        .enablePendingPurchases()
        .build()

    fun startConnection() {
        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    querySkinProducts()
                    restoreOwnedSkins()
                }
            }

            override fun onBillingServiceDisconnected() {
                // Tenta reconectar automaticamente na próxima ação da loja
            }
        })
    }

    private fun querySkinProducts() {
        val productList = IcarusSkinSkus.ALL.map { sku ->
            QueryProductDetailsParams.Product.newBuilder()
                .setProductId(sku)
                .setProductType(BillingClient.ProductType.INAPP)
                .build()
        }
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(productList)
            .build()

        billingClient.queryProductDetailsAsync(params) { result, detailsList ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                _products.value = detailsList.associateBy { it.productId }
            }
        }
    }

    fun launchSkinPurchase(activity: Activity, skuId: String): Boolean {
        val details = _products.value[skuId] ?: return false
        val productParams = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(details)
            .build()

        val flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(productParams))
            .build()

        val response = billingClient.launchBillingFlow(activity, flowParams)
        return response.responseCode == BillingClient.BillingResponseCode.OK
    }

    fun restoreOwnedSkins() {
        val params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build()

        billingClient.queryPurchasesAsync(params) { result, purchases ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                purchases.forEach { handlePurchase(it) }
            }
        }
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: List<Purchase>?) {
        if (result.responseCode == BillingClient.BillingResponseCode.OK && purchases != null) {
            purchases.forEach { handlePurchase(it) }
        }
    }

    private fun handlePurchase(purchase: Purchase) {
        if (purchase.purchaseState != Purchase.PurchaseState.PURCHASED) return

        // Desbloqueia as skins localmente assim que confirmadas pelo Google Play
        _ownedSkus.value = _ownedSkus.value + purchase.products

        // Obrigatório: confirmar (acknowledge) em até 3 dias para evitar reembolso automático
        if (!purchase.isAcknowledged) {
            val ackParams = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.purchaseToken)
                .build()
            billingClient.acknowledgePurchase(ackParams) { /* validado */ }
        }
    }

    fun endConnection() {
        billingClient.endConnection()
    }
}
`;

  return [
    {
      id: 'as_gradle',
      filename: 'build.gradle.kts',
      path: 'app/build.gradle.kts',
      language: 'gradle',
      summary: 'AGP 8.7, Kotlin 2.0, Jetpack Compose BOM, Android SDK 35 e Play Billing v7',
      content: buildGradleKts,
    },
    {
      id: 'as_manifest',
      filename: 'AndroidManifest.xml',
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      summary: 'Retrato fixo, aceleração de GPU e permissão de vibração',
      content: manifestXml,
    },
    {
      id: 'as_main',
      filename: 'MainActivity.kt',
      path: 'app/src/main/java/com/asasdesol/android/MainActivity.kt',
      language: 'kotlin',
      summary: 'Activity edge-to-edge com tela cheia imersiva e suporte a notch',
      content: mainActivityKt,
    },
    {
      id: 'as_engine',
      filename: 'AsasDeSolEngine.kt',
      path: 'app/src/main/java/com/asasdesol/android/engine/AsasDeSolEngine.kt',
      language: 'kotlin',
      summary: 'Engine 60 FPS em Kotlin puro com física sincronizada e colisões',
      content: gameEngineKt,
    },
    {
      id: 'as_screen',
      filename: 'GameCanvasScreen.kt',
      path: 'app/src/main/java/com/asasdesol/android/ui/GameCanvasScreen.kt',
      language: 'kotlin',
      summary: 'Canvas Compose, gestos touch, vibração háptica e HUD Material 3',
      content: gameCanvasScreenKt,
    },
    {
      id: 'as_billing',
      filename: 'BillingManager.kt',
      path: 'app/src/main/java/com/asasdesol/android/billing/BillingManager.kt',
      language: 'kotlin',
      summary: 'Google Play Billing Library v7 para venda das skins premium (Fênix, Astral e Hélio)',
      content: billingManagerKt,
    },
  ];
}

export function buildAndroidStudioBundleText(
  physics: PhysicsConfig,
  skin: GliderSkin
): string {
  const files = generateAndroidStudioFiles(physics, skin);
  return files
    .map(
      (f) =>
        `/* =====================================================================\n   ANDROID STUDIO FILE: ${f.path}\n   ===================================================================== */\n\n${f.content}`
    )
    .join('\n\n');
}
