import { GliderSkin, PhysicsConfig } from '../types/game';

export interface FlutterFileEntry {
  id: string;
  filename: string;
  path: string;
  language: 'yaml' | 'dart' | 'xml' | 'gradle' | 'kotlin';
  summary: string;
  content: string;
}

export function generateFlutterFiles(
  physics: PhysicsConfig,
  skin: GliderSkin
): FlutterFileEntry[] {
  const pubspecYaml = `name: asas_de_sol
description: Protótipo mobile arcade 2D construído com Flutter e Flame Engine.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  flame: ^1.21.0
  shared_preferences: ^2.3.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
`;

  const mainDart = `import 'package:flame/game.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'game/asas_de_sol_game.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
  ]);
  await SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  runApp(const AsasDeSolApp());
}

class AsasDeSolApp extends StatelessWidget {
  const AsasDeSolApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Asas de Sol',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true).copyWith(
        scaffoldBackgroundColor: const Color(0xFF0D111A),
        colorScheme: const ColorScheme.dark(
          primary: Color(${skin.flutterPrimaryHex}),
          secondary: Color(0xFF38BDF8),
        ),
      ),
      home: const GameScreen(),
    );
  }
}

class GameScreen extends StatefulWidget {
  const GameScreen({super.key});

  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> {
  late final AsasDeSolGame _game;

  @override
  void initState() {
    super.initState();
    _game = AsasDeSolGame();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: GameWidget<AsasDeSolGame>(
          game: _game,
          initialActiveOverlays: const ['title'],
          overlayBuilderMap: {
            'title': (_, game) => _TitleOverlay(game: game),
            'hud': (_, game) => _HudOverlay(game: game),
            'gameOver': (_, game) => _GameOverOverlay(game: game),
          },
        ),
      ),
    );
  }
}

class _TitleOverlay extends StatelessWidget {
  const _TitleOverlay({required this.game});
  final AsasDeSolGame game;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      alignment: Alignment.bottomCenter,
      child: SizedBox(
        width: double.infinity,
        height: 52,
        child: FilledButton(
          onPressed: game.startRun,
          style: FilledButton.styleFrom(
            backgroundColor: const Color(${skin.flutterPrimaryHex}),
            foregroundColor: const Color(0xFF0D111A),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
          child: const Text(
            'Iniciar Jogo',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
        ),
      ),
    );
  }
}

class _HudOverlay extends StatelessWidget {
  const _HudOverlay({required this.game});
  final AsasDeSolGame game;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ValueListenableBuilder<int>(
            valueListenable: game.scoreNotifier,
            builder: (_, score, __) => Text(
              '\$score',
              style: const TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.bold,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
          ),
          IconButton.filledTonal(
            onPressed: game.triggerDash,
            icon: const Icon(Icons.bolt_rounded),
            tooltip: 'Impulso Solar',
          ),
        ],
      ),
    );
  }
}

class _GameOverOverlay extends StatelessWidget {
  const _GameOverOverlay({required this.game});
  final AsasDeSolGame game;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: const Color(0xD90D111A),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text('Fim de Voo', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12),
            Text(
              '\${game.scoreNotifier.value} pts',
              style: const TextStyle(fontSize: 36, color: Color(0xFFF59E0B)),
            ),
            const SizedBox(height: 24),
            FilledButton(
              onPressed: game.startRun,
              child: const Text('Jogar Novamente'),
            ),
          ],
        ),
      ),
    );
  }
}
`;

  const gameDart = `import 'dart:math';
import 'package:flame/events.dart';
import 'package:flame/game.dart';
import 'package:flutter/foundation.dart';
import '../components/glider_player.dart';
import '../components/obstacle_spawner.dart';

/// Parâmetros sincronizados em tempo real pelo estúdio Asas de Sol.
class GamePhysicsConfig {
  static const double baseSpeed = ${physics.baseSpeed.toFixed(1)};
  static const double lateralAgility = ${physics.lateralAgility.toFixed(1)};
  static const double obstacleRate = ${physics.obstacleRate.toFixed(2)};
  static const double dashImpulse = ${physics.dashImpulse.toFixed(2)};
  static const double difficultyRamp = ${physics.difficultyRamp.toFixed(2)};
}

class AsasDeSolGame extends FlameGame
    with HasCollisionDetection, PanDetector, DoubleTapDetector {
  final ValueNotifier<int> scoreNotifier = ValueNotifier<int>(0);
  final ValueNotifier<int> shardsNotifier = ValueNotifier<int>(0);

  late GliderPlayer player;
  late ObstacleSpawner spawner;

  double elapsedSeconds = 0;
  double currentWorldSpeed = GamePhysicsConfig.baseSpeed;
  double dashRemaining = 0;
  double dashCooldown = 0;
  bool isRunning = false;

  @override
  Future<void> onLoad() async {
    player = GliderPlayer(
      primaryHex: ${skin.flutterPrimaryHex},
      accentHex: ${skin.flutterAccentHex},
    );
    spawner = ObstacleSpawner();
    addAll([player, spawner]);
  }

  void startRun() {
    elapsedSeconds = 0;
    dashRemaining = 0;
    dashCooldown = 0;
    scoreNotifier.value = 0;
    shardsNotifier.value = 0;
    spawner.clearAll();
    player.resetToCenter(size);

    isRunning = true;
    overlays.removeAll(['title', 'gameOver']);
    overlays.add('hud');
  }

  void triggerDash() {
    if (!isRunning || dashCooldown > 0) return;
    dashRemaining = 0.42;
    dashCooldown = 3.2;
  }

  void endRun() {
    if (!isRunning) return;
    isRunning = false;
    overlays.remove('hud');
    overlays.add('gameOver');
  }

  @override
  void onPanUpdate(DragUpdateInfo info) {
    if (!isRunning) return;
    player.targetX = (player.targetX + info.delta.global.x)
        .clamp(28.0, size.x - 28.0);
  }

  @override
  void onDoubleTap() => triggerDash();

  @override
  void update(double dt) {
    super.update(dt);
    if (!isRunning) return;

    elapsedSeconds += dt;
    dashRemaining = max(0, dashRemaining - dt);
    dashCooldown = max(0, dashCooldown - dt);

    final ramp = 1 + min(1.15, (elapsedSeconds / 55) * GamePhysicsConfig.difficultyRamp);
    final dashFactor = dashRemaining > 0 ? GamePhysicsConfig.dashImpulse : 1.0;
    currentWorldSpeed = GamePhysicsConfig.baseSpeed * ramp * dashFactor;

    scoreNotifier.value += (currentWorldSpeed * dt * 0.055).round();
  }
}
`;

  const playerDart = `import 'dart:math';
import 'dart:ui';
import 'package:flame/collisions.dart';
import 'package:flame/components.dart';
import '../game/asas_de_sol_game.dart';

class GliderPlayer extends PositionComponent
    with HasGameRef<AsasDeSolGame>, CollisionCallbacks {
  GliderPlayer({
    required this.primaryHex,
    required this.accentHex,
  }) : super(size: Vector2(48, 38), anchor: Anchor.center);

  final int primaryHex;
  final int accentHex;

  double targetX = 0;
  bool hasShield = false;

  late final Paint _wingPaint;
  late final Paint _accentPaint;

  @override
  Future<void> onLoad() async {
    _wingPaint = Paint()..color = Color(primaryHex);
    _accentPaint = Paint()..color = Color(accentHex);

    // Hitbox circular generosa para desvios precisos
    add(CircleHitbox(radius: 12, position: size / 2, anchor: Anchor.center));
    resetToCenter(gameRef.size);
  }

  void resetToCenter(Vector2 viewport) {
    position = Vector2(viewport.x / 2, viewport.y * 0.76);
    targetX = position.x;
    angle = 0;
    hasShield = false;
  }

  @override
  void update(double dt) {
    super.update(dt);
    if (!gameRef.isRunning) return;

    final prevX = position.x;
    final lerp = 1 - exp(-GamePhysicsConfig.lateralAgility * dt);
    position.x += (targetX - position.x) * lerp;

    final vx = (position.x - prevX) / max(dt, 0.001);
    final desiredBank = (vx * 0.00115).clamp(-0.42, 0.42);
    angle += (desiredBank - angle) * min(1.0, dt * 14);
  }

  @override
  void render(Canvas canvas) {
    final cx = size.x / 2;
    final cy = size.y / 2;

    final wings = Path()
      ..moveTo(cx, cy - 20)
      ..lineTo(cx + 23, cy + 14)
      ..lineTo(cx, cy + 8)
      ..lineTo(cx - 23, cy + 14)
      ..close();

    final core = Path()
      ..moveTo(cx, cy - 20)
      ..lineTo(cx + 6, cy + 9)
      ..lineTo(cx, cy + 15)
      ..lineTo(cx - 6, cy + 9)
      ..close();

    canvas.drawPath(wings, _wingPaint);
    canvas.drawPath(core, _accentPaint);
  }
}
`;

  const spawnerDart = `import 'dart:math';
import 'dart:ui';
import 'package:flame/collisions.dart';
import 'package:flame/components.dart';
import '../game/asas_de_sol_game.dart';
import 'glider_player.dart';

class ObstacleSpawner extends Component with HasGameRef<AsasDeSolGame> {
  final Random _rng = Random();
  double _obstacleTimer = 0;
  double _shardTimer = 0;

  void clearAll() {
    children.whereType<PositionComponent>().forEach((c) => c.removeFromParent());
    _obstacleTimer = 0;
    _shardTimer = 0;
  }

  @override
  void update(double dt) {
    super.update(dt);
    if (!gameRef.isRunning) return;

    final interval = max(0.36, 1.0 / GamePhysicsConfig.obstacleRate);
    _obstacleTimer += dt;
    if (_obstacleTimer >= interval) {
      _obstacleTimer = 0;
      final x = 36 + _rng.nextDouble() * max(20, gameRef.size.x - 72);
      add(MonolithObstacle(position: Vector2(x, -48)));
    }

    _shardTimer += dt;
    if (_shardTimer >= 1.35) {
      _shardTimer = 0;
      final x = 44 + _rng.nextDouble() * max(20, gameRef.size.x - 88);
      add(SolarShard(position: Vector2(x, -32)));
    }
  }
}

class MonolithObstacle extends PositionComponent
    with HasGameRef<AsasDeSolGame>, CollisionCallbacks {
  MonolithObstacle({required super.position})
      : super(size: Vector2(46, 54), anchor: Anchor.center);

  final Paint _bodyPaint = Paint()..color = const Color(0xFF181E34);
  final Paint _rimPaint = Paint()
    ..color = const Color(0xB8FB923C)
    ..style = PaintingStyle.stroke
    ..strokeWidth = 1.6;

  @override
  Future<void> onLoad() async {
    add(RectangleHitbox(size: Vector2(36, 42), position: Vector2(5, 6)));
  }

  @override
  void update(double dt) {
    super.update(dt);
    position.y += gameRef.currentWorldSpeed * dt;
    if (position.y > gameRef.size.y + 60) removeFromParent();
  }

  @override
  void onCollisionStart(Set<Vector2> intersectionPoints, PositionComponent other) {
    super.onCollisionStart(intersectionPoints, other);
    if (other is GliderPlayer) {
      if (gameRef.dashRemaining > 0) {
        gameRef.scoreNotifier.value += 35;
        removeFromParent();
      } else {
        gameRef.endRun();
      }
    }
  }

  @override
  void render(Canvas canvas) {
    final path = Path()
      ..moveTo(size.x / 2, 0)
      ..lineTo(size.x, size.y * 0.32)
      ..lineTo(size.x * 0.85, size.y)
      ..lineTo(size.x * 0.15, size.y)
      ..lineTo(0, size.y * 0.32)
      ..close();
    canvas.drawPath(path, _bodyPaint);
    canvas.drawPath(path, _rimPaint);
  }
}

class SolarShard extends PositionComponent
    with HasGameRef<AsasDeSolGame>, CollisionCallbacks {
  SolarShard({required super.position})
      : super(size: Vector2(20, 26), anchor: Anchor.center);

  final Paint _paint = Paint()..color = const Color(0xFFFBBF24);

  @override
  Future<void> onLoad() async {
    add(CircleHitbox(radius: 12, position: size / 2, anchor: Anchor.center));
  }

  @override
  void update(double dt) {
    super.update(dt);
    position.y += gameRef.currentWorldSpeed * 0.92 * dt;
    if (position.y > gameRef.size.y + 40) removeFromParent();
  }

  @override
  void onCollisionStart(Set<Vector2> intersectionPoints, PositionComponent other) {
    super.onCollisionStart(intersectionPoints, other);
    if (other is GliderPlayer) {
      gameRef.shardsNotifier.value += 1;
      gameRef.scoreNotifier.value += 20;
      removeFromParent();
    }
  }

  @override
  void render(Canvas canvas) {
    final diamond = Path()
      ..moveTo(size.x / 2, 0)
      ..lineTo(size.x, size.y / 2)
      ..lineTo(size.x / 2, size.y)
      ..lineTo(0, size.y / 2)
      ..close();
    canvas.drawPath(diamond, _paint);
  }
}
`;

  const androidManifestXml = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.VIBRATE" />

    <application
        android:label="Asas de Sol"
        android:name="\${applicationName}"
        android:icon="@mipmap/ic_launcher"
        android:hardwareAccelerated="true">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:screenOrientation="portrait"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">

            <meta-data
                android:name="io.flutter.embedding.android.NormalTheme"
                android:resource="@style/NormalTheme" />

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
    </application>
</manifest>
`;

  const buildGradleKts = `plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
}

android {
    namespace = "com.asasdesol.game"
    compileSdk = 35

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        applicationId = "com.asasdesol.game"
        minSdk = 23
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

flutter {
    source = "../.."
}
`;

  const mainActivityKt = `package com.asasdesol.game

import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Modo tela cheia imersiva e suporte a recorte de câmera (notch)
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

  return [
    {
      id: 'pubspec',
      filename: 'pubspec.yaml',
      path: 'pubspec.yaml',
      language: 'yaml',
      summary: 'Dependências Flame 1.21 e SharedPreferences',
      content: pubspecYaml,
    },
    {
      id: 'main',
      filename: 'main.dart',
      path: 'lib/main.dart',
      language: 'dart',
      summary: 'App Material 3, modo imersivo Android e GameWidget',
      content: mainDart,
    },
    {
      id: 'game',
      filename: 'asas_de_sol_game.dart',
      path: 'lib/game/asas_de_sol_game.dart',
      language: 'dart',
      summary: 'Loop FlameGame, física sincronizada e gestos touch',
      content: gameDart,
    },
    {
      id: 'player',
      filename: 'glider_player.dart',
      path: 'lib/components/glider_player.dart',
      language: 'dart',
      summary: 'Componente do planador, inclinação lateral e Canvas',
      content: playerDart,
    },
    {
      id: 'spawner',
      filename: 'obstacle_spawner.dart',
      path: 'lib/components/obstacle_spawner.dart',
      language: 'dart',
      summary: 'Gerador de monólitos, fragmentos e colisões',
      content: spawnerDart,
    },
    {
      id: 'android_manifest',
      filename: 'AndroidManifest.xml',
      path: 'android/app/src/main/AndroidManifest.xml',
      language: 'xml',
      summary: 'Orientação retrato fixa, aceleração GPU e vibração Android',
      content: androidManifestXml,
    },
    {
      id: 'android_gradle',
      filename: 'build.gradle.kts',
      path: 'android/app/build.gradle.kts',
      language: 'gradle',
      summary: 'Android SDK 35, minSdk 23 e otimização de build release',
      content: buildGradleKts,
    },
    {
      id: 'android_activity',
      filename: 'MainActivity.kt',
      path: 'android/app/src/main/kotlin/com/asasdesol/game/MainActivity.kt',
      language: 'kotlin',
      summary: 'Tela cheia imersiva (edge-to-edge) com suporte a notch',
      content: mainActivityKt,
    },
  ];
}

export function buildExportBundleText(physics: PhysicsConfig, skin: GliderSkin): string {
  const files = generateFlutterFiles(physics, skin);
  return files
    .map(
      (f) =>
        `/* =====================================================================\n   ARQUIVO: ${f.path}\n   ===================================================================== */\n\n${f.content}`
    )
    .join('\n\n');
}
