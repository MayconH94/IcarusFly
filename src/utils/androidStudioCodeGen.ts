import { GLIDER_SKINS, GliderSkin, PhysicsConfig } from '../types/game';
import { loadProcessedIcarusSprite } from './icarusSprite';
import { buildZipBlob, ZipInputFile } from './zipBuilder';

export interface AndroidStudioFileEntry {
  id: string;
  filename: string;
  path: string;
  language: 'kotlin' | 'gradle' | 'xml' | 'text';
  summary: string;
  content: string;
}

const OLYMPUS_BACKDROP_SRC = '/src/assets/images/olympus_sky_backdrop_1798486816689.jpg';

export function generateAndroidStudioFiles(
  physics: PhysicsConfig,
  skin: GliderSkin
): AndroidStudioFileEntry[] {
  const settingsGradleKts = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "AsasDeSol"
include(":app")
`;

  const rootBuildGradleKts = `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const appBuildGradleKts = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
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
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    // Google Play Billing Library v7 para venda das skins premium
    implementation("com.android.billingclient:billing-ktx:7.1.1")
}
`;

  const proguardRules = `# Mantém classes do Google Play Billing Library v7 em builds release (.aab)
-keep class com.android.vending.billing.** { *; }
-keep class com.android.billingclient.api.** { *; }
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="com.android.vending.BILLING" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:label="Asas de Sol"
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

  const skinCatalogLines = GLIDER_SKINS.map(
    (s) =>
      `        SkinItem(\n` +
      `            id = "${s.id}",\n` +
      `            name = "${s.name}",\n` +
      `            subtitle = "${s.subtitle}",\n` +
      `            vfxLabel = "${s.vfxLabel}",\n` +
      `            isPremium = ${s.tier === 'premium'},\n` +
      `            shardCost = ${s.cost},\n` +
      `            fallbackPriceBrl = "${s.priceBrl ?? ''}",\n` +
      `            skuId = ${s.skuId ? `"${s.skuId}"` : 'null'},\n` +
      `            primaryHex = ${s.flutterPrimaryHex}L,\n` +
      `            accentHex = ${s.flutterAccentHex}L\n` +
      `        )`
  ).join(',\n');

  const playerPrefsStoreKt = `package com.asasdesol.android.data

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class SkinItem(
    val id: String,
    val name: String,
    val subtitle: String,
    val vfxLabel: String,
    val isPremium: Boolean,
    val shardCost: Int,
    val fallbackPriceBrl: String,
    val skuId: String?,
    val primaryHex: Long,
    val accentHex: Long
)

object SkinCatalog {
    val ALL: List<SkinItem> = listOf(
${skinCatalogLines}
    )

    fun byId(id: String): SkinItem = ALL.firstOrNull { it.id == id } ?: ALL.first()
    fun bySku(skuId: String): SkinItem? = ALL.firstOrNull { it.skuId == skuId }
}

data class PlayerSaveState(
    val bestScore: Int = 0,
    val totalShards: Int = 15,
    val gamesPlayed: Int = 0,
    val unlockedSkinIds: Set<String> = setOf("origami_sol"),
    val selectedSkinId: String = "${skin.id}",
    val soundEnabled: Boolean = true
)

/**
 * Persistência local em SharedPreferences para recorde, fragmentos e skins desbloqueadas.
 */
class PlayerPrefsStore(context: Context) {

    private val prefs = context.getSharedPreferences("asas_de_sol_save_v1", Context.MODE_PRIVATE)

    private val _state = MutableStateFlow(readState())
    val state: StateFlow<PlayerSaveState> = _state.asStateFlow()

    private fun readState(): PlayerSaveState {
        val unlocked = prefs.getStringSet("unlocked_skins", setOf("origami_sol"))
            ?.toMutableSet()
            ?.apply { add("origami_sol") }
            ?: setOf("origami_sol")

        val savedSkin = prefs.getString("selected_skin", "${skin.id}") ?: "origami_sol"
        val safeSkin = if (unlocked.contains(savedSkin)) savedSkin else "origami_sol"

        return PlayerSaveState(
            bestScore = prefs.getInt("best_score", 0),
            totalShards = prefs.getInt("total_shards", 15),
            gamesPlayed = prefs.getInt("games_played", 0),
            unlockedSkinIds = unlocked,
            selectedSkinId = safeSkin,
            soundEnabled = prefs.getBoolean("sound_enabled", true)
        )
    }

    private fun commit(next: PlayerSaveState) {
        _state.value = next
        prefs.edit()
            .putInt("best_score", next.bestScore)
            .putInt("total_shards", next.totalShards)
            .putInt("games_played", next.gamesPlayed)
            .putStringSet("unlocked_skins", next.unlockedSkinIds)
            .putString("selected_skin", next.selectedSkinId)
            .putBoolean("sound_enabled", next.soundEnabled)
            .apply()
    }

    fun recordRun(score: Int, shardsEarned: Int, reachedSun: Boolean) {
        val curr = _state.value
        val sunBonus = if (reachedSun) 15 else 0
        commit(
            curr.copy(
                bestScore = maxOf(curr.bestScore, score),
                totalShards = curr.totalShards + shardsEarned + sunBonus,
                gamesPlayed = curr.gamesPlayed + 1
            )
        )
    }

    fun toggleSound(): Boolean {
        val nextEnabled = !_state.value.soundEnabled
        commit(_state.value.copy(soundEnabled = nextEnabled))
        return nextEnabled
    }

    fun selectSkin(skinId: String) {
        val curr = _state.value
        if (!curr.unlockedSkinIds.contains(skinId)) return
        commit(curr.copy(selectedSkinId = skinId))
    }

    fun unlockFreeSkin(skinItem: SkinItem): Boolean {
        val curr = _state.value
        if (skinItem.isPremium || curr.unlockedSkinIds.contains(skinItem.id)) return false
        if (curr.totalShards < skinItem.shardCost) return false
        commit(
            curr.copy(
                totalShards = curr.totalShards - skinItem.shardCost,
                unlockedSkinIds = curr.unlockedSkinIds + skinItem.id,
                selectedSkinId = skinItem.id
            )
        )
        return true
    }

    fun syncPurchasedSkus(ownedSkus: Set<String>) {
        if (ownedSkus.isEmpty()) return
        val curr = _state.value
        val newlyUnlocked = ownedSkus.mapNotNull { SkinCatalog.bySku(it)?.id }.toSet()
        if (newlyUnlocked.isEmpty()) return
        val merged = curr.unlockedSkinIds + newlyUnlocked
        if (merged != curr.unlockedSkinIds) {
            val latest = newlyUnlocked.lastOrNull() ?: curr.selectedSkinId
            commit(curr.copy(unlockedSkinIds = merged, selectedSkinId = latest))
        }
    }
}
`;

  const soundEffectsKt = `package com.asasdesol.android.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlin.concurrent.thread
import kotlin.math.PI
import kotlin.math.sin

/**
 * Sintetizador PCM leve em Kotlin puro (dispensa arquivos MP3 externos).
 */
class SoundEffects {
    @Volatile
    var enabled: Boolean = true

    fun playCollect(combo: Int) {
        val base = 520.0 + (combo.coerceAtMost(6) * 70.0)
        playTone(base, base * 1.25, 110, 0.22f)
    }

    fun playDash() {
        playTone(260.0, 740.0, 180, 0.25f)
    }

    fun playShield() {
        playTone(440.0, 880.0, 210, 0.24f)
    }

    fun playHit(shieldBroken: Boolean) {
        if (shieldBroken) {
            playTone(480.0, 180.0, 190, 0.28f)
        } else {
            playTone(210.0, 75.0, 280, 0.34f)
        }
    }

    fun playUnlock() {
        playTone(523.25, 1046.5, 260, 0.26f)
    }

    fun playVictory() {
        playTone(587.33, 1174.66, 380, 0.30f)
    }

    private fun playTone(startHz: Double, endHz: Double, durationMs: Int, volume: Float) {
        if (!enabled) return
        thread(start = true, isDaemon = true) {
            try {
                val sampleRate = 22050
                val count = (sampleRate * durationMs) / 1000
                val buffer = ShortArray(count)
                var phase = 0.0
                for (i in 0 until count) {
                    val t = i.toDouble() / count
                    val freq = startHz + (endHz - startHz) * t
                    phase += 2.0 * PI * freq / sampleRate
                    val envelope = (1.0 - t) * (if (i < 160) i / 160.0 else 1.0)
                    buffer[i] = (sin(phase) * envelope * volume * Short.MAX_VALUE).toInt().toShort()
                }
                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(buffer.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()

                track.write(buffer, 0, buffer.size)
                track.play()
                Thread.sleep(durationMs.toLong() + 40L)
                track.release()
            } catch (_: Throwable) {
                // Ignora falhas de áudio em emuladores sem saída sonora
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
                // Reconecta automaticamente quando o usuário abrir a loja novamente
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

    fun formattedPrice(skuId: String, fallback: String): String {
        return _products.value[skuId]?.oneTimePurchaseOfferDetails?.formattedPrice ?: fallback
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

        _ownedSkus.value = _ownedSkus.value + purchase.products

        if (!purchase.isAcknowledged) {
            val ackParams = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(purchase.purchaseToken)
                .build()
            billingClient.acknowledgePurchase(ackParams) { }
        }
    }

    fun endConnection() {
        billingClient.endConnection()
    }
}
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
import com.asasdesol.android.audio.SoundEffects
import com.asasdesol.android.billing.BillingManager
import com.asasdesol.android.data.PlayerPrefsStore
import com.asasdesol.android.ui.GameCanvasScreen

class MainActivity : ComponentActivity() {

    private lateinit var prefsStore: PlayerPrefsStore
    private lateinit var billingManager: BillingManager
    private lateinit var soundEffects: SoundEffects

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        configureImmersiveGameMode()

        prefsStore = PlayerPrefsStore(applicationContext)
        billingManager = BillingManager(applicationContext)
        soundEffects = SoundEffects().apply {
            enabled = prefsStore.state.value.soundEnabled
        }
        billingManager.startConnection()

        setContent {
            GameCanvasScreen(
                activity = this,
                prefsStore = prefsStore,
                billingManager = billingManager,
                soundEffects = soundEffects
            )
        }
    }

    override fun onResume() {
        super.onResume()
        billingManager.restoreOwnedSkins()
    }

    override fun onDestroy() {
        billingManager.endConnection()
        super.onDestroy()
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

object GamePhysicsConfig {
    const val BASE_SPEED = ${physics.baseSpeed.toFixed(1)}f
    const val LATERAL_AGILITY = ${physics.lateralAgility.toFixed(1)}f
    const val OBSTACLE_RATE = ${physics.obstacleRate.toFixed(2)}f
    const val DASH_IMPULSE = ${physics.dashImpulse.toFixed(2)}f
    const val DIFFICULTY_RAMP = ${physics.difficultyRamp.toFixed(2)}f
    const val DASH_DURATION = 0.42f
    const val DASH_COOLDOWN = 3.20f
    const val COMBO_WINDOW = 2.60f

    fun targetPointsForSunLevel(level: Int): Int = 16 + (level - 1) * 6
}

data class ObstacleEntity(
    var x: Float,
    var y: Float,
    val width: Float,
    val height: Float,
    var vx: Float,
    val isStorm: Boolean,
    val seed: Float = Random.nextFloat() * 100f,
    var passed: Boolean = false
)

data class ShardEntity(
    var x: Float,
    var y: Float,
    val radius: Float = 18f,
    val isShield: Boolean = false,
    var phase: Float = Random.nextFloat() * 6f
)

data class TrailNode(
    val lx: Float,
    var ly: Float,
    val rx: Float,
    var ry: Float,
    var life: Float
)

data class ShockwaveRing(
    val x: Float,
    val y: Float,
    var radius: Float,
    val maxRadius: Float,
    var life: Float,
    val maxLife: Float,
    val colorHex: Long
)

interface EngineCallbacks {
    fun onCollect(combo: Int)
    fun onShieldPickup()
    fun onDash()
    fun onHit(shieldBroken: Boolean)
    fun onRunEnded(score: Int, shards: Int, reachedSun: Boolean)
}

class AsasDeSolEngine {
    var phase by mutableStateOf(GamePhase.TITLE_MENU)
    var score by mutableIntStateOf(0)
    var distanceMeters by mutableIntStateOf(0)
    var shardsCollected by mutableIntStateOf(0)
    var sunLevel by mutableIntStateOf(1)
    var sunTarget by mutableIntStateOf(GamePhysicsConfig.targetPointsForSunLevel(1))
    var combo by mutableIntStateOf(1)
    var hasShield by mutableStateOf(false)
    var elapsed by mutableFloatStateOf(0f)

    var playerX by mutableFloatStateOf(0f)
    var playerY by mutableFloatStateOf(0f)
    var targetX by mutableFloatStateOf(0f)
    var bankAngle by mutableFloatStateOf(0f)
    var dashTimer by mutableFloatStateOf(0f)
    var dashCooldown by mutableFloatStateOf(0f)

    val obstacles = mutableStateListOf<ObstacleEntity>()
    val collectibles = mutableStateListOf<ShardEntity>()
    val trail = mutableStateListOf<TrailNode>()
    val shockwaves = mutableStateListOf<ShockwaveRing>()

    private var viewportW = 1080f
    private var viewportH = 2200f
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

    fun startRun(nextLevel: Int = 1) {
        obstacles.clear()
        collectibles.clear()
        trail.clear()
        shockwaves.clear()
        sunLevel = nextLevel
        sunTarget = GamePhysicsConfig.targetPointsForSunLevel(nextLevel)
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

    fun triggerDash(callbacks: EngineCallbacks): Boolean {
        if (phase != GamePhase.PLAYING || dashCooldown > 0f || dashTimer > 0f) return false
        dashTimer = GamePhysicsConfig.DASH_DURATION
        dashCooldown = GamePhysicsConfig.DASH_COOLDOWN
        invulnTimer = max(invulnTimer, GamePhysicsConfig.DASH_DURATION + 0.14f)
        shockwaves.add(ShockwaveRing(playerX, playerY, 16f, 220f, 0.36f, 0.36f, 0xFFFEF08AL))
        callbacks.onDash()
        return true
    }

    fun step(dtRaw: Float, callbacks: EngineCallbacks) {
        val dt = dtRaw.coerceAtMost(0.05f)
        elapsed += dt
        if (phase != GamePhase.PLAYING) return

        val pxScale = (viewportH / 700f).coerceAtLeast(1f)
        val levelSpeed = 1f + (sunLevel - 1) * 0.1f
        val ramp = (1f + min(1.15f, (elapsed / 55f) * GamePhysicsConfig.DIFFICULTY_RAMP)) * levelSpeed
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

        // Rastros nas pontas das asas
        val wingHalf = 32f * pxScale
        trail.add(TrailNode(playerX - wingHalf, playerY, playerX + wingHalf, playerY, 0.35f))
        if (trail.size > 24) trail.removeAt(0)
        for (i in trail.lastIndex downTo 0) {
            trail[i].ly += worldSpeed * 0.65f * dt
            trail[i].ry += worldSpeed * 0.65f * dt
            trail[i].life -= dt
            if (trail[i].life <= 0f) trail.removeAt(i)
        }

        // Ondas de choque
        for (i in shockwaves.lastIndex downTo 0) {
            val sw = shockwaves[i]
            sw.life -= dt
            val t = 1f - (sw.life / sw.maxLife).coerceIn(0f, 1f)
            sw.radius = 12f + (sw.maxRadius - 12f) * t
            if (sw.life <= 0f) shockwaves.removeAt(i)
        }

        // Geração de obstáculos
        val interval = max(0.36f, 1f / (GamePhysicsConfig.OBSTACLE_RATE * ramp))
        obstacleAcc += dt
        if (obstacleAcc >= interval) {
            obstacleAcc = 0f
            val isStorm = Random.nextFloat() < 0.36f
            val w = (if (isStorm) 76f else 48f) * pxScale
            val h = (if (isStorm) 42f else 56f) * pxScale
            val margin = w / 2f + 16f * pxScale
            val x = margin + Random.nextFloat() * max(10f, viewportW - margin * 2f)
            val drift = if (isStorm) (if (Random.nextBoolean()) 1f else -1f) * 38f * pxScale else 0f
            obstacles.add(ObstacleEntity(x = x, y = -h, width = w, height = h, vx = drift, isStorm = isStorm))
        }

        // Geração de cristais solares
        shardAcc += dt
        if (shardAcc >= 1.25f) {
            shardAcc = 0f
            val x = 44f * pxScale + Random.nextFloat() * max(20f, viewportW - 88f * pxScale)
            collectibles.add(ShardEntity(x = x, y = -32f * pxScale, radius = 14f * pxScale))
        }

        // Geração de escudo
        shieldAcc += dt
        if (shieldAcc >= 9.0f && !hasShield) {
            shieldAcc = 0f
            val x = 56f * pxScale + Random.nextFloat() * max(20f, viewportW - 112f * pxScale)
            collectibles.add(ShardEntity(x = x, y = -36f * pxScale, radius = 18f * pxScale, isShield = true))
        }

        // Coleta de pontos de luz e escudos
        val collectRadius = 26f * pxScale
        for (i in collectibles.lastIndex downTo 0) {
            val item = collectibles[i]
            item.y += worldSpeed * 0.92f * dt
            item.phase += dt * 4.5f
            if (hypot(item.x - playerX, item.y - playerY) < item.radius + collectRadius) {
                if (item.isShield) {
                    hasShield = true
                    rawScore += 40f
                    shockwaves.add(ShockwaveRing(item.x, item.y, 14f, 180f, 0.38f, 0.38f, 0xFF38BDF8L))
                    callbacks.onShieldPickup()
                } else {
                    shardsCollected += 1
                    combo = if (comboTimer > 0f) min(5, combo + 1) else 1
                    comboTimer = GamePhysicsConfig.COMBO_WINDOW
                    rawScore += 20f * combo
                    shockwaves.add(ShockwaveRing(item.x, item.y, 12f, 130f, 0.32f, 0.32f, 0xFFFDE047L))
                    callbacks.onCollect(combo)
                    if (shardsCollected >= sunTarget) {
                        rawScore += 300f * sunLevel
                        score = rawScore.toInt()
                        obstacles.clear()
                        collectibles.clear()
                        phase = GamePhase.VICTORY
                        callbacks.onRunEnded(score, shardsCollected, true)
                        return
                    }
                }
                collectibles.removeAt(i)
            } else if (item.y > viewportH + 80f) {
                collectibles.removeAt(i)
            }
        }

        // Obstáculos e colisões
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
                    shockwaves.add(ShockwaveRing(ob.x, ob.y, 16f, 190f, 0.34f, 0.34f, 0xFFFBBF24L))
                    callbacks.onDash()
                    obstacles.removeAt(i)
                    continue
                } else if (invulnTimer <= 0f) {
                    if (hasShield) {
                        hasShield = false
                        invulnTimer = 0.95f
                        shockwaves.add(ShockwaveRing(playerX, playerY, 18f, 220f, 0.40f, 0.40f, 0xFF38BDF8L))
                        callbacks.onHit(true)
                        obstacles.removeAt(i)
                        continue
                    } else {
                        score = rawScore.toInt()
                        callbacks.onHit(false)
                        phase = GamePhase.GAME_OVER
                        callbacks.onRunEnded(score, shardsCollected, false)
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

  const skinStoreSheetKt = `package com.asasdesol.android.ui

import android.app.Activity
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.asasdesol.android.audio.SoundEffects
import com.asasdesol.android.billing.BillingManager
import com.asasdesol.android.data.PlayerPrefsStore
import com.asasdesol.android.data.SkinCatalog

@Composable
fun SkinStoreSheet(
    activity: Activity,
    prefsStore: PlayerPrefsStore,
    billingManager: BillingManager,
    soundEffects: SoundEffects,
    onClose: () -> Unit
) {
    val saveState by prefsStore.state.collectAsState()
    val products by billingManager.products.collectAsState()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xF20D111A))
            .padding(horizontal = 20.dp, vertical = 28.dp)
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Loja & Asas de Ícaro",
                        color = Color.White,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = "Saldo: \${saveState.totalShards} fragmentos",
                        color = Color(0xFFFBBF24),
                        fontSize = 13.sp
                    )
                }

                IconButton(onClick = onClose) {
                    Icon(Icons.Rounded.Close, contentDescription = "Fechar", tint = Color.White)
                }
            }

            Spacer(Modifier.height(14.dp))

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(SkinCatalog.ALL) { item ->
                    val unlocked = saveState.unlockedSkinIds.contains(item.id)
                    val equipped = saveState.selectedSkinId == item.id
                    val priceLabel = if (item.skuId != null) {
                        products[item.skuId]?.oneTimePurchaseOfferDetails?.formattedPrice
                            ?: item.fallbackPriceBrl
                    } else {
                        "\${item.shardCost} frag."
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (equipped) Color(0xFF1A2338) else Color(0xFF141A26))
                            .border(
                                width = 1.dp,
                                color = if (equipped) Color(0xFFF59E0B) else Color(0xFF232C40),
                                shape = RoundedCornerShape(16.dp)
                            )
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            modifier = Modifier.weight(1f),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(CircleShape)
                                    .background(Color(item.primaryHex))
                            )
                            Spacer(Modifier.size(12.dp))
                            Column {
                                Text(
                                    text = item.name,
                                    color = Color.White,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(
                                    text = "\${item.vfxLabel} · \$priceLabel",
                                    color = Color(0xFF94A3B8),
                                    fontSize = 12.sp
                                )
                            }
                        }

                        if (unlocked) {
                            Button(
                                onClick = { prefsStore.selectSkin(item.id) },
                                enabled = !equipped,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = Color.White,
                                    contentColor = Color(0xFF0D111A)
                                )
                            ) {
                                Text(if (equipped) "Em Uso" else "Equipar", fontSize = 12.sp)
                            }
                        } else if (item.isPremium && item.skuId != null) {
                            Button(
                                onClick = {
                                    billingManager.launchSkinPurchase(activity, item.skuId)
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = Color(0xFF34D399),
                                    contentColor = Color(0xFF0D111A)
                                )
                            ) {
                                Text(priceLabel, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        } else {
                            val canAfford = saveState.totalShards >= item.shardCost
                            Button(
                                onClick = {
                                    if (prefsStore.unlockFreeSkin(item)) {
                                        soundEffects.playUnlock()
                                    }
                                },
                                enabled = canAfford,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = Color(0xFFF59E0B),
                                    contentColor = Color(0xFF0D111A)
                                )
                            ) {
                                Text("Desbloquear", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(10.dp))

            TextButton(
                onClick = { billingManager.restoreOwnedSkins() },
                modifier = Modifier.align(Alignment.CenterHorizontally)
            ) {
                Text(
                    text = "Restaurar compras do Google Play",
                    color = Color(0xFF94A3B8),
                    fontSize = 12.sp
                )
            }
        }
    }
}
`;

  const gameCanvasScreenKt = `package com.asasdesol.android.ui

import android.app.Activity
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
import androidx.compose.material.icons.rounded.ShoppingBag
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.imageResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.asasdesol.android.R
import com.asasdesol.android.audio.SoundEffects
import com.asasdesol.android.billing.BillingManager
import com.asasdesol.android.data.PlayerPrefsStore
import com.asasdesol.android.data.SkinCatalog
import com.asasdesol.android.engine.AsasDeSolEngine
import com.asasdesol.android.engine.EngineCallbacks
import com.asasdesol.android.engine.GamePhase
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun GameCanvasScreen(
    activity: Activity,
    prefsStore: PlayerPrefsStore,
    billingManager: BillingManager,
    soundEffects: SoundEffects
) {
    val engine = remember { AsasDeSolEngine() }
    val haptics = LocalHapticFeedback.current
    val saveState by prefsStore.state.collectAsState()
    val ownedSkus by billingManager.ownedSkus.collectAsState()
    var showStore by remember { mutableStateOf(false) }

    val activeSkin = remember(saveState.selectedSkinId) {
        SkinCatalog.byId(saveState.selectedSkinId)
    }

    val icarusBitmap = ImageBitmap.imageResource(id = R.drawable.icarus_sprite)
    val skyBackdrop = ImageBitmap.imageResource(id = R.drawable.olympus_sky_backdrop)

    LaunchedEffect(ownedSkus) {
        prefsStore.syncPurchasedSkus(ownedSkus)
    }

    val callbacks = remember(prefsStore, soundEffects, haptics) {
        object : EngineCallbacks {
            override fun onCollect(combo: Int) {
                soundEffects.playCollect(combo)
            }
            override fun onShieldPickup() {
                soundEffects.playShield()
            }
            override fun onDash() {
                soundEffects.playDash()
                haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            }
            override fun onHit(shieldBroken: Boolean) {
                soundEffects.playHit(shieldBroken)
                haptics.performHapticFeedback(HapticFeedbackType.LongPress)
            }
            override fun onRunEnded(score: Int, shards: Int, reachedSun: Boolean) {
                if (reachedSun) soundEffects.playVictory()
                prefsStore.recordRun(score, shards, reachedSun)
            }
        }
    }

    LaunchedEffect(engine.phase) {
        var lastNanos = withFrameNanos { it }
        while (true) {
            val now = withFrameNanos { it }
            val dt = (now - lastNanos) / 1_000_000_000f
            lastNanos = now
            engine.step(dt, callbacks)
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .onSizeChanged { engine.updateViewport(it.width.toFloat(), it.height.toFloat()) }
            .pointerInput(engine.phase, showStore) {
                if (!showStore) {
                    detectHorizontalDragGestures { change, dragAmount ->
                        change.consume()
                        engine.moveTargetBy(dragAmount)
                    }
                }
            }
            .pointerInput(engine.phase, showStore) {
                if (!showStore) {
                    detectTapGestures(
                        onDoubleTap = { engine.triggerDash(callbacks) }
                    )
                }
            }
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val scale = (size.height / 700f).coerceAtLeast(1f)
            val sunProgress = (engine.shardsCollected.toFloat() / engine.sunTarget).coerceIn(0f, 1f)

            // 1. Cenário pintado do Monte Olimpo com paralaxe 2.5D
            drawImage(
                image = skyBackdrop,
                dstOffset = IntOffset.Zero,
                dstSize = IntSize(size.width.toInt(), size.height.toInt())
            )
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(Color(0x550D1124), Color(0x1814122A), Color(0x40121022))
                )
            )

            // 2. O Sol no topo com halo dourado
            val sunY = (-24f + sunProgress * 112f) * scale
            val sunRadius = (26f + sunProgress * 30f) * scale
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xEEFFFBEB), Color(0x66FDE047), Color.Transparent),
                    center = Offset(size.width / 2f, sunY),
                    radius = sunRadius * 3f
                ),
                radius = sunRadius * 3f,
                center = Offset(size.width / 2f, sunY),
                blendMode = BlendMode.Plus
            )
            drawCircle(
                color = Color(0xFFFDE047),
                radius = sunRadius,
                center = Offset(size.width / 2f, sunY)
            )

            // 3. Cristais solares facetados e escudos
            engine.collectibles.forEach { item ->
                if (item.isShield) {
                    drawCircle(
                        color = Color(0x4438BDF8),
                        radius = item.radius,
                        center = Offset(item.x, item.y)
                    )
                    drawCircle(
                        color = Color(0xFF7DD3FC),
                        radius = item.radius,
                        center = Offset(item.x, item.y),
                        style = Stroke(width = 4f)
                    )
                } else {
                    val diamond = Path().apply {
                        moveTo(item.x, item.y - item.radius)
                        lineTo(item.x + item.radius * 0.72f, item.y)
                        lineTo(item.x, item.y + item.radius)
                        lineTo(item.x - item.radius * 0.72f, item.y)
                        close()
                    }
                    drawPath(diamond, color = Color(0xFFFDE047))
                }
            }

            // 4. Monólitos chanfrados com runas e nuvens de tempestade com relâmpago
            engine.obstacles.forEach { ob ->
                val hw = ob.width / 2f
                val hh = ob.height / 2f
                if (!ob.isStorm) {
                    val path = Path().apply {
                        moveTo(ob.x, ob.y - hh)
                        lineTo(ob.x + hw, ob.y - hh * 0.35f)
                        lineTo(ob.x + hw * 0.82f, ob.y + hh)
                        lineTo(ob.x - hw * 0.82f, ob.y + hh)
                        lineTo(ob.x - hw, ob.y - hh * 0.35f)
                        close()
                    }
                    drawPath(path, color = Color(0xFF1A203A))
                    drawPath(path, color = Color(0xCCFED7AA), style = Stroke(width = 3f))
                } else {
                    drawCircle(Color(0xFF212442), radius = hh * 0.85f, center = Offset(ob.x - hw * 0.3f, ob.y))
                    drawCircle(Color(0xFF28284B), radius = hh, center = Offset(ob.x, ob.y - hh * 0.2f))
                    drawCircle(Color(0xFF1D2038), radius = hh * 0.82f, center = Offset(ob.x + hw * 0.32f, ob.y))
                    if (sin(engine.elapsed * 8.5f + ob.seed) > 0.85f) {
                        drawLine(
                            color = Color(0xFFFEF08A),
                            start = Offset(ob.x, ob.y + hh * 0.1f),
                            end = Offset(ob.x - 10f, ob.y + hh * 1.1f),
                            strokeWidth = 4f
                        )
                    }
                }
            }

            // 5. Rastros duplos luminosos nas pontas das asas
            val trailColor = Color(activeSkin.primaryHex)
            for (i in 1 until engine.trail.size) {
                val p0 = engine.trail[i - 1]
                val p1 = engine.trail[i]
                val alpha = (p1.life / 0.35f).coerceIn(0f, 1f) * 0.7f
                val stroke = (i.toFloat() / engine.trail.size) * 8f
                drawLine(trailColor.copy(alpha = alpha), Offset(p0.lx, p0.ly), Offset(p1.lx, p1.ly), stroke, StrokeCap.Round)
                drawLine(trailColor.copy(alpha = alpha), Offset(p0.rx, p0.ry), Offset(p1.rx, p1.ry), stroke, StrokeCap.Round)
            }

            // 6. Sprite de Ícaro com aura exclusiva da skin equipada
            if (engine.phase != GamePhase.GAME_OVER && engine.phase != GamePhase.VICTORY) {
                val spriteW = (84f * scale).toInt()
                val spriteH = (76f * scale).toInt()
                val skinTint = if (activeSkin.id == "origami_sol") null else ColorFilter.tint(Color(activeSkin.primaryHex).copy(alpha = 0.25f), BlendMode.SrcAtop)

                rotate(degrees = engine.bankAngle, pivot = Offset(engine.playerX, engine.playerY)) {
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(Color(activeSkin.primaryHex).copy(alpha = 0.45f), Color.Transparent),
                            center = Offset(engine.playerX, engine.playerY),
                            radius = 52f * scale
                        ),
                        radius = 52f * scale,
                        center = Offset(engine.playerX, engine.playerY),
                        blendMode = BlendMode.Plus
                    )
                    drawImage(
                        image = icarusBitmap,
                        dstOffset = IntOffset(
                            (engine.playerX - spriteW / 2f).toInt(),
                            (engine.playerY - spriteH / 2f).toInt()
                        ),
                        dstSize = IntSize(spriteW, spriteH),
                        colorFilter = skinTint
                    )
                    if (engine.hasShield) {
                        drawCircle(
                            color = Color(0xCC38BDF8),
                            radius = 42f * scale,
                            center = Offset(engine.playerX, engine.playerY),
                            style = Stroke(width = 4f)
                        )
                    }
                }
            }

            // 7. Ondas de choque de impacto
            engine.shockwaves.forEach { sw ->
                val a = (sw.life / sw.maxLife).coerceIn(0f, 1f)
                drawCircle(
                    color = Color(sw.colorHex).copy(alpha = a),
                    radius = sw.radius,
                    center = Offset(sw.x, sw.y),
                    style = Stroke(width = 4f * a + 1f)
                )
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
                        text = "\${engine.shardsCollected}/\${engine.sunTarget} · Sol \${engine.sunLevel} · \${engine.combo}x",
                        color = Color(0xFFFDE68A),
                        fontSize = 13.sp
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilledIconButton(
                        onClick = {
                            val enabled = prefsStore.toggleSound()
                            soundEffects.enabled = enabled
                        },
                        colors = IconButtonDefaults.filledIconButtonColors(
                            containerColor = Color(0xAA0D111A),
                            contentColor = Color.White
                        )
                    ) {
                        Icon(
                            imageVector = if (saveState.soundEnabled) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                            contentDescription = "Áudio"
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
        }

        // Botão de Impulso Solar
        if (engine.phase == GamePhase.PLAYING) {
            val dashReady = engine.dashCooldown <= 0.01f
            FilledIconButton(
                onClick = { engine.triggerDash(callbacks) },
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

        // Overlays: Menu Inicial / Vitória / Fim de Jogo
        if (engine.phase == GamePhase.TITLE_MENU || engine.phase == GamePhase.VICTORY || engine.phase == GamePhase.GAME_OVER) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0x990D111A))
                    .padding(28.dp)
            ) {
                Text(
                    text = "Recorde: \${saveState.bestScore} · \${saveState.totalShards} frag.",
                    color = Color(0xFFFDE68A),
                    fontSize = 13.sp,
                    modifier = Modifier.align(Alignment.TopStart)
                )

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
                            GamePhase.TITLE_MENU -> "Guie as asas aladas de Icarus, recolha \${engine.sunTarget} pontos de luz e suba até alcançar o Sol."
                            GamePhase.VICTORY -> "Ascensão concluída! Pontos: \${engine.score}"
                            else -> "Pontos: \${engine.score} · \${engine.shardsCollected}/\${engine.sunTarget}"
                        },
                        color = Color(0xFFE2E8F0),
                        fontSize = 14.sp
                    )
                }

                Column(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Button(
                        onClick = {
                            val nextLevel = if (engine.phase == GamePhase.VICTORY) engine.sunLevel + 1 else 1
                            engine.startRun(nextLevel)
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFFF59E0B),
                            contentColor = Color(0xFF0D111A)
                        )
                    ) {
                        Text(
                            text = when (engine.phase) {
                                GamePhase.TITLE_MENU -> "Iniciar Voo"
                                GamePhase.VICTORY -> "Próximo Sol (Nível \${engine.sunLevel + 1})"
                                else -> "Voar Novamente"
                            },
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp
                        )
                    }

                    OutlinedButton(
                        onClick = { showStore = true },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(
                            Icons.Rounded.ShoppingBag,
                            contentDescription = null,
                            tint = Color.White,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(Modifier.size(8.dp))
                        Text("Loja de Skins", color = Color.White, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }

        if (showStore) {
            SkinStoreSheet(
                activity = activity,
                prefsStore = prefsStore,
                billingManager = billingManager,
                soundEffects = soundEffects,
                onClose = { showStore = false }
            )
        }
    }
}
`;

  const playStoreGuideTxt = `GUIA RÁPIDO PARA PUBLICAR "ASAS DE SOL" NA GOOGLE PLAY STORE
================================================================

1. ABRIR NO ANDROID STUDIO
   - Extraia o arquivo AsasDeSol_AndroidStudio.zip em uma pasta local.
   - No Android Studio (Ladybug ou superior), clique em "Open" e selecione a pasta extraída.
   - Aguarde o Gradle Sync concluir (os sprites icarus_sprite.png e olympus_sky_backdrop.jpg já estão em app/src/main/res/drawable/).

2. TESTAR NO CELULAR OU EMULADOR
   - Conecte um celular Android (Depuração USB) ou inicie um emulador Pixel e clique em Run (▶).

3. CADASTRAR AS SKINS PAGAS NO GOOGLE PLAY CONSOLE
   - Acesse play.google.com/console > Seu app > Monetização > Produtos > Produtos no app.
   - Crie 3 produtos de compra única com estes IDs exatos (já configurados em BillingManager.kt):
       * sku_icarus_phoenix  (Ícaro Fênix — R$ 4,90)
       * sku_icarus_astral   (Ícaro Astral — R$ 7,90)
       * sku_icarus_helios   (Ícaro Divino — R$ 12,90)

4. GERAR O ARQUIVO .AAB ASSINADO PARA A PLAY STORE
   - No Android Studio: Build > Generate Signed App Bundle / APK > Android App Bundle (.aab).
   - Crie sua chave .jks (guarde a senha em local seguro!) e selecione a variante "release".
   - O arquivo final será gerado em: app/release/app-release.aab

5. ENVIAR NA PLAY STORE
   - Faça upload do app-release.aab no Teste Fechado (12 testadores por 14 dias em contas pessoais novas)
     e depois promova para Produção.
`;

  return [
    {
      id: 'as_screen',
      filename: 'GameCanvasScreen.kt',
      path: 'app/src/main/java/com/asasdesol/android/ui/GameCanvasScreen.kt',
      language: 'kotlin',
      summary: 'Canvas Compose com cenário do Olimpo, rastros, ondas de choque, áudio e botão da Loja',
      content: gameCanvasScreenKt,
    },
    {
      id: 'as_store',
      filename: 'SkinStoreSheet.kt',
      path: 'app/src/main/java/com/asasdesol/android/ui/SkinStoreSheet.kt',
      language: 'kotlin',
      summary: 'Tela nativa da Loja em Compose conectada a fragmentos e Google Play Billing v7',
      content: skinStoreSheetKt,
    },
    {
      id: 'as_billing',
      filename: 'BillingManager.kt',
      path: 'app/src/main/java/com/asasdesol/android/billing/BillingManager.kt',
      language: 'kotlin',
      summary: 'Google Play Billing Library v7 (Fênix, Astral e Hélio) com restauração e confirmação',
      content: billingManagerKt,
    },
    {
      id: 'as_prefs',
      filename: 'PlayerPrefsStore.kt',
      path: 'app/src/main/java/com/asasdesol/android/data/PlayerPrefsStore.kt',
      language: 'kotlin',
      summary: 'Persistência local (SharedPreferences) de recorde, fragmentos e skins desbloqueadas',
      content: playerPrefsStoreKt,
    },
    {
      id: 'as_audio',
      filename: 'SoundEffects.kt',
      path: 'app/src/main/java/com/asasdesol/android/audio/SoundEffects.kt',
      language: 'kotlin',
      summary: 'Sintetizador PCM nativo em Kotlin (sem arquivos MP3 externos)',
      content: soundEffectsKt,
    },
    {
      id: 'as_engine',
      filename: 'AsasDeSolEngine.kt',
      path: 'app/src/main/java/com/asasdesol/android/engine/AsasDeSolEngine.kt',
      language: 'kotlin',
      summary: 'Engine 60 FPS sincronizada com física, níveis do Sol, rastros e ondas de choque',
      content: gameEngineKt,
    },
    {
      id: 'as_main',
      filename: 'MainActivity.kt',
      path: 'app/src/main/java/com/asasdesol/android/MainActivity.kt',
      language: 'kotlin',
      summary: 'Activity edge-to-edge integrando PlayerPrefsStore, BillingManager e SoundEffects',
      content: mainActivityKt,
    },
    {
      id: 'as_gradle',
      filename: 'app/build.gradle.kts',
      path: 'app/build.gradle.kts',
      language: 'gradle',
      summary: 'AGP 8.7, Kotlin 2.0, Compose BOM, Coroutines e Play Billing v7 (minSdk 24 / targetSdk 35)',
      content: appBuildGradleKts,
    },
    {
      id: 'as_manifest',
      filename: 'AndroidManifest.xml',
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      summary: 'Permissões de vibração e Billing, retrato fixo e aceleração de GPU',
      content: manifestXml,
    },
    {
      id: 'as_proguard',
      filename: 'proguard-rules.pro',
      path: 'app/proguard-rules.pro',
      language: 'text',
      summary: 'Regras R8/ProGuard para manter o Google Play Billing intacto no build .aab release',
      content: proguardRules,
    },
    {
      id: 'as_settings',
      filename: 'settings.gradle.kts',
      path: 'settings.gradle.kts',
      language: 'gradle',
      summary: 'Configuração raiz do projeto Gradle para abrir direto no Android Studio',
      content: settingsGradleKts,
    },
    {
      id: 'as_root_gradle',
      filename: 'build.gradle.kts',
      path: 'build.gradle.kts',
      language: 'gradle',
      summary: 'Plugins raiz do Android Gradle Plugin 8.7.2 e Kotlin 2.0.21',
      content: rootBuildGradleKts,
    },
    {
      id: 'as_gradle_props',
      filename: 'gradle.properties',
      path: 'gradle.properties',
      language: 'text',
      summary: 'Flags de memória JVM e AndroidX para compilação rápida',
      content: gradleProperties,
    },
    {
      id: 'as_guide',
      filename: 'PLAY_STORE_GUIA.txt',
      path: 'PLAY_STORE_GUIA.txt',
      language: 'text',
      summary: 'Passo a passo completo para abrir no Android Studio, cadastrar SKUs e gerar o .aab',
      content: playStoreGuideTxt,
    },
  ];
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generates a complete, ready-to-open Android Studio .zip archive including
 * all Kotlin/Gradle files plus the transparent icarus_sprite.png and olympus_sky_backdrop.jpg drawables.
 */
export async function buildAndroidStudioZipBlob(
  physics: PhysicsConfig,
  skin: GliderSkin
): Promise<Blob> {
  const entries = generateAndroidStudioFiles(physics, skin);
  const zipInputs: ZipInputFile[] = entries.map((entry) => ({
    path: `AsasDeSol/${entry.path}`,
    data: entry.content,
  }));

  // Bundle processed transparent Icarus sprite directly into res/drawable/icarus_sprite.png
  try {
    const sprite = await loadProcessedIcarusSprite();
    if (sprite?.dataUrl) {
      zipInputs.push({
        path: 'AsasDeSol/app/src/main/res/drawable/icarus_sprite.png',
        data: dataUrlToBytes(sprite.dataUrl),
      });
    }
  } catch {
    // Skip sprite binary if unavailable
  }

  // Bundle painted Mount Olympus sky backdrop directly into res/drawable/olympus_sky_backdrop.jpg
  try {
    const res = await fetch(OLYMPUS_BACKDROP_SRC);
    if (res.ok) {
      const buf = await res.arrayBuffer();
      zipInputs.push({
        path: 'AsasDeSol/app/src/main/res/drawable/olympus_sky_backdrop.jpg',
        data: new Uint8Array(buf),
      });
    }
  } catch {
    // Skip backdrop binary if unavailable
  }

  return buildZipBlob(zipInputs);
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
