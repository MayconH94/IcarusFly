import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AbilityMedallion,
  ArrowNextIcon,
  CloseCrossIcon,
  DashBoltIcon,
  ForgeEmblemIcon,
  FuryFlameIcon,
  MagnetBadgeIcon,
  PadlockIcon,
  PauseBarsIcon,
  PlayChevronIcon,
  RestartOrbitIcon,
  SealCheckIcon,
  ShieldBadgeIcon,
  SolarDiscIcon,
  SolarVictoryMedallion,
  SolarWingCrest,
  SoundMuteIcon,
  SoundWaveIcon,
  TempleHomeIcon,
  TreasuryIcon,
  WindGustIcon,
  WingCrestIcon,
} from './GameIcons';
import {
  BiomeDef,
  GAME_MODES,
  GameModeId,
  GameState,
  getBiomeForSunLevel,
  GLIDER_SKINS,
  GliderSkin,
  MISSIONS,
  PhysicsConfig,
  PlayerProgress,
  RunSummary,
  UPGRADES,
  UpgradeDef,
} from '../types/game';
import {
  getSkinFilterCss,
  loadProcessedIcarusSprite,
  ProcessedIcarusSprite,
} from '../utils/icarusSprite';
import { soundEngine } from '../utils/sound';

const SKY_BACKDROP_SRC = '/src/assets/images/olympus_sky_backdrop_1798486816689.jpg';

interface Obstacle {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  kind: 'monolith' | 'storm';
  passed: boolean;
  nearMissed: boolean;
  rotation: number;
  seed: number;
}

interface Collectible {
  id: number;
  x: number;
  y: number;
  radius: number;
  kind: 'shard' | 'shield' | 'wind' | 'magnet';
  phase: number;
  collected: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  glow?: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface CloudLayer {
  x: number;
  y: number;
  width: number;
  height: number;
  speedFactor: number;
  alpha: number;
  layer: 'far' | 'near';
}

interface RuinSilhouette {
  side: 'left' | 'right';
  y: number;
  scale: number;
  variant: 0 | 1 | 2;
  speedFactor: number;
}

interface TrailPoint {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  life: number;
}

interface StarMote {
  x: number;
  y: number;
  radius: number;
  phase: number;
  speed: number;
  warm: boolean;
}

interface FeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'feather' | 'star' | 'ember';
}

interface SolarPortal {
  id: number;
  x: number;
  y: number;
  width: number;
  phase: number;
  passed: boolean;
  missed: boolean;
}

interface ZeusBolt {
  id: number;
  x: number;
  width: number;
  warningTimer: number;
  maxWarning: number;
  strikeTimer: number;
  struck: boolean;
  resolved: boolean;
  seed: number;
}

interface HudSnapshot {
  score: number;
  distance: number;
  shards: number;
  sunTarget: number;
  sunLevel: number;
  biomeName: string;
  sunApproach: boolean;
  combo: number;
  comboTimer: number;
  hasShield: boolean;
  magnetActive: boolean;
  feverRatio: number;
  feverActive: boolean;
  nearMissChain: number;
  portalChain: number;
  boreasDir: -1 | 0 | 1;
  dashCooldownRatio: number;
  dashActive: boolean;
}

interface MobileGameCanvasProps {
  gameState: GameState;
  onGameStateChange: (next: GameState) => void;
  modeId: GameModeId;
  onModeChange: (next: GameModeId) => void;
  physics: PhysicsConfig;
  skin: GliderSkin;
  progress: PlayerProgress;
  onToggleSound: () => void;
  onRunFinished: (summary: Omit<RunSummary, 'isNewBest' | 'newlyCompletedMissions'>) => RunSummary;
  onOpenHangar: () => void;
  onSelectSkin: (skinId: string) => void;
  onUnlockSkin: (skin: GliderSkin) => void;
  onBuyUpgrade: (upgrade: UpgradeDef) => void;
}

const DASH_DURATION = 0.42;
const DASH_COOLDOWN = 3.2;
const COMBO_WINDOW = 2.6;
const FEVER_DURATION = 4.8;
const MAGNET_DURATION = 5.5;

function targetPointsForSunLevel(level: number): number {
  return 16 + (level - 1) * 6;
}

export const MobileGameCanvas: React.FC<MobileGameCanvasProps> = ({
  gameState,
  onGameStateChange,
  modeId,
  onModeChange,
  physics,
  skin,
  progress,
  onToggleSound,
  onRunFinished,
  onOpenHangar,
  onSelectSkin,
  onUnlockSkin,
  onBuyUpgrade,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);
  const icarusSpriteRef = useRef<ProcessedIcarusSprite | null>(null);
  const [icarusDataUrl, setIcarusDataUrl] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [sunLevel, setSunLevel] = useState<number>(1);
  const [menuShopOpen, setMenuShopOpen] = useState(false);
  const [menuShopTab, setMenuShopTab] = useState<'skins' | 'upgrades'>('skins');
  const menuShopOpenRef = useRef(false);
  useEffect(() => {
    menuShopOpenRef.current = menuShopOpen;
  }, [menuShopOpen]);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    distance: 0,
    shards: 0,
    sunTarget: targetPointsForSunLevel(1),
    sunLevel: 1,
    biomeName: getBiomeForSunLevel(1, modeId).name,
    sunApproach: false,
    combo: 1,
    comboTimer: 0,
    hasShield: false,
    magnetActive: false,
    feverRatio: 0,
    feverActive: false,
    nearMissChain: 0,
    portalChain: 0,
    boreasDir: 0,
    dashCooldownRatio: 0,
    dashActive: false,
  });

  const gameStateRef = useRef<GameState>(gameState);
  const modeIdRef = useRef<GameModeId>(modeId);
  const physicsRef = useRef<PhysicsConfig>(physics);
  const skinRef = useRef<GliderSkin>(skin);
  const upgradesRef = useRef(progress.upgrades);
  const bestScoreRef = useRef<number>(progress.bestScore);
  const onRunFinishedRef = useRef(onRunFinished);
  const onGameStateChangeRef = useRef(onGameStateChange);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    modeIdRef.current = modeId;
  }, [modeId]);
  useEffect(() => {
    physicsRef.current = physics;
  }, [physics]);
  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);
  useEffect(() => {
    upgradesRef.current = progress.upgrades;
  }, [progress.upgrades]);
  useEffect(() => {
    bestScoreRef.current = progress.bestScore;
  }, [progress.bestScore]);
  useEffect(() => {
    onRunFinishedRef.current = onRunFinished;
  }, [onRunFinished]);
  useEffect(() => {
    onGameStateChangeRef.current = onGameStateChange;
  }, [onGameStateChange]);

  useEffect(() => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = SKY_BACKDROP_SRC;
    img.onload = () => {
      backdropImgRef.current = img;
    };

    let active = true;
    loadProcessedIcarusSprite().then((sprite) => {
      if (!active || !sprite) return;
      icarusSpriteRef.current = sprite;
      setIcarusDataUrl(sprite.dataUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const simRef = useRef({
    width: 380,
    height: 700,
    playerX: 190,
    playerY: 532,
    targetX: 190,
    playerVx: 0,
    bankAngle: 0,
    hasShield: false,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    windBoostTimer: 0,
    magnetTimer: 0,
    feverCharge: 0,
    feverTimer: 0,
    hitStopTimer: 0,
    score: 0,
    bestScoreAtStart: 0,
    beatBestThisRun: false,
    distance: 0,
    shards: 0,
    sunLevel: 1,
    sunTarget: targetPointsForSunLevel(1),
    sunApproach: false,
    sunY: -60,
    sunProgressSmooth: 0,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    nearMisses: 0,
    nearMissChain: 0,
    nearMissChainTimer: 0,
    portalsPassed: 0,
    portalChain: 0,
    obstaclesDodged: 0,
    patternIndex: 0,
    elapsed: 0,
    obstacleSpawnAcc: 0,
    shardSpawnAcc: 0,
    powerupSpawnAcc: 0,
    portalSpawnAcc: 0,
    eventSpawnAcc: 0,
    eventIndex: 0,
    boreasTimer: 0,
    boreasDir: 1 as -1 | 1,
    shakeTime: 0,
    shakeMag: 0,
    screenFlash: 0,
    screenFlashColor: '#FEF08A',
    nextEntityId: 1,
    obstacles: [] as Obstacle[],
    collectibles: [] as Collectible[],
    portals: [] as SolarPortal[],
    zeusBolts: [] as ZeusBolt[],
    particles: [] as Particle[],
    shockwaves: [] as Shockwave[],
    floatingTexts: [] as FloatingText[],
    clouds: [] as CloudLayer[],
    ruins: [] as RuinSilhouette[],
    stars: [] as StarMote[],
    feathers: [] as FeatherParticle[],
    featherAcc: 0,
    trail: [] as TrailPoint[],
    keys: { left: false, right: false },
    pointerActive: false,
    lastTapTime: 0,
    hudSyncAcc: 0,
  });

  const initClouds = useCallback((w: number, h: number) => {
    const clouds: CloudLayer[] = [];
    for (let i = 0; i < 9; i++) {
      const isNear = i % 3 === 0;
      clouds.push({
        x: Math.random() * w,
        y: (i / 9) * h + Math.random() * 45,
        width: isNear ? 110 + Math.random() * 115 : 85 + Math.random() * 95,
        height: isNear ? 30 + Math.random() * 20 : 22 + Math.random() * 16,
        speedFactor: isNear ? 0.34 + Math.random() * 0.14 : 0.14 + (i % 2) * 0.08,
        alpha: isNear ? 0.24 : 0.14,
        layer: isNear ? 'near' : 'far',
      });
    }
    simRef.current.clouds = clouds;

    const ruins: RuinSilhouette[] = [];
    for (let i = 0; i < 4; i++) {
      ruins.push({
        side: i % 2 === 0 ? 'left' : 'right',
        y: (i / 4) * h + 80,
        scale: 0.78 + (i % 3) * 0.18,
        variant: (i % 3) as 0 | 1 | 2,
        speedFactor: 0.08 + (i % 2) * 0.04,
      });
    }
    simRef.current.ruins = ruins;

    const stars: StarMote[] = [];
    for (let i = 0; i < 38; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        radius: 0.8 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        speed: 10 + Math.random() * 22,
        warm: i % 3 !== 0,
      });
    }
    simRef.current.stars = stars;
  }, []);

  const spawnParticles = useCallback(
    (x: number, y: number, color: string, count: number, speed = 130, glow = true) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const mag = speed * (0.45 + Math.random() * 0.85);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: 0.35 + Math.random() * 0.42,
          maxLife: 0.78,
          size: 2.2 + Math.random() * 3.6,
          color,
          glow,
        });
      }
    },
    []
  );

  const spawnShockwave = useCallback(
    (x: number, y: number, color: string, maxRadius = 64, lineWidth = 2.6, duration = 0.42) => {
      simRef.current.shockwaves.push({
        x,
        y,
        radius: 8,
        maxRadius,
        life: duration,
        maxLife: duration,
        color,
        lineWidth,
      });
    },
    []
  );

  const spawnFloatingText = useCallback((x: number, y: number, text: string, color: string) => {
    simRef.current.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
    });
  }, []);

  const resetRun = useCallback((nextLevel = 1) => {
    const sim = simRef.current;
    const nextTarget = targetPointsForSunLevel(nextLevel);
    setSunLevel(nextLevel);
    sim.sunLevel = nextLevel;
    sim.sunTarget = nextTarget;
    sim.sunApproach = false;
    sim.sunY = -60;
    sim.sunProgressSmooth = 0;
    sim.playerX = sim.width / 2;
    sim.targetX = sim.width / 2;
    sim.playerY = sim.height * 0.76;
    sim.playerVx = 0;
    sim.bankAngle = 0;
    sim.hasShield = (upgradesRef.current?.startShield ?? 0) > 0;
    sim.invulnTimer = 0.5;
    sim.dashTimer = 0;
    sim.dashCooldown = 0;
    sim.windBoostTimer = 0;
    sim.magnetTimer = 0;
    sim.feverCharge = 0;
    sim.feverTimer = 0;
    sim.hitStopTimer = 0;
    sim.score = 0;
    sim.bestScoreAtStart = bestScoreRef.current;
    sim.beatBestThisRun = false;
    sim.distance = 0;
    sim.shards = 0;
    sim.combo = 1;
    sim.maxCombo = 1;
    sim.comboTimer = 0;
    sim.nearMisses = 0;
    sim.nearMissChain = 0;
    sim.nearMissChainTimer = 0;
    sim.portalsPassed = 0;
    sim.portalChain = 0;
    sim.obstaclesDodged = 0;
    sim.patternIndex = 0;
    sim.elapsed = 0;
    sim.obstacleSpawnAcc = 0;
    sim.shardSpawnAcc = 0;
    sim.powerupSpawnAcc = 0;
    sim.portalSpawnAcc = 0;
    sim.eventSpawnAcc = 0;
    sim.eventIndex = 0;
    sim.boreasTimer = 0;
    sim.boreasDir = 1;
    sim.shakeTime = 0;
    sim.shakeMag = 0;
    sim.screenFlash = 0;
    sim.obstacles = [];
    sim.collectibles = [];
    sim.portals = [];
    sim.zeusBolts = [];
    sim.particles = [];
    sim.shockwaves = [];
    sim.floatingTexts = [];
    sim.trail = [];
    sim.feathers = [];
    sim.featherAcc = 0;
    const biome = getBiomeForSunLevel(nextLevel, modeIdRef.current);
    setLastSummary(null);
    setHud({
      score: 0,
      distance: 0,
      shards: 0,
      sunTarget: nextTarget,
      sunLevel: nextLevel,
      biomeName: biome.name,
      sunApproach: false,
      combo: 1,
      comboTimer: 0,
      hasShield: sim.hasShield,
      magnetActive: false,
      feverRatio: 0,
      feverActive: false,
      nearMissChain: 0,
      portalChain: 0,
      boreasDir: 0,
      dashCooldownRatio: 0,
      dashActive: false,
    });
  }, []);

  const startGame = useCallback(
    (level = 1) => {
      soundEngine.playClick();
      resetRun(level);
      onGameStateChange('PLAYING');
    },
    [onGameStateChange, resetRun]
  );

  const triggerDash = useCallback(() => {
    const sim = simRef.current;
    if (gameStateRef.current !== 'PLAYING' || sim.sunApproach) return;
    if (sim.dashCooldown > 0 || sim.dashTimer > 0) return;

    const dashCd = Math.max(1.6, DASH_COOLDOWN - (upgradesRef.current?.dash ?? 0) * 0.45);
    sim.dashTimer = DASH_DURATION;
    sim.dashCooldown = dashCd;
    sim.invulnTimer = Math.max(sim.invulnTimer, DASH_DURATION + 0.14);
    sim.shakeTime = 0.14;
    sim.shakeMag = 3.5;
    sim.screenFlash = 0.22;
    sim.screenFlashColor = skinRef.current.primaryColor;
    soundEngine.playDash();
    spawnShockwave(sim.playerX, sim.playerY, skinRef.current.secondaryColor, 88, 3.2, 0.38);
    spawnParticles(sim.playerX, sim.playerY + 14, skinRef.current.primaryColor, 18, 190);
    spawnFloatingText(sim.playerX, sim.playerY - 28, 'Impulso!', '#FBBF24');
  }, [spawnFloatingText, spawnParticles, spawnShockwave]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (menuShopOpenRef.current) {
        if (e.key === 'Escape') {
          setMenuShopOpen(false);
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = true;
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        const current = gameStateRef.current;
        if (current === 'PLAYING' && e.key !== 'Enter') {
          e.preventDefault();
          triggerDash();
        } else if ((e.key === ' ' || e.key === 'Enter') && (current === 'TITLE_MENU' || current === 'GAME_OVER' || current === 'VICTORY')) {
          e.preventDefault();
          const nextLvl =
            current === 'VICTORY'
              ? simRef.current.sunLevel + 1
              : current === 'GAME_OVER'
                ? simRef.current.sunLevel
                : 1;
          startGame(nextLvl);
        }
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (gameStateRef.current === 'PLAYING') {
          onGameStateChangeRef.current('PAUSED');
        } else if (gameStateRef.current === 'PAUSED') {
          onGameStateChangeRef.current('PLAYING');
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [startGame, triggerDash]);

  useEffect(() => {
    const el = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(460, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const prevW = simRef.current.width || w;
      simRef.current.width = w;
      simRef.current.height = h;
      if (!simRef.current.sunApproach) {
        simRef.current.playerY = h * 0.76;
      }
      simRef.current.playerX = Math.min(w - 28, Math.max(28, (simRef.current.playerX / prevW) * w));
      simRef.current.targetX = simRef.current.playerX;

      if (simRef.current.clouds.length === 0) {
        initClouds(w, h);
      }
    };

    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [initClouds]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    // Draw the rising radiant Sun at the top of the sky with biome-tinted god-rays & chromosphere
    const drawSun = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      progressRatio: number,
      isApproach: boolean,
      time: number,
      biome: BiomeDef
    ) => {
      const clamped = Math.max(0, Math.min(1, progressRatio));
      const baseRadius = 26 + clamped * 30 + (isApproach ? 16 : 0);
      const outerGlowRadius = baseRadius * (3.2 + Math.sin(time * 2.8) * 0.16);

      ctx.save();
      ctx.translate(cx, cy);

      // Additive volumetric light shafts fanning downward across the sky
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = -3; i <= 3; i++) {
        const rayAngle = i * 0.21 + Math.sin(time * 0.38 + i * 1.1) * 0.045;
        const rayLen = 280 + clamped * 290;
        const rayWidth = 20 + clamped * 30 + (Math.abs(i) === 0 ? 14 : 0);
        const rayGrad = ctx.createLinearGradient(
          0,
          0,
          Math.sin(rayAngle) * rayLen,
          Math.cos(rayAngle) * rayLen
        );
        const alphaBase = (0.065 + clamped * 0.11) * (1 - Math.abs(i) * 0.14);
        rayGrad.addColorStop(0, `rgba(${biome.rayColor}, ${alphaBase.toFixed(3)})`);
        rayGrad.addColorStop(0.5, `rgba(${biome.rayColor}, ${(alphaBase * 0.45).toFixed(3)})`);
        rayGrad.addColorStop(1, `rgba(${biome.rayColor}, 0)`);
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
          Math.sin(rayAngle - 0.065) * rayLen - rayWidth * 0.32,
          Math.cos(rayAngle - 0.065) * rayLen
        );
        ctx.lineTo(
          Math.sin(rayAngle + 0.065) * rayLen + rayWidth * 0.32,
          Math.cos(rayAngle + 0.065) * rayLen
        );
        ctx.closePath();
        ctx.fill();
      }

      // Broad warm solar chromosphere bloom
      const corona = ctx.createRadialGradient(0, 0, baseRadius * 0.3, 0, 0, outerGlowRadius);
      corona.addColorStop(0, `rgba(255, 251, 235, ${(0.65 + clamped * 0.3).toFixed(2)})`);
      corona.addColorStop(0.28, `rgba(${biome.rayColor}, ${(0.38 + clamped * 0.32).toFixed(2)})`);
      corona.addColorStop(0.62, `rgba(${biome.rayColor}, ${(0.14 + clamped * 0.14).toFixed(2)})`);
      corona.addColorStop(1, `rgba(${biome.rayColor}, 0)`);
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(0, 0, outerGlowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rotating ornate Greek solar rays (inner + outer tier)
      const rayCount = 16;
      ctx.save();
      ctx.rotate(time * (isApproach ? 0.55 : 0.2));
      for (let i = 0; i < rayCount; i++) {
        const a = (Math.PI * 2 * i) / rayCount;
        const inner = baseRadius + 4;
        const outer = baseRadius + (i % 2 === 0 ? 22 : 11) * (0.6 + clamped * 0.65);
        ctx.strokeStyle =
          i % 2 === 0
            ? `rgba(${biome.rayColor}, ${(0.28 + clamped * 0.42).toFixed(2)})`
            : `rgba(${biome.rayColor}, ${(0.18 + clamped * 0.25).toFixed(2)})`;
        ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      // Luminous Sun disc tinted by biome
      const discGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, baseRadius);
      discGrad.addColorStop(0, biome.sunCore);
      discGrad.addColorStop(0.38, biome.sunCore);
      discGrad.addColorStop(0.75, biome.sunMid);
      discGrad.addColorStop(1, biome.sunEdge);
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
      ctx.fill();

      // Bright destination gateway rings when ready to reach the Sun
      if (isApproach) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ringPulse = baseRadius + 10 + Math.sin(time * 9) * 4;
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, ringPulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, ringPulse + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    // Draw Ícaro with dynamic banking perspective, additive backlight, and signature skin VFX
    const drawIcarusArrow = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      angle: number,
      activeSkin: GliderSkin,
      isDashing: boolean,
      hasShield: boolean,
      invulnTimer: number,
      sunProgress: number,
      time: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      if (invulnTimer > 0 && !isDashing && Math.floor(time * 16) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      const flap = Math.sin(time * (isDashing ? 18 : 9.5)) * 3.4;

      // Additive signature auras behind Ícaro
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (activeSkin.vfxStyle === 'helios') {
        // Sacred rotating golden sun-dial mandala
        ctx.save();
        ctx.rotate(time * 0.85);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -4, 34, 0, Math.PI * 2);
        ctx.stroke();
        for (let r = 0; r < 12; r++) {
          const ra = (Math.PI / 6) * r;
          const len = r % 2 === 0 ? 44 : 39;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ra) * 34, -4 + Math.sin(ra) * 34);
          ctx.lineTo(Math.cos(ra) * len, -4 + Math.sin(ra) * len);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        ctx.rotate(-time * 0.5);
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.45)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -4, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (activeSkin.vfxStyle === 'astral') {
        // Orbiting constellation ring + connecting starlight lines
        const starPts: { sx: number; sy: number }[] = [];
        for (let s = 0; s < 5; s++) {
          const sa = time * 0.9 + (Math.PI * 2 * s) / 5;
          starPts.push({ sx: Math.cos(sa) * 38, sy: Math.sin(sa) * 34 });
        }
        ctx.strokeStyle = 'rgba(165, 180, 252, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        starPts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
          else ctx.lineTo(pt.sx, pt.sy);
        });
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = '#E0E7FF';
        for (const pt of starPts) {
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (activeSkin.vfxStyle === 'phoenix') {
        const flicker = 1 + Math.sin(time * 22) * 0.08;
        const flameGlow = ctx.createRadialGradient(0, 6, 4, 0, 6, 52 * flicker);
        flameGlow.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
        flameGlow.addColorStop(0.45, 'rgba(249, 115, 22, 0.34)');
        flameGlow.addColorStop(0.8, 'rgba(220, 38, 38, 0.14)');
        flameGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = flameGlow;
        ctx.beginPath();
        ctx.arc(0, 6, 52 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic solar backlight behind Ícaro (intensifies near the Sun & on Dash)
      const glowRadius = isDashing ? 54 : 34 + sunProgress * 18;
      const glowAlpha = isDashing ? 0.56 : 0.18 + sunProgress * 0.32;
      const glow = ctx.createRadialGradient(0, -2, 4, 0, -2, glowRadius);
      glow.addColorStop(0, `rgba(254, 240, 138, ${glowAlpha.toFixed(2)})`);
      glow.addColorStop(0.55, `rgba(251, 191, 36, ${(glowAlpha * 0.42).toFixed(2)})`);
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -2, glowRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const sprite = icarusSpriteRef.current;
      if (sprite) {
        const targetW = 84;
        const targetH = targetW * (sprite.height / Math.max(1, sprite.width));
        const wingBeat = Math.sin(time * (isDashing ? 16 : 8.5));
        // Subtle 2.5D banking foreshortening
        const bankPerspective = 1 - Math.abs(angle) * 0.16;
        const scaleX = (1 + wingBeat * 0.042) * bankPerspective;
        const scaleY = 1 - wingBeat * 0.025;

        // Crisp luminous directional pointer chevron just above Ícaro's laurel crown
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = isDashing ? '#FFFFFF' : 'rgba(254, 240, 138, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-7, -targetH * 0.48 - 4);
        ctx.lineTo(0, -targetH * 0.48 - 11);
        ctx.lineTo(7, -targetH * 0.48 - 4);
        ctx.stroke();
        ctx.restore();

        // Draw transparent cut-out Icarus sprite with live wing-lift motion & soft elevation shadow
        ctx.save();
        ctx.scale(scaleX, scaleY);
        const skinFilter = getSkinFilterCss(activeSkin.id);
        if (skinFilter !== 'none') {
          ctx.filter = skinFilter;
        }
        ctx.shadowColor = 'rgba(8, 10, 22, 0.55)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 9;
        ctx.drawImage(sprite.canvas, -targetW / 2, -targetH / 2, targetW, targetH);
        ctx.filter = 'none';
        ctx.restore();
      } else {
        // Fallback vector winged arrow while sprite finishes loading
        ctx.fillStyle = activeSkin.primaryColor;
        ctx.beginPath();
        ctx.moveTo(-4, -8);
        ctx.lineTo(-28, 3 + flap);
        ctx.lineTo(-14, 13 + flap * 0.3);
        ctx.lineTo(-7, 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = activeSkin.wingAccent;
        ctx.beginPath();
        ctx.moveTo(4, -8);
        ctx.lineTo(28, 3 + flap);
        ctx.lineTo(14, 13 + flap * 0.3);
        ctx.lineTo(7, 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = activeSkin.secondaryColor;
        ctx.beginPath();
        ctx.moveTo(0, -25);
        ctx.lineTo(10, 2);
        ctx.lineTo(4, 16);
        ctx.lineTo(0, 12);
        ctx.lineTo(-4, 16);
        ctx.lineTo(-10, 2);
        ctx.closePath();
        ctx.fill();
      }

      // Protective hexagonal Aegis shield aura with rotating outer arc
      if (hasShield) {
        const pulse = 1 + Math.sin(time * 5) * 0.045;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          const rx = Math.cos(a) * 40;
          const ry = Math.sin(a) * 40;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.rotate(time * 1.4);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 45, 0, Math.PI * 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 45, Math.PI, Math.PI * 1.7);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const canvas = canvasRef.current;
      const sim = simRef.current;
      const state = gameStateRef.current;
      const cfg = physicsRef.current;
      const activeSkin = skinRef.current;

      if (!canvas) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const dpr = canvas.width / Math.max(1, sim.width);
      const activeModeId = modeIdRef.current;
      const modeDef = GAME_MODES.find((m) => m.id === activeModeId) ?? GAME_MODES[0];
      const upgrades = upgradesRef.current;
      const biome = getBiomeForSunLevel(sim.sunLevel, activeModeId);
      const dashCooldownMax = Math.max(1.6, DASH_COOLDOWN - (upgrades?.dash ?? 0) * 0.45);
      const feverDurationMax = FEVER_DURATION + (upgrades?.fever ?? 0) * 1.1;
      const feverChargeBoost =
        (1 + (upgrades?.fever ?? 0) * 0.12) * (activeModeId === 'turbo_chaos' ? 1.6 : 1);
      const magnetDurationMax = MAGNET_DURATION + (upgrades?.magnet ?? 0) * 1.5;
      const magnetRangeBoost = (upgrades?.magnet ?? 0) * 28;

      // --- UPDATE ---
      if (state === 'PLAYING') {
        // Tactile hit-stop micro-freeze on heavy impacts
        let stepDt = dt;
        if (sim.hitStopTimer > 0) {
          sim.hitStopTimer = Math.max(0, sim.hitStopTimer - dt);
          stepDt = dt * 0.08;
        }
        sim.elapsed += stepDt;

        const targetProgress = Math.min(1, sim.shards / Math.max(1, sim.sunTarget));
        sim.sunProgressSmooth += (targetProgress - sim.sunProgressSmooth) * Math.min(1, stepDt * 4.5);

        const isFever = sim.feverTimer > 0;
        const feverMult = isFever ? 2 : 1;
        const modeScoreMult = modeDef.scoreMultiplier;
        const levelSpeedFactor = 1 + (sim.sunLevel - 1) * 0.1;
        const modeSpeedFactor = activeModeId === 'turbo_chaos' ? 1.28 : 1;
        const rampMultiplier =
          (1 + Math.min(1.15, (sim.elapsed / 55) * cfg.difficultyRamp)) * levelSpeedFactor;
        const dashFactor = sim.dashTimer > 0 ? cfg.dashImpulse : 1;
        const windFactor = sim.windBoostTimer > 0 ? 1.32 : 1;
        const feverSpeedFactor = isFever ? 1.18 : 1;
        const worldSpeed =
          cfg.baseSpeed * rampMultiplier * modeSpeedFactor * dashFactor * windFactor * feverSpeedFactor;

        sim.distance += (worldSpeed * stepDt) / 18;
        sim.score += worldSpeed * stepDt * 0.055 * (sim.dashTimer > 0 ? 1.5 : 1) * feverMult * modeScoreMult;

        if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - stepDt);
        if (sim.dashTimer > 0) sim.dashTimer = Math.max(0, sim.dashTimer - stepDt);
        if (sim.dashCooldown > 0) sim.dashCooldown = Math.max(0, sim.dashCooldown - stepDt);
        if (sim.windBoostTimer > 0) sim.windBoostTimer = Math.max(0, sim.windBoostTimer - stepDt);
        if (sim.magnetTimer > 0) sim.magnetTimer = Math.max(0, sim.magnetTimer - stepDt);
        if (sim.feverTimer > 0) sim.feverTimer = Math.max(0, sim.feverTimer - stepDt);
        if (sim.boreasTimer > 0) sim.boreasTimer = Math.max(0, sim.boreasTimer - stepDt);
        if (sim.shakeTime > 0) sim.shakeTime = Math.max(0, sim.shakeTime - dt);
        if (sim.screenFlash > 0) sim.screenFlash = Math.max(0, sim.screenFlash - dt * 1.6);

        if (sim.comboTimer > 0) {
          sim.comboTimer = Math.max(0, sim.comboTimer - stepDt);
          if (sim.comboTimer === 0) {
            sim.combo = 1;
          }
        }

        if (sim.nearMissChainTimer > 0) {
          sim.nearMissChainTimer = Math.max(0, sim.nearMissChainTimer - stepDt);
          if (sim.nearMissChainTimer === 0) {
            sim.nearMissChain = 0;
          }
        }

        // Live mid-run New Best Record celebration
        if (sim.bestScoreAtStart > 0 && !sim.beatBestThisRun && sim.score > sim.bestScoreAtStart) {
          sim.beatBestThisRun = true;
          soundEngine.playNewBest();
          sim.screenFlash = 0.28;
          sim.screenFlashColor = '#FDE047';
          spawnShockwave(sim.playerX, sim.playerY, '#FEF08A', 124, 3.2, 0.5);
          spawnParticles(sim.playerX, sim.playerY, '#FEF08A', 24, 210);
          spawnFloatingText(sim.width / 2, sim.playerY - 64, 'NOVO RECORDE!', '#FEF08A');
        }

        // Helper to trigger Fúria Solar (Fever Mode) when gauge hits 100%
        const activateFeverIfReady = () => {
          if (sim.feverCharge >= 1 && sim.feverTimer <= 0 && !sim.sunApproach) {
            sim.feverCharge = 0;
            sim.feverTimer = feverDurationMax;
            sim.invulnTimer = Math.max(sim.invulnTimer, feverDurationMax + 0.35);
            sim.shakeTime = 0.24;
            sim.shakeMag = 5.5;
            sim.screenFlash = 0.34;
            sim.screenFlashColor = '#FDE047';
            soundEngine.playFever();
            spawnShockwave(sim.playerX, sim.playerY, '#FDE047', 138, 3.8, 0.52);
            spawnParticles(sim.playerX, sim.playerY, '#FEF08A', 30, 240);
            spawnFloatingText(sim.width / 2, sim.playerY - 48, 'FÚRIA SOLAR 2x!', '#FEF08A');
          }
        };

        // Compute Sun Y position as Ícaro collects points
        const desiredSunY = sim.sunApproach
          ? sim.height * 0.23
          : -30 + sim.sunProgressSmooth * 112;
        sim.sunY += (desiredSunY - sim.sunY) * Math.min(1, stepDt * (sim.sunApproach ? 3.2 : 2.5));

        // Player horizontal movement (+ Vento de Bóreas crosswind push)
        const keyDir = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);
        if (keyDir !== 0) {
          sim.targetX += keyDir * (290 + cfg.lateralAgility * 22) * stepDt;
        }
        if (sim.boreasTimer > 0 && !sim.sunApproach) {
          sim.targetX += sim.boreasDir * 78 * stepDt;
        }
        if (sim.sunApproach) {
          sim.targetX += (sim.width / 2 - sim.targetX) * Math.min(1, stepDt * 3.5);
          sim.playerY -= (sim.height * 0.42) * stepDt;
        }
        sim.targetX = Math.max(26, Math.min(sim.width - 26, sim.targetX));

        const prevX = sim.playerX;
        const lerpRate = 1 - Math.exp(-cfg.lateralAgility * stepDt);
        sim.playerX += (sim.targetX - sim.playerX) * lerpRate;
        sim.playerVx = (sim.playerX - prevX) / Math.max(stepDt, 0.001);

        const desiredBank = Math.max(-0.42, Math.min(0.42, sim.playerVx * 0.00115));
        sim.bankAngle += (desiredBank - sim.bankAngle) * Math.min(1, stepDt * 14);

        // Dual wingtip light ribbons (left & right wings)
        const cosB = Math.cos(sim.bankAngle);
        const sinB = Math.sin(sim.bankAngle);
        const wingHalfSpan = 32;
        const wingYOffset = -2;
        sim.trail.push({
          lx: sim.playerX - wingHalfSpan * cosB - wingYOffset * sinB,
          ly: sim.playerY - wingHalfSpan * sinB + wingYOffset * cosB,
          rx: sim.playerX + wingHalfSpan * cosB - wingYOffset * sinB,
          ry: sim.playerY + wingHalfSpan * sinB + wingYOffset * cosB,
          life: 0.38,
        });
        if (sim.trail.length > 30) sim.trail.shift();
        for (let i = sim.trail.length - 1; i >= 0; i--) {
          sim.trail[i].ly += worldSpeed * 0.65 * stepDt;
          sim.trail[i].ry += worldSpeed * 0.65 * stepDt;
          sim.trail[i].life -= stepDt;
          if (sim.trail[i].life <= 0) sim.trail.splice(i, 1);
        }

        // Drifting golden feathers / embers / astral stars from Ícaro's wings
        const featherInterval =
          sim.dashTimer > 0 || isFever ? 0.04 : activeSkin.vfxStyle === 'classic' ? 0.2 : 0.1;
        sim.featherAcc += stepDt;
        if (sim.featherAcc >= featherInterval && sim.feathers.length < 34) {
          sim.featherAcc = 0;
          const side = Math.random() < 0.5 ? -1 : 1;
          const shape: FeatherParticle['shape'] =
            isFever
              ? 'ember'
              : activeSkin.vfxStyle === 'astral'
                ? 'star'
                : activeSkin.vfxStyle === 'phoenix'
                  ? 'ember'
                  : 'feather';
          sim.feathers.push({
            x: sim.playerX + side * (16 + Math.random() * 19),
            y: sim.playerY + 4 + Math.random() * 10,
            vx: side * (14 + Math.random() * 24),
            vy: worldSpeed * 0.42 + Math.random() * 36,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 4.5,
            life: 0.95 + Math.random() * 0.45,
            maxLife: 1.4,
            color:
              isFever
                ? Math.random() < 0.5
                  ? '#FEF08A'
                  : '#F59E0B'
                : shape === 'ember'
                  ? Math.random() < 0.5
                    ? '#FB923C'
                    : '#FEF08A'
                  : shape === 'star'
                    ? '#E0E7FF'
                    : activeSkin.secondaryColor,
            shape,
          });
        }
        for (let i = sim.feathers.length - 1; i >= 0; i--) {
          const f = sim.feathers[i];
          f.x += (f.vx + Math.sin(sim.elapsed * 5 + i) * 18) * stepDt;
          f.y += f.vy * stepDt;
          f.rot += f.vRot * stepDt;
          f.life -= stepDt;
          if (f.life <= 0) sim.feathers.splice(i, 1);
        }

        // Twinkling starfield & solar dust motes
        for (const s of sim.stars) {
          s.y += (s.speed + worldSpeed * 0.045) * stepDt;
          s.phase += stepDt * 3;
          if (s.y > sim.height + 6) {
            s.y = -6;
            s.x = Math.random() * sim.width;
          }
        }

        // Scroll distant Greek ruin silhouettes
        for (const r of sim.ruins) {
          r.y += worldSpeed * r.speedFactor * stepDt;
          if (r.y > sim.height + 120) {
            r.y = -110 - Math.random() * 50;
          }
        }

        // Scroll parallax clouds
        for (const c of sim.clouds) {
          c.y += worldSpeed * c.speedFactor * stepDt;
          if (c.y - c.height > sim.height + 30) {
            c.y = -c.height - Math.random() * 50;
            c.x = Math.random() * sim.width;
          }
        }

        // Check if Ícaro has reached the Sun during final ascent!
        if (sim.sunApproach) {
          const distToSun = Math.hypot(sim.playerX - sim.width / 2, sim.playerY - sim.sunY);
          if (distToSun < 54 || sim.playerY <= sim.sunY + 18) {
            sim.score += 300 * sim.sunLevel;
            sim.shakeTime = 0.28;
            sim.shakeMag = 5;
            sim.screenFlash = 0.55;
            sim.screenFlashColor = '#FEF08A';
            soundEngine.playVictory();
            spawnShockwave(sim.width / 2, sim.sunY, '#FEF08A', 180, 4, 0.7);
            spawnParticles(sim.width / 2, sim.sunY, '#FEF08A', 40, 270);
            spawnParticles(sim.width / 2, sim.sunY, '#F59E0B', 26, 190);

            const summary = onRunFinishedRef.current({
              score: Math.round(sim.score),
              distance: Math.round(sim.distance),
              shards: sim.shards,
              sunTarget: sim.sunTarget,
              sunLevel: sim.sunLevel,
              reachedSun: true,
              maxCombo: sim.maxCombo,
              nearMisses: sim.nearMisses,
              portalsPassed: sim.portalsPassed,
              obstaclesDodged: sim.obstaclesDodged,
              modeId: activeModeId,
            });
            setLastSummary(summary);
            onGameStateChangeRef.current('VICTORY');
          }
        }

        // Spawn obstacles, collectibles, Solar Portals & Mythological Events while climbing
        if (!sim.sunApproach) {
          const spawnInterval = Math.max(
            0.34,
            1 /
              (cfg.obstacleRate *
                levelSpeedFactor *
                (activeModeId === 'zeus_storm' ? 1.15 : 1) *
                (1 + Math.min(0.85, (sim.elapsed / 70) * cfg.difficultyRamp)))
          );
          sim.obstacleSpawnAcc += stepDt;
          if (sim.obstacleSpawnAcc >= spawnInterval) {
            sim.obstacleSpawnAcc = 0;
            const stormChance = activeModeId === 'zeus_storm' || biome.ambientLightning ? 0.78 : 0.36;
            const isStorm = Math.random() < stormChance;
            const width = isStorm ? 68 + Math.random() * 34 : 40 + Math.random() * 26;
            const height = isStorm ? 38 + Math.random() * 14 : 48 + Math.random() * 26;
            const margin = width / 2 + 16;
            const x = margin + Math.random() * Math.max(10, sim.width - margin * 2);

            sim.obstacles.push({
              id: sim.nextEntityId++,
              x,
              y: -height - 20,
              width,
              height,
              vx: isStorm ? (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 30) : 0,
              kind: isStorm ? 'storm' : 'monolith',
              passed: false,
              nearMissed: false,
              rotation: (Math.random() - 0.5) * 0.14,
              seed: Math.random() * 100,
            });
          }

          // Spawn Choreographed Solar Crystal Formations (S-Curve, Estrela Diamond, Arc, Golden Line)
          const shardInterval = activeModeId === 'crystal_rain' ? 0.82 : 1.28;
          sim.shardSpawnAcc += stepDt;
          if (sim.shardSpawnAcc >= shardInterval) {
            sim.shardSpawnAcc = 0;
            const pattern = sim.patternIndex % 4;
            sim.patternIndex += 1;
            const clampX = (px: number) => Math.max(30, Math.min(sim.width - 30, px));

            if (pattern === 0) {
              // S-Curve Wave (5 crystals)
              const center = 72 + Math.random() * Math.max(20, sim.width - 144);
              for (let i = 0; i < 5; i++) {
                sim.collectibles.push({
                  id: sim.nextEntityId++,
                  x: clampX(center + Math.sin(i * 0.9) * 48),
                  y: -26 - i * 38,
                  radius: 12,
                  kind: 'shard',
                  phase: i * 0.6,
                  collected: false,
                });
              }
            } else if (pattern === 1) {
              // Estrela Solar Diamond (5 crystals for fast musical burst)
              const center = 64 + Math.random() * Math.max(20, sim.width - 128);
              const offsets = [
                { dx: 0, dy: -26 },
                { dx: -32, dy: -62 },
                { dx: 0, dy: -62 },
                { dx: 32, dy: -62 },
                { dx: 0, dy: -98 },
              ];
              offsets.forEach((off, idx) => {
                sim.collectibles.push({
                  id: sim.nextEntityId++,
                  x: clampX(center + off.dx),
                  y: off.dy,
                  radius: 12,
                  kind: 'shard',
                  phase: idx * 0.7,
                  collected: false,
                });
              });
            } else if (pattern === 2) {
              // Sweeping Arc (4 crystals)
              const baseX = 52 + Math.random() * Math.max(20, sim.width - 104);
              const curveDir = baseX > sim.width / 2 ? -1 : 1;
              for (let i = 0; i < 4; i++) {
                sim.collectibles.push({
                  id: sim.nextEntityId++,
                  x: clampX(baseX + curveDir * i * 26),
                  y: -28 - i * 40,
                  radius: 12,
                  kind: 'shard',
                  phase: i * 0.65,
                  collected: false,
                });
              }
            } else {
              // Linha Dourada (4 tightly spaced crystals)
              const lineX = 44 + Math.random() * Math.max(20, sim.width - 88);
              for (let i = 0; i < 4; i++) {
                sim.collectibles.push({
                  id: sim.nextEntityId++,
                  x: clampX(lineX),
                  y: -26 - i * 34,
                  radius: 12,
                  kind: 'shard',
                  phase: i * 0.5,
                  collected: false,
                });
              }
            }
          }

          // Spawn Power-ups: Ímã Solar, Escudo Égide & Corrente de Vento
          sim.powerupSpawnAcc += stepDt;
          if (sim.powerupSpawnAcc >= 6.4) {
            sim.powerupSpawnAcc = 0;
            const roll = Math.random();
            let kind: Collectible['kind'] = 'wind';
            if (!sim.hasShield && roll < 0.36) {
              kind = 'shield';
            } else if (sim.magnetTimer <= 0 && roll < 0.74) {
              kind = 'magnet';
            }
            sim.collectibles.push({
              id: sim.nextEntityId++,
              x: 54 + Math.random() * Math.max(20, sim.width - 108),
              y: -36,
              radius: kind === 'wind' ? 22 : 17,
              kind,
              phase: 0,
              collected: false,
            });
          }

          // Spawn Solar Portals (Slalom no Ar)
          const portalInterval = activeModeId === 'crystal_rain' ? 3.9 : 5.6;
          sim.portalSpawnAcc += stepDt;
          if (sim.elapsed > 2.0 && sim.portalSpawnAcc >= portalInterval) {
            sim.portalSpawnAcc = 0;
            sim.portals.push({
              id: sim.nextEntityId++,
              x: 68 + Math.random() * Math.max(20, sim.width - 136),
              y: -36,
              width: 84,
              phase: 0,
              passed: false,
              missed: false,
            });
          }

          // Spawn Mythological Sky Events (Raio de Zeus & Vento de Bóreas)
          const eventInterval =
            activeModeId === 'zeus_storm' ? 4.8 : sim.sunLevel >= 2 ? 7.6 : 10.5;
          sim.eventSpawnAcc += stepDt;
          if (sim.elapsed > 4.2 && sim.eventSpawnAcc >= eventInterval) {
            sim.eventSpawnAcc = 0;
            const spawnBolt =
              activeModeId === 'zeus_storm'
                ? sim.eventIndex % 3 !== 2
                : sim.eventIndex % 2 === 0;
            sim.eventIndex += 1;

            if (spawnBolt) {
              const targetX = Math.max(
                44,
                Math.min(sim.width - 44, sim.playerX + (Math.random() - 0.5) * 90)
              );
              sim.zeusBolts.push({
                id: sim.nextEntityId++,
                x: targetX,
                width: 34,
                warningTimer: 1.28,
                maxWarning: 1.28,
                strikeTimer: 0.34,
                struck: false,
                resolved: false,
                seed: Math.random() * 100,
              });
              soundEngine.playThunderWarning();
              spawnFloatingText(targetX, 118, 'Raio de Zeus!', '#7DD3FC');
            } else {
              sim.boreasTimer = 3.4;
              sim.boreasDir = Math.random() < 0.5 ? -1 : 1;
              soundEngine.playDash();
              spawnFloatingText(
                sim.width / 2,
                130,
                sim.boreasDir > 0 ? 'Vento de Bóreas →' : '← Vento de Bóreas',
                '#BAE6FD'
              );
            }
          }
        }

        // Update Solar Portals (Slalom Gates)
        for (let i = sim.portals.length - 1; i >= 0; i--) {
          const portal = sim.portals[i];
          portal.y += worldSpeed * 0.88 * stepDt;
          portal.phase += stepDt * 5.2;

          if (
            !portal.passed &&
            Math.abs(portal.x - sim.playerX) < portal.width * 0.56 &&
            Math.abs(portal.y - sim.playerY) < 26
          ) {
            portal.passed = true;
            sim.portalsPassed += 1;
            sim.portalChain += 1;
            const pts = Math.round(60 * sim.portalChain * feverMult * modeScoreMult);
            sim.score += pts;
            sim.dashCooldown = Math.max(0, sim.dashCooldown - dashCooldownMax * 0.42);
            sim.windBoostTimer = Math.max(sim.windBoostTimer, 1.15);
            sim.comboTimer = COMBO_WINDOW;
            if (sim.feverTimer <= 0) {
              sim.feverCharge = Math.min(1, sim.feverCharge + 0.22 * feverChargeBoost);
            }
            soundEngine.playPortal(sim.portalChain);
            spawnShockwave(portal.x, portal.y, '#FEF08A', 96, 3.2, 0.42);
            spawnParticles(portal.x, portal.y, '#FDE047', 20, 195);
            spawnFloatingText(
              portal.x,
              portal.y - 18,
              sim.portalChain > 1 ? `Portal x${sim.portalChain} +${pts}` : `Portal +${pts}`,
              '#FEF08A'
            );
            activateFeverIfReady();
          }

          if (!portal.passed && !portal.missed && portal.y > sim.playerY + 46) {
            portal.missed = true;
            sim.portalChain = 0;
          }

          if (portal.y > sim.height + 60) {
            sim.portals.splice(i, 1);
          }
        }

        // Update collectibles, magnetic attraction & collection
        const playerCollectRadius = 25;
        const magnetPullActive = sim.magnetTimer > 0 || isFever;
        const magnetRadius = (isFever ? 255 : 225) + magnetRangeBoost;

        for (let i = sim.collectibles.length - 1; i >= 0; i--) {
          const item = sim.collectibles[i];
          item.y += worldSpeed * 0.92 * stepDt;
          item.phase += stepDt * 4.5;

          // Smooth magnetic swoop for solar crystals during Ímã Solar or Fúria Solar
          if (item.kind === 'shard' && magnetPullActive && !item.collected) {
            const dx = sim.playerX - item.x;
            const dy = sim.playerY - item.y;
            const d = Math.hypot(dx, dy);
            if (d > 1 && d < magnetRadius) {
              const pullSpeed = 460 + (1 - d / magnetRadius) * 340;
              item.x += (dx / d) * pullSpeed * stepDt;
              item.y += (dy / d) * pullSpeed * stepDt;
            }
          }

          const dist = Math.hypot(item.x - sim.playerX, item.y - sim.playerY);
          if (!item.collected && dist < item.radius + playerCollectRadius) {
            item.collected = true;
            if (item.kind === 'shard') {
              sim.shards += 1;
              sim.combo = sim.comboTimer > 0 ? Math.min(8, sim.combo + 1) : 1;
              sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
              sim.comboTimer = COMBO_WINDOW;
              const pts = Math.round(20 * sim.combo * feverMult * modeScoreMult);
              sim.score += pts;

              if (sim.feverTimer <= 0) {
                sim.feverCharge = Math.min(1, sim.feverCharge + 0.13 * feverChargeBoost);
              }

              soundEngine.playCollect(sim.combo);
              spawnShockwave(item.x, item.y, isFever ? '#FEF08A' : '#FDE047', 42 + sim.combo * 4, 2.2, 0.34);
              spawnParticles(item.x, item.y, '#FDE047', 12, 145);
              spawnFloatingText(
                item.x,
                item.y - 10,
                sim.combo > 1 ? `+${pts} (${sim.combo}x)` : `+${pts}`,
                isFever ? '#FEF08A' : '#FDE68A'
              );

              if (!sim.sunApproach && sim.shards >= sim.sunTarget) {
                sim.sunApproach = true;
                sim.invulnTimer = 5;
                sim.boreasTimer = 0;
                sim.zeusBolts = [];
                sim.portals = [];
                sim.screenFlash = 0.32;
                sim.screenFlashColor = '#FEF08A';
                for (const ob of sim.obstacles) {
                  spawnShockwave(ob.x, ob.y, '#FDE047', 65, 2.5, 0.45);
                  spawnParticles(ob.x, ob.y, '#FDE047', 12, 160);
                }
                sim.obstacles = [];
                sim.collectibles = [];
                soundEngine.playDash();
                spawnFloatingText(sim.width / 2, sim.playerY - 46, 'O Sol chegou!', '#FEF08A');
                break;
              }

              activateFeverIfReady();
            } else if (item.kind === 'shield') {
              sim.hasShield = true;
              sim.score += Math.round(40 * feverMult * modeScoreMult);
              soundEngine.playShield();
              spawnShockwave(item.x, item.y, '#38BDF8', 72, 2.8, 0.42);
              spawnParticles(item.x, item.y, '#38BDF8', 16, 155);
              spawnFloatingText(item.x, item.y - 12, 'Escudo Ativo', '#7DD3FC');
            } else if (item.kind === 'magnet') {
              sim.magnetTimer = magnetDurationMax;
              sim.score += Math.round(45 * feverMult * modeScoreMult);
              soundEngine.playShield();
              spawnShockwave(item.x, item.y, '#F472B6', 80, 2.8, 0.44);
              spawnParticles(item.x, item.y, '#F472B6', 18, 165);
              spawnFloatingText(item.x, item.y - 12, 'Ímã Solar!', '#F9A8D4');
            } else if (item.kind === 'wind') {
              sim.windBoostTimer = 1.65;
              const windPts = Math.round(55 * feverMult * modeScoreMult);
              sim.score += windPts;
              soundEngine.playDash();
              spawnShockwave(item.x, item.y, '#7DD3FC', 76, 2.6, 0.4);
              spawnParticles(item.x, item.y, '#7DD3FC', 14, 170);
              spawnFloatingText(item.x, item.y - 12, `Corrente +${windPts}`, '#BAE6FD');
            }
          }

          if (item.collected || item.y > sim.height + 50) {
            sim.collectibles.splice(i, 1);
          }
        }

        // Update obstacles & collision
        const playerHitRadius = 11.5;
        let collidedFatal = false;

        for (let i = sim.obstacles.length - 1; i >= 0; i--) {
          const ob = sim.obstacles[i];
          ob.y += worldSpeed * stepDt;
          ob.x += ob.vx * stepDt;

          if (ob.x - ob.width / 2 < 12 || ob.x + ob.width / 2 > sim.width - 12) {
            ob.vx *= -1;
            ob.x = Math.max(12 + ob.width / 2, Math.min(sim.width - 12 - ob.width / 2, ob.x));
          }

          const halfW = ob.width * 0.42;
          const halfH = ob.height * 0.4;
          const closestX = Math.max(ob.x - halfW, Math.min(sim.playerX, ob.x + halfW));
          const closestY = Math.max(ob.y - halfH, Math.min(sim.playerY, ob.y + halfH));
          const dist = Math.hypot(sim.playerX - closestX, sim.playerY - closestY);

          if (dist < playerHitRadius) {
            if (sim.dashTimer > 0 || isFever) {
              const smashPts = isFever ? 100 : 35;
              sim.score += smashPts;
              sim.obstaclesDodged += 1;
              sim.hitStopTimer = 0.032;
              sim.shakeTime = 0.16;
              sim.shakeMag = isFever ? 5.2 : 4;
              soundEngine.playNearMiss(isFever ? 3 : 1);
              spawnShockwave(ob.x, ob.y, isFever ? '#FEF08A' : '#FBBF24', 86, 3.2, 0.38);
              spawnParticles(ob.x, ob.y, isFever ? '#FEF08A' : '#F59E0B', 22, 225);
              spawnFloatingText(
                ob.x,
                ob.y - 12,
                isFever ? `Fúria +${smashPts}` : `Rompido +${smashPts}`,
                '#FDE047'
              );
              sim.obstacles.splice(i, 1);
              continue;
            } else if (sim.invulnTimer <= 0) {
              if (sim.hasShield) {
                sim.hasShield = false;
                sim.invulnTimer = 0.95;
                sim.hitStopTimer = 0.04;
                sim.shakeTime = 0.25;
                sim.shakeMag = 6;
                sim.screenFlash = 0.26;
                sim.screenFlashColor = '#38BDF8';
                soundEngine.playHit(true);
                spawnShockwave(sim.playerX, sim.playerY, '#38BDF8', 92, 3.2, 0.42);
                spawnParticles(sim.playerX, sim.playerY, '#38BDF8', 24, 210);
                spawnFloatingText(sim.playerX, sim.playerY - 26, 'Escudo Rompido!', '#7DD3FC');
                sim.obstacles.splice(i, 1);
                continue;
              } else {
                collidedFatal = true;
                sim.shakeTime = 0.35;
                sim.shakeMag = 9;
                sim.screenFlash = 0.35;
                sim.screenFlashColor = '#F87171';
                soundEngine.playHit(false);
                spawnShockwave(sim.playerX, sim.playerY, '#FB923C', 96, 3.2, 0.45);
                spawnParticles(sim.playerX, sim.playerY, activeSkin.primaryColor, 28, 230);
                break;
              }
            }
          }

          if (!ob.passed && ob.y - ob.height / 2 > sim.playerY + 12) {
            ob.passed = true;
            sim.obstaclesDodged += 1;
            const horizGap = Math.abs(ob.x - sim.playerX) - ob.width / 2;
            if (!ob.nearMissed && horizGap < 38) {
              ob.nearMissed = true;
              sim.nearMisses += 1;
              sim.nearMissChain = sim.nearMissChainTimer > 0 ? Math.min(5, sim.nearMissChain + 1) : 1;
              sim.nearMissChainTimer = 3.2;
              sim.comboTimer = Math.max(sim.comboTimer, COMBO_WINDOW * 0.85);
              const nmPts = 30 * sim.nearMissChain * feverMult;
              sim.score += nmPts;

              if (sim.feverTimer <= 0) {
                sim.feverCharge = Math.min(1, sim.feverCharge + 0.28 * feverChargeBoost);
              }

              soundEngine.playNearMiss(sim.nearMissChain);
              spawnShockwave(sim.playerX, sim.playerY, '#34D399', 58 + sim.nearMissChain * 8, 2.2, 0.34);
              spawnFloatingText(
                sim.playerX,
                sim.playerY - 24,
                sim.nearMissChain > 1 ? `Raspão x${sim.nearMissChain} +${nmPts}` : `Raspão +${nmPts}`,
                '#34D399'
              );
              activateFeverIfReady();
            }
          }

          if (ob.y - ob.height > sim.height + 50) {
            sim.obstacles.splice(i, 1);
          }
        }

        // Update Zeus Lightning Bolts (Telegraphed Sky Strikes)
        for (let i = sim.zeusBolts.length - 1; i >= 0; i--) {
          const bolt = sim.zeusBolts[i];
          if (bolt.warningTimer > 0) {
            bolt.warningTimer = Math.max(0, bolt.warningTimer - stepDt);
            if (bolt.warningTimer === 0 && !bolt.struck) {
              bolt.struck = true;
              sim.shakeTime = Math.max(sim.shakeTime, 0.24);
              sim.shakeMag = Math.max(sim.shakeMag, 5.5);
              sim.screenFlash = Math.max(sim.screenFlash, 0.24);
              sim.screenFlashColor = '#BAE6FD';
              soundEngine.playThunderStrike();
              spawnParticles(bolt.x, sim.playerY, '#7DD3FC', 18, 210);
            }
          } else {
            bolt.strikeTimer = Math.max(0, bolt.strikeTimer - stepDt);
            if (!bolt.resolved && !collidedFatal) {
              const dx = Math.abs(sim.playerX - bolt.x);
              if (dx < bolt.width * 0.52 + 8) {
                bolt.resolved = true;
                if (sim.dashTimer > 0 || isFever) {
                  const cutPts = Math.round(90 * feverMult * modeScoreMult);
                  sim.score += cutPts;
                  sim.hitStopTimer = 0.032;
                  soundEngine.playNearMiss(3);
                  spawnShockwave(bolt.x, sim.playerY, '#FEF08A', 100, 3.2, 0.4);
                  spawnFloatingText(bolt.x, sim.playerY - 26, `Raio Cortado +${cutPts}`, '#FEF08A');
                } else if (sim.invulnTimer <= 0) {
                  if (sim.hasShield) {
                    sim.hasShield = false;
                    sim.invulnTimer = 0.95;
                    sim.hitStopTimer = 0.04;
                    sim.shakeTime = 0.26;
                    sim.shakeMag = 6.5;
                    soundEngine.playHit(true);
                    spawnShockwave(sim.playerX, sim.playerY, '#38BDF8', 96, 3.2, 0.42);
                    spawnFloatingText(sim.playerX, sim.playerY - 26, 'Escudo Bloqueou!', '#7DD3FC');
                  } else {
                    collidedFatal = true;
                    sim.shakeTime = 0.35;
                    sim.shakeMag = 9;
                    sim.screenFlash = 0.38;
                    sim.screenFlashColor = '#7DD3FC';
                    soundEngine.playHit(false);
                    spawnShockwave(sim.playerX, sim.playerY, '#7DD3FC', 104, 3.4, 0.46);
                    spawnParticles(sim.playerX, sim.playerY, '#7DD3FC', 28, 240);
                  }
                }
              } else if (dx < bolt.width * 0.52 + 48) {
                bolt.resolved = true;
                const dodgePts = Math.round(75 * feverMult * modeScoreMult);
                sim.score += dodgePts;
                sim.nearMisses += 1;
                if (sim.feverTimer <= 0) {
                  sim.feverCharge = Math.min(1, sim.feverCharge + 0.26 * feverChargeBoost);
                }
                soundEngine.playNearMiss(2);
                spawnShockwave(sim.playerX, sim.playerY, '#7DD3FC', 64, 2.2, 0.34);
                spawnFloatingText(sim.playerX, sim.playerY - 26, `Esquiva de Zeus +${dodgePts}`, '#7DD3FC');
                activateFeverIfReady();
              }
            }
            if (bolt.strikeTimer <= 0) {
              sim.zeusBolts.splice(i, 1);
            }
          }
        }

        // Particles, shockwaves & floating texts
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.life -= dt;
          if (p.life <= 0) sim.particles.splice(i, 1);
        }

        for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
          const sw = sim.shockwaves[i];
          sw.life -= dt;
          const t = 1 - Math.max(0, sw.life / sw.maxLife);
          sw.radius = 8 + (sw.maxRadius - 8) * (1 - Math.pow(1 - t, 3));
          if (sw.life <= 0) sim.shockwaves.splice(i, 1);
        }

        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          const ft = sim.floatingTexts[i];
          ft.y -= 44 * dt;
          ft.life -= dt;
          if (ft.life <= 0) sim.floatingTexts.splice(i, 1);
        }

        if (collidedFatal) {
          const summary = onRunFinishedRef.current({
            score: Math.round(sim.score),
            distance: Math.round(sim.distance),
            shards: sim.shards,
            sunTarget: sim.sunTarget,
            sunLevel: sim.sunLevel,
            reachedSun: false,
            maxCombo: sim.maxCombo,
            nearMisses: sim.nearMisses,
            portalsPassed: sim.portalsPassed,
            obstaclesDodged: sim.obstaclesDodged,
            modeId: activeModeId,
          });
          setLastSummary(summary);
          onGameStateChangeRef.current('GAME_OVER');
        }

        sim.hudSyncAcc += dt;
        if (sim.hudSyncAcc >= 0.065 || collidedFatal || sim.sunApproach) {
          sim.hudSyncAcc = 0;
          setHud({
            score: Math.round(sim.score),
            distance: Math.round(sim.distance),
            shards: sim.shards,
            sunTarget: sim.sunTarget,
            sunLevel: sim.sunLevel,
            biomeName: biome.name,
            sunApproach: sim.sunApproach,
            combo: sim.combo,
            comboTimer: sim.comboTimer / COMBO_WINDOW,
            hasShield: sim.hasShield,
            magnetActive: sim.magnetTimer > 0,
            feverRatio: sim.feverTimer > 0 ? sim.feverTimer / feverDurationMax : sim.feverCharge,
            feverActive: sim.feverTimer > 0,
            nearMissChain: sim.nearMissChain,
            portalChain: sim.portalChain,
            boreasDir: sim.boreasTimer > 0 ? sim.boreasDir : 0,
            dashCooldownRatio: sim.dashCooldown / dashCooldownMax,
            dashActive: sim.dashTimer > 0,
          });
        }
      } else if (state === 'TITLE_MENU') {
        sim.elapsed += dt;
        sim.sunY = 66 + Math.sin(sim.elapsed * 1.1) * 5;
        sim.sunProgressSmooth = 0.45;
        sim.playerX = sim.width / 2 + Math.sin(sim.elapsed * 1.35) * 38;
        sim.playerY = sim.height * 0.72 + Math.cos(sim.elapsed * 2.1) * 7;
        sim.bankAngle = Math.cos(sim.elapsed * 1.35) * 0.16;

        for (const s of sim.stars) {
          s.y += s.speed * 0.45 * dt;
          s.phase += dt * 2.4;
          if (s.y > sim.height + 6) {
            s.y = -6;
            s.x = Math.random() * sim.width;
          }
        }
        for (const c of sim.clouds) {
          c.y += 40 * c.speedFactor * dt;
          if (c.y - c.height > sim.height + 30) {
            c.y = -c.height - 30;
            c.x = Math.random() * sim.width;
          }
        }
      } else if (state === 'GAME_OVER' || state === 'VICTORY') {
        sim.elapsed += dt;
        if (sim.shakeTime > 0) sim.shakeTime = Math.max(0, sim.shakeTime - dt);
        if (sim.screenFlash > 0) sim.screenFlash = Math.max(0, sim.screenFlash - dt * 1.4);
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) sim.particles.splice(i, 1);
        }
        for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
          const sw = sim.shockwaves[i];
          sw.life -= dt;
          const t = 1 - Math.max(0, sw.life / sw.maxLife);
          sw.radius = 8 + (sw.maxRadius - 8) * (1 - Math.pow(1 - t, 3));
          if (sw.life <= 0) sim.shockwaves.splice(i, 1);
        }
      }

      // --- RENDER ---
      ctx.save();
      ctx.scale(dpr, dpr);

      if (sim.shakeTime > 0) {
        const mag = sim.shakeMag * (sim.shakeTime / 0.35);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 1. Atmospheric Biome Sky Backdrop with 2.5D Altitude & Lateral Parallax
      const skyGrad = ctx.createLinearGradient(0, 0, 0, sim.height);
      skyGrad.addColorStop(0, biome.skyTop);
      skyGrad.addColorStop(0.5, biome.skyMid);
      skyGrad.addColorStop(1, biome.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, sim.width, sim.height);

      const bgImg = backdropImgRef.current;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
        const canvasRatio = sim.width / sim.height;
        const zoom = 1.14;
        let drawW = sim.width * zoom;
        let drawH = sim.height * zoom;
        if (canvasRatio > imgRatio) {
          drawH = drawW / imgRatio;
        } else {
          drawW = drawH * imgRatio;
        }
        // Subtle 2.5D horizontal parallax following Ícaro & vertical altitude climb toward the Sun
        const normX = (sim.playerX / Math.max(1, sim.width) - 0.5) * 2;
        const parallaxX = -normX * 14;
        const extraY = Math.max(0, drawH - sim.height);
        const altitudePan = (1 - sim.sunProgressSmooth) * extraY * 0.72;
        const offsetX = (sim.width - drawW) * 0.5 + parallaxX;
        const offsetY = -altitudePan;

        ctx.save();
        ctx.globalAlpha = biome.id === 'golden_cosmos' ? 0.55 : biome.ambientLightning ? 0.68 : 0.92;
        ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
        ctx.restore();

        // Biome color-grading veil
        const veil = ctx.createLinearGradient(0, 0, 0, sim.height);
        veil.addColorStop(0, biome.veilTop);
        veil.addColorStop(0.45, biome.veilMid);
        veil.addColorStop(1, biome.veilBottom);
        ctx.fillStyle = veil;
        ctx.fillRect(0, 0, sim.width, sim.height);
      }

      // Ambient distant sky lightning pulse in Tempestade de Zeus biome
      if (biome.ambientLightning && Math.sin(sim.elapsed * 3.7) > 0.96) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
        ctx.fillRect(0, 0, sim.width, sim.height * 0.55);
        ctx.restore();
      }

      // Zenith warmth glow intensifying as Ícaro ascends toward the Sun
      if (sim.sunProgressSmooth > 0.05) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const zenithGlow = ctx.createLinearGradient(0, 0, 0, sim.height * 0.65);
        zenithGlow.addColorStop(0, `rgba(${biome.rayColor}, ${(sim.sunProgressSmooth * 0.24).toFixed(2)})`);
        zenithGlow.addColorStop(1, `rgba(${biome.rayColor}, 0)`);
        ctx.fillStyle = zenithGlow;
        ctx.fillRect(0, 0, sim.width, sim.height * 0.65);
        ctx.restore();
      }

      // 1.5. Distant Silhouetted Floating Greek Temple Columns (Far Depth Layer on Outer Edges)
      for (const r of sim.ruins) {
        const rx = r.side === 'left' ? 14 : sim.width - 14;
        const dir = r.side === 'left' ? 1 : -1;
        ctx.save();
        ctx.translate(rx, r.y);
        ctx.scale(r.scale * dir, r.scale);
        ctx.globalAlpha = 0.26;

        ctx.fillStyle = '#241E3E';
        ctx.beginPath();
        ctx.moveTo(-26, 20);
        ctx.lineTo(36, 16);
        ctx.lineTo(20, 42);
        ctx.lineTo(-18, 46);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#33294F';
        ctx.fillRect(-10, -24, 11, 42);
        ctx.fillRect(-13, -28, 17, 4);
        if (r.variant !== 1) {
          ctx.fillRect(8, -14, 9, 31);
          ctx.fillRect(6, -18, 13, 4);
        }
        if (r.variant === 2) {
          ctx.fillRect(-14, -33, 34, 5);
        }

        ctx.strokeStyle = `rgba(${biome.cloudTop}, 0.55)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-13, -28);
        ctx.lineTo(4, -28);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Twinkling celestial stars & warm drifting solar dust motes (additive, boosted in Cosmos biome)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sim.stars) {
        const twinkle = Math.min(
          1,
          (0.22 + 0.62 * Math.abs(Math.sin(s.phase + sim.elapsed * 1.4))) * biome.starDensityBoost
        );
        ctx.fillStyle = s.warm
          ? `rgba(${biome.rayColor}, ${twinkle.toFixed(2)})`
          : `rgba(224, 231, 255, ${(twinkle * 0.9).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * (biome.starDensityBoost > 1.4 ? 1.25 : 1), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2.5. The Rising Sun ("O Sol") with biome-tinted volumetric god-rays
      drawSun(ctx, sim.width / 2, sim.sunY, sim.sunProgressSmooth, sim.sunApproach, sim.elapsed, biome);

      // 3. Painterly Volumetric Clouds (Far & Near Layers tinted per Biome)
      for (const c of sim.clouds) {
        ctx.save();
        ctx.translate(c.x, c.y);
        const hw = c.width * 0.5;
        const hh = c.height * 0.5;

        const cloudGrad = ctx.createLinearGradient(0, -hh * 1.4, 0, hh * 1.3);
        if (c.layer === 'near') {
          cloudGrad.addColorStop(0, `rgba(${biome.cloudTop}, ${(c.alpha * 1.15).toFixed(2)})`);
          cloudGrad.addColorStop(0.45, `rgba(${biome.cloudMid}, ${(c.alpha * 0.85).toFixed(2)})`);
          cloudGrad.addColorStop(1, `rgba(${biome.cloudBottom}, ${(c.alpha * 0.72).toFixed(2)})`);
        } else {
          cloudGrad.addColorStop(0, `rgba(${biome.cloudTop}, ${(c.alpha * 0.9).toFixed(2)})`);
          cloudGrad.addColorStop(1, `rgba(${biome.cloudBottom}, ${(c.alpha * 0.65).toFixed(2)})`);
        }

        ctx.fillStyle = cloudGrad;
        ctx.beginPath();
        ctx.roundRect(-hw, 0, c.width, hh * 1.2, hh);
        ctx.arc(-hw * 0.42, hh * 0.04, hh * 0.88, 0, Math.PI * 2);
        ctx.arc(-hw * 0.05, -hh * 0.34, hh * 1.18, 0, Math.PI * 2);
        ctx.arc(hw * 0.36, -hh * 0.06, hh * 0.92, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(${biome.cloudTop}, ${(c.alpha * 1.55).toFixed(2)})`;
        ctx.lineWidth = c.layer === 'near' ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(-hw * 0.05, -hh * 0.34, hh * 1.16, Math.PI * 1.18, Math.PI * 1.84);
        ctx.stroke();
        ctx.restore();
      }

      // 3.5. Vento de Bóreas sweeping crosswind ribbons
      if (state === 'PLAYING' && sim.boreasTimer > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        for (let i = 0; i < 10; i++) {
          const offset = (sim.elapsed * 420 * sim.boreasDir + i * 79) % (sim.width + 120);
          const wx = offset < -60 ? offset + sim.width + 120 : offset > sim.width + 60 ? offset - sim.width - 120 : offset;
          const wy = ((i * 73 + sim.elapsed * 95) % sim.height);
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + sim.boreasDir * 52, wy + 10);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Crisp Speed Streaks during Dash, Fúria Solar, Wind Boost, or Sun Ascent
      if (state === 'PLAYING' && (sim.dashTimer > 0 || sim.feverTimer > 0 || sim.windBoostTimer > 0 || sim.sunApproach)) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle =
          sim.feverTimer > 0
            ? 'rgba(253, 224, 71, 0.56)'
            : sim.dashTimer > 0 || sim.sunApproach
              ? 'rgba(254, 240, 138, 0.42)'
              : 'rgba(125, 211, 252, 0.35)';
        ctx.lineWidth = sim.feverTimer > 0 ? 2 : 1.6;
        ctx.lineCap = 'round';
        const streakCount = sim.feverTimer > 0 ? 16 : 11;
        for (let i = 0; i < streakCount; i++) {
          const lx = ((i * 47 + sim.elapsed * 90) % (sim.width - 20)) + 10;
          const ly = ((i * 113 + sim.elapsed * 1120) % (sim.height + 90)) - 45;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + (sim.feverTimer > 0 ? 60 : 48));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4.5. Solar Portals (Slalom Golden Gateways)
      for (const portal of sim.portals) {
        ctx.save();
        ctx.translate(portal.x, portal.y);
        ctx.globalCompositeOperation = 'lighter';
        const rx = portal.width * 0.5;
        const ry = 15;
        const glowGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, rx + 14);
        glowGrad.addColorStop(0, portal.passed ? 'rgba(255, 251, 235, 0.45)' : 'rgba(253, 224, 71, 0.32)');
        glowGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + 14, ry + 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer luminous ring
        ctx.strokeStyle = portal.passed ? 'rgba(255, 255, 255, 0.9)' : '#FDE047';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating inner shimmer arc
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 7, ry - 4, 0, portal.phase, portal.phase + Math.PI * 1.15);
        ctx.stroke();

        // Twin golden beacon pillars on left & right edge of portal
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(-rx, 0, 3.8, 0, Math.PI * 2);
        ctx.arc(rx, 0, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4.8. Zeus Lightning Bolts (Telegraphed Warning Column -> Jagged Strike)
      for (const bolt of sim.zeusBolts) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (bolt.warningTimer > 0) {
          const progressW = 1 - bolt.warningTimer / bolt.maxWarning;
          const pulse = 0.22 + Math.abs(Math.sin(sim.elapsed * (12 + progressW * 16))) * 0.28;
          ctx.fillStyle = `rgba(56, 189, 248, ${(pulse * 0.45).toFixed(2)})`;
          ctx.fillRect(bolt.x - bolt.width * 0.5, 0, bolt.width, sim.height);

          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.45 + progressW * 0.5).toFixed(2)})`;
          ctx.setLineDash([8, 8]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bolt.x, 0);
          ctx.lineTo(bolt.x, sim.height);
          ctx.stroke();
          ctx.setLineDash([]);

          // Top warning chevron emblem
          ctx.fillStyle = '#BAE6FD';
          ctx.beginPath();
          ctx.moveTo(bolt.x, 82);
          ctx.lineTo(bolt.x - 10, 64);
          ctx.lineTo(bolt.x + 10, 64);
          ctx.closePath();
          ctx.fill();
        } else {
          // Active electric strike!
          const strikeAlpha = Math.max(0, bolt.strikeTimer / 0.34);
          ctx.fillStyle = `rgba(125, 211, 252, ${(0.35 * strikeAlpha).toFixed(2)})`;
          ctx.fillRect(bolt.x - bolt.width * 0.65, 0, bolt.width * 1.3, sim.height);

          // Main white-hot jagged lightning bolt
          ctx.strokeStyle = `rgba(255, 255, 255, ${strikeAlpha.toFixed(2)})`;
          ctx.lineWidth = 5;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(bolt.x, 0);
          const segments = 14;
          for (let s = 1; s <= segments; s++) {
            const sy = (sim.height * s) / segments;
            const jitter = Math.sin(bolt.seed + s * 7.3 + sim.elapsed * 45) * 14;
            ctx.lineTo(bolt.x + jitter, sy);
          }
          ctx.stroke();

          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.85 * strikeAlpha).toFixed(2)})`;
          ctx.lineWidth = 10;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Luminous Faceted Collectibles (Solar Crystals, Aegis Shields, Zephyr Rings)
      for (const item of sim.collectibles) {
        ctx.save();
        ctx.translate(item.x, item.y);

        if (item.kind === 'shard') {
          const spin = Math.cos(item.phase);
          const scaleX = 0.66 + Math.abs(spin) * 0.38;

          // Additive golden halo + subtle 4-point star glint
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
          aura.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
          aura.addColorStop(0.5, 'rgba(251, 191, 36, 0.28)');
          aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();

          const glint = 10 + Math.sin(item.phase * 2) * 3;
          ctx.strokeStyle = 'rgba(255, 251, 235, 0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -glint - 6);
          ctx.lineTo(0, glint + 6);
          ctx.moveTo(-glint, 0);
          ctx.lineTo(glint, 0);
          ctx.stroke();
          ctx.restore();

          // 3D Multi-faceted Solar Crystal
          ctx.scale(scaleX, 1);
          // Left sunlit facet
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(0, 14);
          ctx.lineTo(-10, 0);
          ctx.closePath();
          ctx.fill();

          // Right amber shaded facet
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(10, 0);
          ctx.lineTo(0, 14);
          ctx.closePath();
          ctx.fill();

          // Inner white-hot specular core
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.lineTo(3.5, 0);
          ctx.lineTo(0, 8);
          ctx.lineTo(-3.5, 0);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(10, 0);
          ctx.lineTo(0, 14);
          ctx.lineTo(-10, 0);
          ctx.closePath();
          ctx.stroke();
        } else if (item.kind === 'shield') {
          const pulse = 1 + Math.sin(item.phase) * 0.08;
          ctx.scale(pulse, pulse);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const sGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
          sGlow.addColorStop(0, 'rgba(125, 211, 252, 0.55)');
          sGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = sGlow;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(item.phase * 0.5);
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 0.8);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 20, Math.PI, Math.PI * 1.8);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k - Math.PI / 2;
            const px = Math.cos(a) * 15;
            const py = Math.sin(a) * 15;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#F0F9FF';
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.kind === 'magnet') {
          const pulse = 1 + Math.sin(item.phase * 1.4) * 0.09;
          ctx.scale(pulse, pulse);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const mGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
          mGlow.addColorStop(0, 'rgba(249, 168, 212, 0.7)');
          mGlow.addColorStop(0.55, 'rgba(236, 72, 153, 0.3)');
          mGlow.addColorStop(1, 'rgba(236, 72, 153, 0)');
          ctx.fillStyle = mGlow;
          ctx.beginPath();
          ctx.arc(0, 0, 28, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(-item.phase * 0.85);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 19, 0.2, Math.PI - 0.2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 19, Math.PI + 0.2, Math.PI * 2 - 0.2);
          ctx.stroke();
          ctx.restore();

          // Glowing U-Magnet horseshoe glyph
          ctx.strokeStyle = '#F9A8D4';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 2, 8.5, Math.PI, 0, false);
          ctx.lineTo(8.5, 9);
          ctx.moveTo(-8.5, 2);
          ctx.lineTo(-8.5, 9);
          ctx.stroke();

          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(-10.5, 7, 4, 3.5);
          ctx.fillRect(6.5, 7, 4, 3.5);
        } else if (item.kind === 'wind') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, 15, 6.5, 0, item.phase, item.phase + Math.PI * 1.4);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(0, -4, 18, 7, 0, -item.phase, -item.phase + Math.PI);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }

      // 6. Sculpted 3D Mythological Obstacles (Floating Runic Monoliths & Live Lightning Storm Clouds)
      for (const ob of sim.obstacles) {
        ctx.save();
        ctx.translate(ob.x, ob.y);
        ctx.rotate(ob.rotation);

        if (ob.kind === 'monolith') {
          const hw = ob.width / 2;
          const hh = ob.height / 2;

          // Elevation drop shadow
          ctx.fillStyle = 'rgba(8, 10, 24, 0.36)';
          ctx.beginPath();
          ctx.moveTo(4, -hh + 8);
          ctx.lineTo(hw + 4, -hh * 0.35 + 8);
          ctx.lineTo(hw * 0.82 + 4, hh + 8);
          ctx.lineTo(-hw * 0.82 + 4, hh + 8);
          ctx.lineTo(-hw + 4, -hh * 0.35 + 8);
          ctx.closePath();
          ctx.fill();

          // Left sunlit stone bevel face
          const leftStone = ctx.createLinearGradient(-hw, -hh, 0, hh);
          leftStone.addColorStop(0, '#3B4266');
          leftStone.addColorStop(0.5, '#222845');
          leftStone.addColorStop(1, '#14192E');
          ctx.fillStyle = leftStone;
          ctx.beginPath();
          ctx.moveTo(0, -hh);
          ctx.lineTo(0, hh);
          ctx.lineTo(-hw * 0.82, hh);
          ctx.lineTo(-hw, -hh * 0.35);
          ctx.closePath();
          ctx.fill();

          // Right deep-shadow obsidian bevel face
          const rightStone = ctx.createLinearGradient(0, -hh, hw, hh);
          rightStone.addColorStop(0, '#232847');
          rightStone.addColorStop(1, '#0D1122');
          ctx.fillStyle = rightStone;
          ctx.beginPath();
          ctx.moveTo(0, -hh);
          ctx.lineTo(hw, -hh * 0.35);
          ctx.lineTo(hw * 0.82, hh);
          ctx.lineTo(0, hh);
          ctx.closePath();
          ctx.fill();

          // Glowing carved solar rune sigil pulsing inside monolith
          const runePulse = 0.45 + 0.35 * Math.sin(sim.elapsed * 3.8 + ob.seed);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(251, 191, 36, ${runePulse.toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, -hh * 0.56);
          ctx.lineTo(hw * 0.3, -hh * 0.12);
          ctx.lineTo(0, hh * 0.36);
          ctx.lineTo(-hw * 0.3, -hh * 0.12);
          ctx.closePath();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(0, -hh * 0.72);
          ctx.lineTo(0, hh * 0.62);
          ctx.stroke();
          ctx.restore();

          // Crisp golden top rim-light facing the Sun
          ctx.strokeStyle = 'rgba(254, 215, 170, 0.88)';
          ctx.lineWidth = 1.8;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(-hw * 0.88, hh * 0.4);
          ctx.lineTo(-hw, -hh * 0.35);
          ctx.lineTo(0, -hh);
          ctx.lineTo(hw, -hh * 0.35);
          ctx.stroke();

          // Orbiting tiny floating stone chips
          const chipA = sim.elapsed * 1.9 + ob.seed;
          ctx.fillStyle = '#333A5C';
          ctx.fillRect(Math.cos(chipA) * (hw + 6) - 2, Math.sin(chipA) * 6 + hh * 0.35, 4, 4);
        } else {
          // Animated Volumetric Storm Cloud with Crackling Internal Lightning
          const hw = ob.width / 2;
          const hh = ob.height / 2;
          const flashCycle = Math.sin(sim.elapsed * 8.5 + ob.seed * 3.1);
          const isFlashing = flashCycle > 0.86;

          // Subtle thunder aura when crackling
          if (isFlashing) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const flashGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, hw * 1.35);
            flashGlow.addColorStop(0, 'rgba(248, 113, 113, 0.36)');
            flashGlow.addColorStop(0.6, 'rgba(167, 139, 250, 0.18)');
            flashGlow.addColorStop(1, 'rgba(167, 139, 250, 0)');
            ctx.fillStyle = flashGlow;
            ctx.beginPath();
            ctx.arc(0, 0, hw * 1.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          const stormGrad = ctx.createLinearGradient(0, -hh, 0, hh);
          stormGrad.addColorStop(0, isFlashing ? '#3E3363' : '#2E2B4F');
          stormGrad.addColorStop(0.55, '#1B1F38');
          stormGrad.addColorStop(1, '#121326');
          ctx.fillStyle = stormGrad;

          ctx.beginPath();
          ctx.roundRect(-hw, -hh * 0.45, ob.width, ob.height * 0.82, 16);
          ctx.arc(-hw * 0.38, -hh * 0.32, hh * 0.66, 0, Math.PI * 2);
          ctx.arc(0, -hh * 0.56, hh * 0.78, 0, Math.PI * 2);
          ctx.arc(hw * 0.36, -hh * 0.34, hh * 0.64, 0, Math.PI * 2);
          ctx.fill();

          // Warm sunlit top highlight facing the Sun
          ctx.strokeStyle = 'rgba(253, 186, 116, 0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, -hh * 0.56, hh * 0.76, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();

          // Crimson danger underbelly glow
          ctx.strokeStyle = isFlashing ? 'rgba(254, 202, 202, 0.95)' : 'rgba(248, 113, 113, 0.72)';
          ctx.lineWidth = isFlashing ? 2.2 : 1.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-hw + 12, hh * 0.32);
          ctx.lineTo(hw - 12, hh * 0.32);
          ctx.stroke();

          // Live jagged lightning bolt crackling out of storm belly
          if (isFlashing) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const bx = Math.sin(ob.seed) * (hw * 0.35);
            ctx.moveTo(bx, hh * 0.05);
            ctx.lineTo(bx - 6, hh * 0.45);
            ctx.lineTo(bx + 4, hh * 0.52);
            ctx.lineTo(bx - 3, hh * 0.98);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.restore();
      }

      // 6.5. Drifting golden feathers / embers / stars behind Ícaro
      for (const f of sim.feathers) {
        const alpha = Math.max(0, f.life / f.maxLife) * 0.9;
        ctx.save();
        if (f.shape !== 'feather') {
          ctx.globalCompositeOperation = 'lighter';
        }
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        if (f.shape === 'star') {
          ctx.beginPath();
          ctx.moveTo(0, -5.5);
          ctx.lineTo(1.6, -1.6);
          ctx.lineTo(5.5, 0);
          ctx.lineTo(1.6, 1.6);
          ctx.lineTo(0, 5.5);
          ctx.lineTo(-1.6, 1.6);
          ctx.lineTo(-5.5, 0);
          ctx.lineTo(-1.6, -1.6);
          ctx.closePath();
          ctx.fill();
        } else if (f.shape === 'ember') {
          ctx.beginPath();
          ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, 6, 2.1, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Dual Additive Wingtip Light Ribbons (Outer Glow + Crisp White-Gold Filament Core)
      if (sim.trail.length > 1 && state !== 'GAME_OVER' && state !== 'VICTORY') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let i = 1; i < sim.trail.length; i++) {
          const prev = sim.trail[i - 1];
          const curr = sim.trail[i];
          const ratio = i / sim.trail.length;
          const alpha = Math.max(0, curr.life / 0.38) * 0.65;
          const baseWidth = ratio * (sim.dashTimer > 0 || sim.sunApproach ? 6.2 : 3.6);

          // Outer colored light ribbon
          ctx.strokeStyle = activeSkin.trailColor.replace(/[\d.]+\)$/, `${alpha.toFixed(2)})`);
          ctx.lineWidth = baseWidth;
          ctx.beginPath();
          ctx.moveTo(prev.lx, prev.ly);
          ctx.lineTo(curr.lx, curr.ly);
          ctx.moveTo(prev.rx, prev.ry);
          ctx.lineTo(curr.rx, curr.ry);
          ctx.stroke();

          // Inner luminous core filament
          ctx.strokeStyle = `rgba(255, 251, 235, ${(alpha * 0.72).toFixed(2)})`;
          ctx.lineWidth = Math.max(0.8, baseWidth * 0.36);
          ctx.beginPath();
          ctx.moveTo(prev.lx, prev.ly);
          ctx.lineTo(curr.lx, curr.ly);
          ctx.moveTo(prev.rx, prev.ry);
          ctx.lineTo(curr.rx, curr.ry);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 8. Ícaro Winged Arrow Character (+ Magnet / Fúria Solar active field)
      if (state !== 'GAME_OVER' && state !== 'VICTORY') {
        if (sim.magnetTimer > 0 && state === 'PLAYING') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(sim.playerX, sim.playerY);
          const mRing = 50 + Math.sin(sim.elapsed * 8) * 5;
          ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([8, 8]);
          ctx.rotate(sim.elapsed * 2.4);
          ctx.beginPath();
          ctx.arc(0, 0, mRing, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        drawIcarusArrow(
          ctx,
          sim.playerX,
          sim.playerY,
          sim.bankAngle,
          activeSkin,
          sim.dashTimer > 0 || sim.feverTimer > 0 || sim.sunApproach,
          sim.hasShield,
          sim.invulnTimer,
          sim.sunProgressSmooth,
          sim.elapsed
        );
      }

      // 8.5. Additive Shockwave Impact Rings
      if (sim.shockwaves.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const sw of sim.shockwaves) {
          const alpha = Math.max(0, sw.life / sw.maxLife) * 0.82;
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth * (sw.life / sw.maxLife + 0.35);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 9. Additive Glow Particles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of sim.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 10. Floating score & combo texts with crisp shadow
      for (const ft of sim.floatingTexts) {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 12, 24, 0.85)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 11. Subtle Cinematic Edge Vignette + Impact Screen Flash
      const vignette = ctx.createRadialGradient(
        sim.width * 0.5,
        sim.height * 0.45,
        sim.width * 0.36,
        sim.width * 0.5,
        sim.height * 0.5,
        sim.height * 0.78
      );
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(1, 'rgba(8, 10, 22, 0.34)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, sim.width, sim.height);

      if (sim.feverTimer > 0 && state === 'PLAYING') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const feverPulse = 0.22 + Math.sin(sim.elapsed * 14) * 0.08;
        const borderGlow = ctx.createRadialGradient(
          sim.width * 0.5,
          sim.height * 0.5,
          sim.width * 0.34,
          sim.width * 0.5,
          sim.height * 0.5,
          sim.height * 0.66
        );
        borderGlow.addColorStop(0, 'rgba(251, 191, 36, 0)');
        borderGlow.addColorStop(1, `rgba(251, 191, 36, ${feverPulse.toFixed(2)})`);
        ctx.fillStyle = borderGlow;
        ctx.fillRect(0, 0, sim.width, sim.height);
        ctx.restore();
      }

      if (sim.screenFlash > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.42, sim.screenFlash);
        ctx.fillStyle = sim.screenFlashColor;
        ctx.fillRect(0, 0, sim.width, sim.height);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [spawnFloatingText, spawnParticles, spawnShockwave]);

  const updateTargetFromClientX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = clientX - rect.left;
    simRef.current.targetX = Math.max(26, Math.min(rect.width - 26, relX));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    simRef.current.pointerActive = true;
    updateTargetFromClientX(e.clientX);

    const now = performance.now();
    if (now - simRef.current.lastTapTime < 280) {
      triggerDash();
    }
    simRef.current.lastTapTime = now;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING' || !simRef.current.pointerActive) return;
    updateTargetFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    simRef.current.pointerActive = false;
  };

  const dashReady = hud.dashCooldownRatio <= 0.01 && !hud.sunApproach;
  const dashArcOffset = 125.6 * hud.dashCooldownRatio;
  const sunRatio = Math.min(1, hud.shards / Math.max(1, hud.sunTarget));

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none touch-none bg-[#131A36]"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block w-full h-full cursor-ew-resize"
        aria-label="Área jogável de Ícaro rumo ao Sol"
      />

      {/* TOP IN-GAME HUD */}
      {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-4 bg-gradient-to-b from-[#0D111A]/85 via-[#0D111A]/40 to-transparent">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums leading-none">
                  {hud.score.toLocaleString('pt-BR')}
                </span>
                {hud.feverActive && (
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-300">
                    <FuryFlameIcon className="h-3.5 w-3.5" />
                    2x
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-200/95 tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <SolarDiscIcon className="h-3.5 w-3.5" />
                  {hud.shards}/{hud.sunTarget}
                </span>
                <span aria-hidden="true">·</span>
                <span>Sol {hud.sunLevel}</span>
                {hud.combo > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-400 font-semibold">{hud.combo}x</span>
                  </>
                )}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-300/85 truncate max-w-[190px]">
                {hud.biomeName}
              </div>

              {/* Progresso até o Sol */}
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-200 transition-transform duration-150 origin-left"
                    style={{ transform: `scaleX(${Math.max(0.03, sunRatio)})` }}
                  />
                </div>
                <span className="text-[11px] font-medium text-amber-200/90 tabular-nums">
                  {hud.sunApproach ? 'Alcançando!' : `${Math.round(sunRatio * 100)}%`}
                </span>
              </div>

              {/* Barra compacta de Fúria Solar */}
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1 w-32 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-transform duration-100 origin-left ${
                      hud.feverActive
                        ? 'bg-gradient-to-r from-yellow-200 via-amber-300 to-orange-400'
                        : 'bg-gradient-to-r from-orange-500 to-amber-300'
                    }`}
                    style={{ transform: `scaleX(${Math.max(0.02, hud.feverRatio)})` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-semibold tracking-wide tabular-nums ${
                    hud.feverActive ? 'text-yellow-200' : 'text-orange-200/80'
                  }`}
                >
                  {hud.feverActive ? 'FÚRIA 2x' : 'Fúria'}
                </span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {hud.boreasDir !== 0 && (
                <div
                  className="mr-1 flex items-center gap-1 text-xs font-medium text-sky-200"
                  aria-label="Vento de Bóreas ativo"
                >
                  <WindGustIcon className="h-4 w-4" />
                  <span>{hud.boreasDir > 0 ? '→' : '←'}</span>
                </div>
              )}
              {hud.magnetActive && (
                <div
                  className="mr-1 flex items-center gap-1 text-xs font-medium text-pink-300"
                  aria-label="Ímã solar ativo"
                >
                  <MagnetBadgeIcon className="h-4 w-4" />
                  <span>Ímã</span>
                </div>
              )}
              {hud.hasShield && (
                <div
                  className="mr-1 flex items-center gap-1 text-xs font-medium text-sky-300"
                  aria-label="Escudo ativo"
                >
                  <ShieldBadgeIcon className="h-4 w-4" />
                  <span>Escudo</span>
                </div>
              )}
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={progress.soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D111A]/65 text-slate-100 backdrop-blur-md border border-white/10 hover:bg-[#0D111A]/85 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {progress.soundEnabled ? (
                  <SoundWaveIcon className="h-4 w-4" />
                ) : (
                  <SoundMuteIcon className="h-4 w-4 text-slate-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onGameStateChange(gameState === 'PLAYING' ? 'PAUSED' : 'PLAYING');
                }}
                aria-label={gameState === 'PLAYING' ? 'Pausar jogo' : 'Retomar jogo'}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D111A]/65 text-slate-100 backdrop-blur-md border border-white/10 hover:bg-[#0D111A]/85 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {gameState === 'PLAYING' ? (
                  <PauseBarsIcon className="h-4 w-4" />
                ) : (
                  <PlayChevronIcon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ERGONOMIC THUMB DASH BUTTON */}
      {gameState === 'PLAYING' && !hud.sunApproach && (
        <div className="absolute bottom-5 right-4 z-20 flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={triggerDash}
            disabled={!dashReady}
            aria-label="Ativar Impulso Solar"
            className={`relative flex h-14 w-14 items-center justify-center rounded-full backdrop-blur-md transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-400 ${
              dashReady
                ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400'
                : 'bg-[#0D111A]/75 text-slate-400 border border-white/10'
            }`}
          >
            {!dashReady && (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                viewBox="0 0 48 48"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="rgba(245, 158, 11, 0.2)"
                  strokeWidth="3"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3"
                  strokeDasharray="125.6"
                  strokeDashoffset={dashArcOffset}
                  strokeLinecap="round"
                />
              </svg>
            )}
            <DashBoltIcon className="h-5 w-5" />
          </button>
          <span className="text-[11px] font-medium text-slate-200/85 drop-shadow">
            {dashReady ? 'Impulso' : 'Recarga'}
          </span>
        </div>
      )}

      {/* TITLE MENU OVERLAY */}
      {gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 bg-gradient-to-t from-[#0D111A]/88 via-[#0D111A]/18 to-[#0D111A]/48">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-200/90 tabular-nums">
              <span>Recorde {progress.bestScore.toLocaleString('pt-BR')}</span>
              <span className="mx-2 text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-300">{progress.totalShards} frag.</span>
              {progress.sunStreak > 0 && (
                <>
                  <span className="mx-2 text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-emerald-300">Sequência {progress.sunStreak}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={progress.soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D111A]/60 text-slate-100 backdrop-blur-md border border-white/10 hover:bg-[#0D111A]/85 transition-colors"
            >
              {progress.soundEnabled ? (
                <SoundWaveIcon className="h-4 w-4" />
              ) : (
                <SoundMuteIcon className="h-4 w-4 text-slate-400" />
              )}
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-b from-[#1E2440]/92 to-[#111626]/95 p-2 shadow-xl shadow-black/40">
              {icarusDataUrl ? (
                <img
                  src={icarusDataUrl}
                  alt="Personagem Ícaro com asas douradas"
                  referrerPolicy="no-referrer"
                  style={{ filter: getSkinFilterCss(skin.id) }}
                  className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(245,158,11,0.35)]"
                />
              ) : (
                <SolarWingCrest className="h-16 w-16" />
              )}
            </div>

            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Voo de Ícaro
            </h2>
            <p className="mt-2 max-w-[270px] text-sm leading-relaxed text-slate-200/90">
              Guie as asas aladas de Icarus, recolha {targetPointsForSunLevel(1)} pontos de luz e suba até alcançar o Sol.
            </p>
          </div>

          <div className="space-y-3">
            {/* Seletor compacto de Modo de Voo / Desafio */}
            <div className="rounded-xl bg-[#0D111A]/75 border border-white/10 p-2 backdrop-blur-md">
              <div className="grid grid-cols-4 gap-1">
                {GAME_MODES.map((m) => {
                  const active = m.id === modeId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onModeChange(m.id);
                      }}
                      className={`h-8 rounded-lg px-1.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 px-1 text-center text-[11px] text-slate-300/90">
                {(GAME_MODES.find((m) => m.id === modeId) ?? GAME_MODES[0]).description}
              </p>
            </div>

            {/* Mini Menu Principal: Entrar no Jogo + Loja */}
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => startGame(1)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <PlayChevronIcon className="h-4 w-4" />
                <span className="whitespace-nowrap">Entrar no Jogo</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuShopOpen(true);
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#151C2C]/90 px-5 text-sm font-semibold text-slate-100 border border-white/15 backdrop-blur-md hover:bg-[#1E273D] active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <TreasuryIcon className="h-4 w-4 text-amber-400" />
                <span className="whitespace-nowrap">Loja & Poderes</span>
                <span className="font-mono text-xs text-amber-300 tabular-nums">
                  · {progress.totalShards} frag.
                </span>
              </button>
            </div>

            <div className="text-center text-xs text-slate-300/85">
              Arraste com o dedo ou use ← → · Toque duplo ou Espaço para Impulso
            </div>
          </div>
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {gameState === 'PAUSED' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 bg-[#0D111A]/80 backdrop-blur-sm">
          <h3 className="font-display text-2xl font-bold text-white">Jogo Pausado</h3>
          <p className="mt-1.5 text-sm text-slate-300 tabular-nums">
            {hud.shards}/{hud.sunTarget} pontos · Sol {hud.sunLevel}
          </p>

          <div className="mt-6 flex w-full max-w-[240px] flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onGameStateChange('PLAYING');
              }}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <PlayChevronIcon className="h-4 w-4" />
              <span className="whitespace-nowrap">Continuar</span>
            </button>

            <button
              type="button"
              onClick={() => startGame(sunLevel)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-800/90 px-5 text-sm font-medium text-slate-100 border border-slate-700 hover:bg-slate-700 transition-colors"
            >
              <RestartOrbitIcon className="h-4 w-4" />
              <span className="whitespace-nowrap">Reiniciar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onGameStateChange('TITLE_MENU');
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141A26]/90 px-5 text-sm font-medium text-slate-300 border border-slate-800 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <TempleHomeIcon className="h-4 w-4" />
              <span className="whitespace-nowrap">Menu Principal</span>
            </button>
          </div>
        </div>
      )}

      {/* VICTORY OVERLAY — ÍCARO CHEGOU AO SOL! */}
      {gameState === 'VICTORY' && lastSummary && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 bg-gradient-to-b from-[#2A1D0E]/92 via-[#121726]/92 to-[#0D111A]/95 backdrop-blur-md">
          <div className="pt-4 text-center">
            <div className="mx-auto mb-2.5 flex items-center justify-center">
              <SolarVictoryMedallion className="h-16 w-16" />
            </div>
            <div className="text-xs font-semibold text-amber-300">
              Sol {lastSummary.sunLevel} Alcançado · +{15 + Math.min(25, progress.sunStreak * 5)} frag. de bônus
              {progress.sunStreak >= 2 ? ` · Sequência ${progress.sunStreak}` : ''}
            </div>
            <h3 className="mt-1 font-display text-2xl font-bold text-white">
              Ícaro Chegou ao Sol!
            </h3>
            <div className="mt-2 font-mono text-4xl font-bold tracking-tight text-amber-400 tabular-nums">
              {lastSummary.score.toLocaleString('pt-BR')}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {lastSummary.isNewBest ? 'Novo Recorde Pessoal' : 'Pontuação da ascensão'}
            </div>
          </div>

          <div className="my-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#151C2C] p-4 border border-amber-500/25">
              <div>
                <div className="text-xs text-slate-400">Pontos de Luz</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-amber-300 tabular-nums">
                  {lastSummary.shards}/{lastSummary.sunTarget}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Distância</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                  {lastSummary.distance} m
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Maior Combo</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                  {lastSummary.maxCombo}x
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Raspões</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                  {lastSummary.nearMisses}
                </div>
              </div>
            </div>

            {lastSummary.newlyCompletedMissions.length > 0 && (
              <div className="rounded-xl bg-emerald-950/50 border border-emerald-800/60 px-3.5 py-2.5 text-xs text-emerald-200">
                <span className="font-semibold text-emerald-300">Missão concluída: </span>
                {lastSummary.newlyCompletedMissions
                  .map((id) => MISSIONS.find((m) => m.id === id)?.title)
                  .filter(Boolean)
                  .join(', ')}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => startGame(lastSummary.sunLevel + 1)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-[0.98] transition-all"
            >
              <span className="whitespace-nowrap">
                Próximo Sol (Nível {lastSummary.sunLevel + 1})
              </span>
              <ArrowNextIcon className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuShopOpen(true);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-800/85 px-3 text-xs font-semibold text-slate-100 border border-slate-700/80 hover:bg-slate-800 transition-colors"
              >
                <TreasuryIcon className="h-3.5 w-3.5 text-amber-400" />
                <span className="whitespace-nowrap">Loja ({progress.totalShards})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onGameStateChange('TITLE_MENU');
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#141A26]/90 px-3 text-xs font-medium text-slate-300 border border-slate-800 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <TempleHomeIcon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {gameState === 'GAME_OVER' && lastSummary && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 bg-[#0D111A]/88 backdrop-blur-md">
          <div className="pt-4 text-center">
            {lastSummary.isNewBest && (
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                <SolarDiscIcon className="h-3.5 w-3.5" />
                <span>Novo Recorde Pessoal</span>
              </div>
            )}
            <h3 className="font-display text-2xl font-bold text-white">Queda de Ícaro</h3>
            <div className="mt-2 font-mono text-4xl font-bold tracking-tight text-amber-400 tabular-nums">
              {lastSummary.score.toLocaleString('pt-BR')}
            </div>
            <div className="mt-1 text-xs text-slate-300 tabular-nums">
              {!lastSummary.isNewBest &&
              progress.bestScore > lastSummary.score &&
              progress.bestScore - lastSummary.score <= Math.max(150, progress.bestScore * 0.2) ? (
                <span className="text-amber-300 font-medium">
                  Quase! Faltaram só {(progress.bestScore - lastSummary.score).toLocaleString('pt-BR')} pts para bater seu Recorde
                </span>
              ) : Math.max(0, lastSummary.sunTarget - lastSummary.shards) <= 4 ? (
                <span className="text-amber-300 font-medium">
                  Quase lá! Faltaram só {Math.max(0, lastSummary.sunTarget - lastSummary.shards)} pontos para chegar ao Sol {lastSummary.sunLevel}
                </span>
              ) : (
                <span className="text-slate-400">
                  Faltaram {Math.max(0, lastSummary.sunTarget - lastSummary.shards)} pontos para chegar ao Sol {lastSummary.sunLevel}
                </span>
              )}
            </div>
          </div>

          <div className="my-4 space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#151C2C] p-4 border border-slate-800">
              <div>
                <div className="text-xs text-slate-400">Pontos de Luz</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-amber-300 tabular-nums">
                  {lastSummary.shards}/{lastSummary.sunTarget}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Distância</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                  {lastSummary.distance} m
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Maior Combo</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                  {lastSummary.maxCombo}x
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Raspões</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                  {lastSummary.nearMisses}
                </div>
              </div>
            </div>

            {lastSummary.newlyCompletedMissions.length > 0 && (
              <div className="rounded-xl bg-emerald-950/50 border border-emerald-800/60 px-3.5 py-2.5 text-xs text-emerald-200">
                <span className="font-semibold text-emerald-300">Missão concluída: </span>
                {lastSummary.newlyCompletedMissions
                  .map((id) => MISSIONS.find((m) => m.id === id)?.title)
                  .filter(Boolean)
                  .join(', ')}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => startGame(lastSummary.sunLevel)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-[0.98] transition-all"
            >
              <RestartOrbitIcon className="h-4 w-4" />
              <span className="whitespace-nowrap">Voar de Novo</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuShopOpen(true);
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-800/85 px-3 text-xs font-semibold text-slate-100 border border-slate-700/80 hover:bg-slate-800 transition-colors"
              >
                <TreasuryIcon className="h-3.5 w-3.5 text-amber-400" />
                <span className="whitespace-nowrap">Loja ({progress.totalShards})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onGameStateChange('TITLE_MENU');
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#141A26]/90 px-3 text-xs font-medium text-slate-300 border border-slate-800 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <TempleHomeIcon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">Menu</span>
              </button>
            </div>

            <div className="text-center text-[11px] text-slate-400">
              Pressione Espaço ou Enter para reiniciar na hora
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME MINI LOJA OVERLAY (ACESSÍVEL DIRETO DO MINI MENU) */}
      {menuShopOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Loja de Ícaro"
          className="absolute inset-0 z-40 flex flex-col bg-[#0D111A]/96 backdrop-blur-md"
        >
          {/* Cabeçalho da Mini Loja */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 px-4 py-3.5">
            <div>
              <h3 className="font-display text-base font-bold text-white leading-tight">
                Loja de Ícaro
              </h3>
              <div className="mt-0.5 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                {progress.totalShards} fragmentos disponíveis
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMenuShopOpen(false);
              }}
              aria-label="Fechar loja"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/90 text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <CloseCrossIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Abas da Mini Loja: Skins & Asas | Poderes */}
          <div className="px-4 pt-3 pb-2">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#141A26] p-1 border border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuShopTab('skins');
                }}
                className={`flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  menuShopTab === 'skins'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <WingCrestIcon className="h-3.5 w-3.5" />
                <span>Skins & Asas</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuShopTab('upgrades');
                }}
                className={`flex h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  menuShopTab === 'upgrades'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ForgeEmblemIcon className="h-3.5 w-3.5" />
                <span>Poderes</span>
              </button>
            </div>
          </div>

          {/* Lista rolável da Mini Loja */}
          <div className="flex-1 overflow-y-auto px-4 py-2 space-y-2.5 studio-scroll">
            {menuShopTab === 'skins'
              ? GLIDER_SKINS.map((s) => {
                  const unlocked = progress.unlockedSkins.includes(s.id);
                  const equipped = progress.selectedSkinId === s.id;
                  const isPremium = s.tier === 'premium';
                  const canAfford = progress.totalShards >= s.cost;

                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-3 rounded-xl p-3 border transition-colors ${
                        equipped
                          ? 'bg-[#192236] border-amber-500/60'
                          : 'bg-[#141A26] border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#0B0F17] border border-slate-800 p-1">
                          {icarusDataUrl ? (
                            <img
                              src={icarusDataUrl}
                              alt={s.name}
                              referrerPolicy="no-referrer"
                              style={{ filter: getSkinFilterCss(s.id) }}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span
                              className="h-4 w-4 rounded-full"
                              style={{ backgroundColor: s.primaryColor }}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{s.name}</div>
                          <div className="text-[11px] text-amber-200/80 truncate">{s.vfxLabel}</div>
                          <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                            {unlocked
                              ? equipped
                                ? 'Equipada'
                                : 'Desbloqueada'
                              : isPremium
                                ? `Premium · ${s.priceBrl}`
                                : `${s.cost} frag.`}
                          </div>
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          disabled={equipped}
                          onClick={() => {
                            soundEngine.playClick();
                            onSelectSkin(s.id);
                          }}
                          className={`h-8 shrink-0 rounded-lg px-3 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                            equipped
                              ? 'bg-slate-800 text-amber-400 cursor-default'
                              : 'bg-slate-100 text-slate-950 hover:bg-white'
                          }`}
                        >
                          {equipped ? 'Em Uso' : 'Equipar'}
                        </button>
                      ) : isPremium ? (
                        <button
                          type="button"
                          onClick={() => onUnlockSkin(s)}
                          className="h-8 shrink-0 rounded-lg bg-emerald-400 px-2.5 text-[11px] font-bold text-slate-950 hover:bg-emerald-300 whitespace-nowrap transition-colors"
                        >
                          {s.priceBrl}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onUnlockSkin(s)}
                          className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                            canAfford
                              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <PadlockIcon className="h-3 w-3" />
                          <span>{s.cost}</span>
                        </button>
                      )}
                    </div>
                  );
                })
              : UPGRADES.map((up) => {
                  const level = progress.upgrades[up.id] ?? 0;
                  const isMax = level >= up.maxLevel;
                  const nextCost = isMax ? 0 : up.costs[level];
                  const canAfford = !isMax && progress.totalShards >= nextCost;

                  return (
                    <div
                      key={up.id}
                      className={`rounded-xl p-3 border ${
                        isMax
                          ? 'bg-[#15221D] border-emerald-500/45'
                          : 'bg-[#141A26] border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <AbilityMedallion id={up.id} size="sm" />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white">{up.name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400">{up.effectPerLevel}</div>
                          </div>
                        </div>
                        {isMax ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-400">
                            <SealCheckIcon className="h-3.5 w-3.5" />
                            Máx
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyUpgrade(up)}
                            className={`h-8 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                              canAfford
                                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {nextCost} frag.
                          </button>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center gap-1">
                        {Array.from({ length: up.maxLevel }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1 flex-1 rounded-full ${
                              idx < level ? 'bg-amber-400' : 'bg-slate-800'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 font-mono text-[10px] text-slate-400 tabular-nums">
                          {level}/{up.maxLevel}
                        </span>
                      </div>
                    </div>
                  );
                })}
          </div>

          {/* Rodapé da Mini Loja */}
          <div className="border-t border-slate-800/90 p-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMenuShopOpen(false);
                startGame(1);
              }}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
            >
              <PlayChevronIcon className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">Entrar no Jogo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setMenuShopOpen(false);
                onOpenHangar();
              }}
              className="flex h-10 items-center justify-center rounded-xl bg-slate-800 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              Painel Completo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
