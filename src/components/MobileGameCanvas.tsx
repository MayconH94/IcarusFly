import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  GameState,
  GliderSkin,
  MISSIONS,
  PhysicsConfig,
  PlayerProgress,
  RunSummary,
} from '../types/game';
import {
  getSkinFilterCss,
  loadProcessedIcarusSprite,
  ProcessedIcarusSprite,
} from '../utils/icarusSprite';
import { soundEngine } from '../utils/sound';

const SKY_BACKDROP_SRC = '/src/assets/images/game_sky_backdrop_1798483595956.jpg';
const GLIDER_EMBLEM_SRC = '/src/assets/images/game_glider_emblem_1798483596714.jpg';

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
}

interface Collectible {
  id: number;
  x: number;
  y: number;
  radius: number;
  kind: 'shard' | 'shield' | 'wind';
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

interface HudSnapshot {
  score: number;
  distance: number;
  shards: number;
  sunTarget: number;
  sunLevel: number;
  sunApproach: boolean;
  combo: number;
  comboTimer: number;
  hasShield: boolean;
  dashCooldownRatio: number;
  dashActive: boolean;
}

interface MobileGameCanvasProps {
  gameState: GameState;
  onGameStateChange: (next: GameState) => void;
  physics: PhysicsConfig;
  skin: GliderSkin;
  progress: PlayerProgress;
  onToggleSound: () => void;
  onRunFinished: (summary: Omit<RunSummary, 'isNewBest' | 'newlyCompletedMissions'>) => RunSummary;
  onOpenHangar: () => void;
}

const DASH_DURATION = 0.42;
const DASH_COOLDOWN = 3.2;
const COMBO_WINDOW = 2.6;

function targetPointsForSunLevel(level: number): number {
  return 16 + (level - 1) * 6;
}

export const MobileGameCanvas: React.FC<MobileGameCanvasProps> = ({
  gameState,
  onGameStateChange,
  physics,
  skin,
  progress,
  onToggleSound,
  onRunFinished,
  onOpenHangar,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);
  const icarusSpriteRef = useRef<ProcessedIcarusSprite | null>(null);
  const [icarusDataUrl, setIcarusDataUrl] = useState<string | null>(null);
  const [emblemError, setEmblemError] = useState(false);
  const [lastSummary, setLastSummary] = useState<RunSummary | null>(null);
  const [sunLevel, setSunLevel] = useState<number>(1);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    distance: 0,
    shards: 0,
    sunTarget: targetPointsForSunLevel(1),
    sunLevel: 1,
    sunApproach: false,
    combo: 1,
    comboTimer: 0,
    hasShield: false,
    dashCooldownRatio: 0,
    dashActive: false,
  });

  const gameStateRef = useRef<GameState>(gameState);
  const physicsRef = useRef<PhysicsConfig>(physics);
  const skinRef = useRef<GliderSkin>(skin);
  const onRunFinishedRef = useRef(onRunFinished);
  const onGameStateChangeRef = useRef(onGameStateChange);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    physicsRef.current = physics;
  }, [physics]);
  useEffect(() => {
    skinRef.current = skin;
  }, [skin]);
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
    score: 0,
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
    obstaclesDodged: 0,
    elapsed: 0,
    obstacleSpawnAcc: 0,
    shardSpawnAcc: 0,
    powerupSpawnAcc: 0,
    shakeTime: 0,
    shakeMag: 0,
    nextEntityId: 1,
    obstacles: [] as Obstacle[],
    collectibles: [] as Collectible[],
    particles: [] as Particle[],
    floatingTexts: [] as FloatingText[],
    clouds: [] as CloudLayer[],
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
    for (let i = 0; i < 7; i++) {
      clouds.push({
        x: Math.random() * w,
        y: (i / 7) * h + Math.random() * 40,
        width: 84 + Math.random() * 100,
        height: 26 + Math.random() * 18,
        speedFactor: 0.2 + (i % 3) * 0.14,
        alpha: 0.1 + (i % 3) * 0.05,
      });
    }
    simRef.current.clouds = clouds;

    const stars: StarMote[] = [];
    for (let i = 0; i < 28; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * (h * 0.65),
        radius: 0.9 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 8 + Math.random() * 16,
      });
    }
    simRef.current.stars = stars;
  }, []);

  const spawnParticles = useCallback(
    (x: number, y: number, color: string, count: number, speed = 130) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const mag = speed * (0.45 + Math.random() * 0.85);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75,
          size: 2.2 + Math.random() * 3.4,
          color,
        });
      }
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
    sim.hasShield = false;
    sim.invulnTimer = 0.5;
    sim.dashTimer = 0;
    sim.dashCooldown = 0;
    sim.windBoostTimer = 0;
    sim.score = 0;
    sim.distance = 0;
    sim.shards = 0;
    sim.combo = 1;
    sim.maxCombo = 1;
    sim.comboTimer = 0;
    sim.nearMisses = 0;
    sim.obstaclesDodged = 0;
    sim.elapsed = 0;
    sim.obstacleSpawnAcc = 0;
    sim.shardSpawnAcc = 0;
    sim.powerupSpawnAcc = 0;
    sim.shakeTime = 0;
    sim.shakeMag = 0;
    sim.obstacles = [];
    sim.collectibles = [];
    sim.particles = [];
    sim.floatingTexts = [];
    sim.trail = [];
    sim.feathers = [];
    sim.featherAcc = 0;
    setLastSummary(null);
    setHud({
      score: 0,
      distance: 0,
      shards: 0,
      sunTarget: nextTarget,
      sunLevel: nextLevel,
      sunApproach: false,
      combo: 1,
      comboTimer: 0,
      hasShield: false,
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

    sim.dashTimer = DASH_DURATION;
    sim.dashCooldown = DASH_COOLDOWN;
    sim.invulnTimer = Math.max(sim.invulnTimer, DASH_DURATION + 0.14);
    sim.shakeTime = 0.14;
    sim.shakeMag = 3.5;
    soundEngine.playDash();
    spawnParticles(sim.playerX, sim.playerY + 14, skinRef.current.primaryColor, 14, 170);
    spawnFloatingText(sim.playerX, sim.playerY - 28, 'Impulso!', '#FBBF24');
  }, [spawnFloatingText, spawnParticles]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        simRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        simRef.current.keys.right = true;
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (gameStateRef.current === 'PLAYING') {
          e.preventDefault();
          triggerDash();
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
  }, [triggerDash]);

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

    // Draw the rising radiant Sun at the top of the sky
    const drawSun = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      progressRatio: number,
      isApproach: boolean,
      time: number
    ) => {
      const clamped = Math.max(0, Math.min(1, progressRatio));
      const baseRadius = 24 + clamped * 28 + (isApproach ? 14 : 0);
      const outerGlowRadius = baseRadius * (2.6 + Math.sin(time * 3.5) * 0.14);

      ctx.save();
      ctx.translate(cx, cy);

      // Volumetric diagonal sun god-rays fanning down across the sky
      ctx.save();
      for (let i = -2; i <= 2; i++) {
        const rayAngle = i * 0.26 + Math.sin(time * 0.4 + i) * 0.04;
        const rayLen = 220 + clamped * 240;
        const rayWidth = 18 + clamped * 26;
        const rayGrad = ctx.createLinearGradient(
          0,
          0,
          Math.sin(rayAngle) * rayLen,
          Math.cos(rayAngle) * rayLen
        );
        rayGrad.addColorStop(0, `rgba(254, 240, 138, ${(0.08 + clamped * 0.12).toFixed(2)})`);
        rayGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
          Math.sin(rayAngle - 0.06) * rayLen - rayWidth * 0.3,
          Math.cos(rayAngle - 0.06) * rayLen
        );
        ctx.lineTo(
          Math.sin(rayAngle + 0.06) * rayLen + rayWidth * 0.3,
          Math.cos(rayAngle + 0.06) * rayLen
        );
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Broad warm solar atmosphere corona
      const corona = ctx.createRadialGradient(0, 0, baseRadius * 0.4, 0, 0, outerGlowRadius);
      corona.addColorStop(0, `rgba(254, 243, 199, ${0.55 + clamped * 0.4})`);
      corona.addColorStop(0.35, `rgba(251, 191, 36, ${0.32 + clamped * 0.35})`);
      corona.addColorStop(0.7, `rgba(245, 158, 11, ${0.12 + clamped * 0.15})`);
      corona.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(0, 0, outerGlowRadius, 0, Math.PI * 2);
      ctx.fill();

      // Rotating geometric sunbeams
      const rayCount = 12;
      ctx.save();
      ctx.rotate(time * (isApproach ? 0.65 : 0.25));
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.22 + clamped * 0.38})`;
      ctx.lineWidth = isApproach ? 2.5 : 1.6;
      for (let i = 0; i < rayCount; i++) {
        const a = (Math.PI * 2 * i) / rayCount;
        const inner = baseRadius + 6;
        const outer = baseRadius + 16 + (i % 2 === 0 ? 12 : 4) * (0.5 + clamped * 0.7);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
      ctx.restore();

      // Solid golden Sun disc
      const discGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, baseRadius);
      discGrad.addColorStop(0, '#FFFBEB');
      discGrad.addColorStop(0.55, '#FDE047');
      discGrad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = discGrad;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
      ctx.fill();

      // Bright destination ring when ready to reach the Sun
      if (isApproach) {
        const ringPulse = baseRadius + 10 + Math.sin(time * 9) * 4;
        ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, ringPulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    // Draw Ícaro as a crisp winged arrow ("setinha de Ícaro")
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

      // Subtle wingbeat motion so Ícaro feels alive
      const flap = Math.sin(time * (isDashing ? 18 : 9.5)) * 3.4;

      // Premium skin signature auras behind Ícaro
      if (activeSkin.vfxStyle === 'helios') {
        ctx.save();
        ctx.rotate(time * 0.9);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -4, 34, 0, Math.PI * 2);
        ctx.stroke();
        for (let r = 0; r < 8; r++) {
          const ra = (Math.PI / 4) * r;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ra) * 34, -4 + Math.sin(ra) * 34);
          ctx.lineTo(Math.cos(ra) * 42, -4 + Math.sin(ra) * 42);
          ctx.stroke();
        }
        ctx.restore();
      } else if (activeSkin.vfxStyle === 'astral') {
        ctx.save();
        ctx.rotate(-time * 0.6);
        ctx.strokeStyle = 'rgba(165, 180, 252, 0.5)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (activeSkin.vfxStyle === 'phoenix') {
        const flameGlow = ctx.createRadialGradient(0, 4, 6, 0, 4, 48);
        flameGlow.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
        flameGlow.addColorStop(0.55, 'rgba(220, 38, 38, 0.22)');
        flameGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = flameGlow;
        ctx.beginPath();
        ctx.arc(0, 4, 48, 0, Math.PI * 2);
        ctx.fill();
      }

      // Solar warmth aura around Ícaro (grows stronger near the Sun or during Dash)
      if (isDashing || sunProgress > 0.35) {
        const glowRadius = isDashing ? 48 : 32 + sunProgress * 14;
        const glowAlpha = isDashing ? 0.58 : sunProgress * 0.36;
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, glowRadius);
        glow.addColorStop(0, `rgba(251, 191, 36, ${glowAlpha.toFixed(2)})`);
        glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      const sprite = icarusSpriteRef.current;
      if (sprite) {
        const targetW = 82;
        const targetH = targetW * (sprite.height / Math.max(1, sprite.width));
        const wingBeat = Math.sin(time * (isDashing ? 16 : 8.5));
        const scaleX = 1 + wingBeat * 0.04;
        const scaleY = 1 - wingBeat * 0.025;

        // Crisp golden directional pointer chevron just above Ícaro's laurel crown
        ctx.save();
        ctx.strokeStyle = isDashing ? '#FFFBEB' : 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-7, -targetH * 0.48 - 4);
        ctx.lineTo(0, -targetH * 0.48 - 11);
        ctx.lineTo(7, -targetH * 0.48 - 4);
        ctx.stroke();
        ctx.restore();

        // Draw transparent cut-out Icarus sprite with subtle live wing-lift motion
        ctx.save();
        ctx.scale(scaleX, scaleY);
        const skinFilter = getSkinFilterCss(activeSkin.id);
        if (skinFilter !== 'none') {
          ctx.filter = skinFilter;
        }
        ctx.shadowColor = 'rgba(10, 14, 24, 0.45)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 6;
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

      // Protective hexagonal shield aura
      if (hasShield) {
        const pulse = 1 + Math.sin(time * 5) * 0.05;
        ctx.save();
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 2;
          const rx = Math.cos(a) * 38;
          const ry = Math.sin(a) * 38;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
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

      // --- UPDATE ---
      if (state === 'PLAYING') {
        sim.elapsed += dt;

        const targetProgress = Math.min(1, sim.shards / Math.max(1, sim.sunTarget));
        sim.sunProgressSmooth += (targetProgress - sim.sunProgressSmooth) * Math.min(1, dt * 4.5);

        const levelSpeedFactor = 1 + (sim.sunLevel - 1) * 0.1;
        const rampMultiplier =
          (1 + Math.min(1.15, (sim.elapsed / 55) * cfg.difficultyRamp)) * levelSpeedFactor;
        const dashFactor = sim.dashTimer > 0 ? cfg.dashImpulse : 1;
        const windFactor = sim.windBoostTimer > 0 ? 1.32 : 1;
        const worldSpeed = cfg.baseSpeed * rampMultiplier * dashFactor * windFactor;

        sim.distance += (worldSpeed * dt) / 18;
        sim.score += worldSpeed * dt * 0.055 * (sim.dashTimer > 0 ? 1.5 : 1);

        if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
        if (sim.dashTimer > 0) sim.dashTimer = Math.max(0, sim.dashTimer - dt);
        if (sim.dashCooldown > 0) sim.dashCooldown = Math.max(0, sim.dashCooldown - dt);
        if (sim.windBoostTimer > 0) sim.windBoostTimer = Math.max(0, sim.windBoostTimer - dt);
        if (sim.shakeTime > 0) sim.shakeTime = Math.max(0, sim.shakeTime - dt);

        if (sim.comboTimer > 0) {
          sim.comboTimer = Math.max(0, sim.comboTimer - dt);
          if (sim.comboTimer === 0) {
            sim.combo = 1;
          }
        }

        // Compute Sun Y position as Ícaro collects points
        const desiredSunY = sim.sunApproach
          ? sim.height * 0.23
          : -34 + sim.sunProgressSmooth * 108;
        sim.sunY += (desiredSunY - sim.sunY) * Math.min(1, dt * (sim.sunApproach ? 3.2 : 2.5));

        // Player horizontal movement
        const keyDir = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);
        if (keyDir !== 0) {
          sim.targetX += keyDir * (290 + cfg.lateralAgility * 22) * dt;
        }
        if (sim.sunApproach) {
          // Gently magnetize Ícaro horizontally toward the Sun center while ascending
          sim.targetX += (sim.width / 2 - sim.targetX) * Math.min(1, dt * 3.5);
          sim.playerY -= (sim.height * 0.42) * dt;
        }
        sim.targetX = Math.max(26, Math.min(sim.width - 26, sim.targetX));

        const prevX = sim.playerX;
        const lerpRate = 1 - Math.exp(-cfg.lateralAgility * dt);
        sim.playerX += (sim.targetX - sim.playerX) * lerpRate;
        sim.playerVx = (sim.playerX - prevX) / Math.max(dt, 0.001);

        const desiredBank = Math.max(-0.42, Math.min(0.42, sim.playerVx * 0.00115));
        sim.bankAngle += (desiredBank - sim.bankAngle) * Math.min(1, dt * 14);

        // Dual wingtip light ribbons (left & right wings)
        const cosB = Math.cos(sim.bankAngle);
        const sinB = Math.sin(sim.bankAngle);
        const wingHalfSpan = 31;
        const wingYOffset = -2;
        sim.trail.push({
          lx: sim.playerX - wingHalfSpan * cosB - wingYOffset * sinB,
          ly: sim.playerY - wingHalfSpan * sinB + wingYOffset * cosB,
          rx: sim.playerX + wingHalfSpan * cosB - wingYOffset * sinB,
          ry: sim.playerY + wingHalfSpan * sinB + wingYOffset * cosB,
          life: 0.34,
        });
        if (sim.trail.length > 26) sim.trail.shift();
        for (let i = sim.trail.length - 1; i >= 0; i--) {
          sim.trail[i].ly += worldSpeed * 0.65 * dt;
          sim.trail[i].ry += worldSpeed * 0.65 * dt;
          sim.trail[i].life -= dt;
          if (sim.trail[i].life <= 0) sim.trail.splice(i, 1);
        }

        // Drifting golden feathers / embers / astral stars from Ícaro's wings
        const featherInterval = sim.dashTimer > 0 ? 0.05 : activeSkin.vfxStyle === 'classic' ? 0.24 : 0.12;
        sim.featherAcc += dt;
        if (sim.featherAcc >= featherInterval && sim.feathers.length < 24) {
          sim.featherAcc = 0;
          const side = Math.random() < 0.5 ? -1 : 1;
          const shape: FeatherParticle['shape'] =
            activeSkin.vfxStyle === 'astral'
              ? 'star'
              : activeSkin.vfxStyle === 'phoenix'
                ? 'ember'
                : 'feather';
          sim.feathers.push({
            x: sim.playerX + side * (16 + Math.random() * 18),
            y: sim.playerY + 4 + Math.random() * 10,
            vx: side * (14 + Math.random() * 22),
            vy: worldSpeed * 0.42 + Math.random() * 35,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 4.5,
            life: 0.9 + Math.random() * 0.45,
            maxLife: 1.35,
            color:
              shape === 'ember'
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
          f.x += (f.vx + Math.sin(sim.elapsed * 5 + i) * 18) * dt;
          f.y += f.vy * dt;
          f.rot += f.vRot * dt;
          f.life -= dt;
          if (f.life <= 0) sim.feathers.splice(i, 1);
        }

        // Twinkling starfield drift
        for (const s of sim.stars) {
          s.y += (s.speed + worldSpeed * 0.04) * dt;
          s.phase += dt * 3;
          if (s.y > sim.height * 0.72) {
            s.y = -4;
            s.x = Math.random() * sim.width;
          }
        }

        // Scroll parallax clouds
        for (const c of sim.clouds) {
          c.y += worldSpeed * c.speedFactor * dt;
          if (c.y - c.height > sim.height + 20) {
            c.y = -c.height - Math.random() * 40;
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
            soundEngine.playVictory();
            spawnParticles(sim.width / 2, sim.sunY, '#FEF08A', 36, 260);
            spawnParticles(sim.width / 2, sim.sunY, '#F59E0B', 24, 180);

            const summary = onRunFinishedRef.current({
              score: Math.round(sim.score),
              distance: Math.round(sim.distance),
              shards: sim.shards,
              sunTarget: sim.sunTarget,
              sunLevel: sim.sunLevel,
              reachedSun: true,
              maxCombo: sim.maxCombo,
              nearMisses: sim.nearMisses,
              obstaclesDodged: sim.obstaclesDodged,
            });
            setLastSummary(summary);
            onGameStateChangeRef.current('VICTORY');
          }
        }

        // Spawn obstacles & collectibles only while climbing toward the Sun
        if (!sim.sunApproach) {
          const spawnInterval = Math.max(
            0.36,
            1 / (cfg.obstacleRate * levelSpeedFactor * (1 + Math.min(0.85, (sim.elapsed / 70) * cfg.difficultyRamp)))
          );
          sim.obstacleSpawnAcc += dt;
          if (sim.obstacleSpawnAcc >= spawnInterval) {
            sim.obstacleSpawnAcc = 0;
            const isStorm = Math.random() < 0.36;
            const width = isStorm ? 64 + Math.random() * 34 : 38 + Math.random() * 26;
            const height = isStorm ? 36 + Math.random() * 14 : 44 + Math.random() * 26;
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
            });
          }

          // Spawn Solar Light Points (Fragmentos)
          sim.shardSpawnAcc += dt;
          if (sim.shardSpawnAcc >= 1.2) {
            sim.shardSpawnAcc = 0;
            const count = Math.random() < 0.5 ? 3 : 2;
            const baseX = 48 + Math.random() * Math.max(20, sim.width - 96);
            const curveDir = baseX > sim.width / 2 ? -1 : 1;
            for (let i = 0; i < count; i++) {
              sim.collectibles.push({
                id: sim.nextEntityId++,
                x: Math.max(30, Math.min(sim.width - 30, baseX + curveDir * i * 24)),
                y: -30 - i * 44,
                radius: 12,
                kind: 'shard',
                phase: i * 0.7,
                collected: false,
              });
            }
          }

          // Spawn Shield / Wind currents
          sim.powerupSpawnAcc += dt;
          if (sim.powerupSpawnAcc >= 7.8) {
            sim.powerupSpawnAcc = 0;
            const spawnShield = !sim.hasShield && Math.random() < 0.52;
            sim.collectibles.push({
              id: sim.nextEntityId++,
              x: 54 + Math.random() * Math.max(20, sim.width - 108),
              y: -36,
              radius: spawnShield ? 16 : 22,
              kind: spawnShield ? 'shield' : 'wind',
              phase: 0,
              collected: false,
            });
          }
        }

        // Update collectibles & collection
        const playerCollectRadius = 24;
        for (let i = sim.collectibles.length - 1; i >= 0; i--) {
          const item = sim.collectibles[i];
          item.y += worldSpeed * 0.92 * dt;
          item.phase += dt * 4.5;

          const dist = Math.hypot(item.x - sim.playerX, item.y - sim.playerY);
          if (!item.collected && dist < item.radius + playerCollectRadius) {
            item.collected = true;
            if (item.kind === 'shard') {
              sim.shards += 1;
              sim.combo = sim.comboTimer > 0 ? Math.min(5, sim.combo + 1) : 1;
              sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
              sim.comboTimer = COMBO_WINDOW;
              const pts = 20 * sim.combo;
              sim.score += pts;
              soundEngine.playCollect(sim.combo);
              spawnParticles(item.x, item.y, '#FBBF24', 10, 130);
              spawnFloatingText(
                item.x,
                item.y - 10,
                sim.combo > 1 ? `+${pts} (${sim.combo}x)` : `+${pts}`,
                '#FDE68A'
              );

              // Trigger final flight into the Sun when target points reached!
              if (!sim.sunApproach && sim.shards >= sim.sunTarget) {
                sim.sunApproach = true;
                sim.invulnTimer = 5;
                // Dissolve all active obstacles peacefully into golden stardust
                for (const ob of sim.obstacles) {
                  spawnParticles(ob.x, ob.y, '#FDE047', 10, 140);
                }
                sim.obstacles = [];
                sim.collectibles = [];
                soundEngine.playDash();
                spawnFloatingText(sim.width / 2, sim.playerY - 46, 'O Sol chegou!', '#FEF08A');
                break;
              }
            } else if (item.kind === 'shield') {
              sim.hasShield = true;
              sim.score += 40;
              soundEngine.playShield();
              spawnParticles(item.x, item.y, '#38BDF8', 14, 145);
              spawnFloatingText(item.x, item.y - 12, 'Escudo Ativo', '#7DD3FC');
            } else if (item.kind === 'wind') {
              sim.windBoostTimer = 1.65;
              sim.score += 55;
              soundEngine.playDash();
              spawnParticles(item.x, item.y, '#38BDF8', 12, 160);
              spawnFloatingText(item.x, item.y - 12, 'Corrente +55', '#BAE6FD');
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
          ob.y += worldSpeed * dt;
          ob.x += ob.vx * dt;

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
            if (sim.dashTimer > 0) {
              sim.score += 35;
              sim.obstaclesDodged += 1;
              sim.shakeTime = 0.14;
              sim.shakeMag = 4;
              soundEngine.playNearMiss();
              spawnParticles(ob.x, ob.y, '#F59E0B', 16, 190);
              spawnFloatingText(ob.x, ob.y - 12, 'Rompido +35', '#FBBF24');
              sim.obstacles.splice(i, 1);
              continue;
            } else if (sim.invulnTimer <= 0) {
              if (sim.hasShield) {
                sim.hasShield = false;
                sim.invulnTimer = 0.95;
                sim.shakeTime = 0.25;
                sim.shakeMag = 6;
                soundEngine.playHit(true);
                spawnParticles(sim.playerX, sim.playerY, '#38BDF8', 22, 200);
                spawnFloatingText(sim.playerX, sim.playerY - 26, 'Escudo Rompido!', '#7DD3FC');
                sim.obstacles.splice(i, 1);
                continue;
              } else {
                collidedFatal = true;
                sim.shakeTime = 0.35;
                sim.shakeMag = 9;
                soundEngine.playHit(false);
                spawnParticles(sim.playerX, sim.playerY, activeSkin.primaryColor, 26, 220);
                break;
              }
            }
          }

          if (!ob.passed && ob.y - ob.height / 2 > sim.playerY + 12) {
            ob.passed = true;
            sim.obstaclesDodged += 1;
            const horizGap = Math.abs(ob.x - sim.playerX) - ob.width / 2;
            if (!ob.nearMissed && horizGap < 34) {
              ob.nearMissed = true;
              sim.nearMisses += 1;
              sim.score += 25;
              soundEngine.playNearMiss();
              spawnFloatingText(sim.playerX, sim.playerY - 24, 'Raspão +25', '#34D399');
            }
          }

          if (ob.y - ob.height > sim.height + 50) {
            sim.obstacles.splice(i, 1);
          }
        }

        // Particles & floating texts
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.life -= dt;
          if (p.life <= 0) sim.particles.splice(i, 1);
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
            obstaclesDodged: sim.obstaclesDodged,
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
            sunApproach: sim.sunApproach,
            combo: sim.combo,
            comboTimer: sim.comboTimer / COMBO_WINDOW,
            hasShield: sim.hasShield,
            dashCooldownRatio: sim.dashCooldown / DASH_COOLDOWN,
            dashActive: sim.dashTimer > 0,
          });
        }
      } else if (state === 'TITLE_MENU') {
        sim.elapsed += dt;
        sim.sunY = 58 + Math.sin(sim.elapsed * 1.1) * 4;
        sim.sunProgressSmooth = 0.42;
        sim.playerX = sim.width / 2 + Math.sin(sim.elapsed * 1.4) * 34;
        sim.playerY = sim.height * 0.74 + Math.cos(sim.elapsed * 2.1) * 7;
        sim.bankAngle = Math.cos(sim.elapsed * 1.4) * 0.16;
        for (const c of sim.clouds) {
          c.y += 42 * c.speedFactor * dt;
          if (c.y - c.height > sim.height + 20) {
            c.y = -c.height - 20;
            c.x = Math.random() * sim.width;
          }
        }
      } else if (state === 'GAME_OVER' || state === 'VICTORY') {
        sim.elapsed += dt;
        if (sim.shakeTime > 0) sim.shakeTime = Math.max(0, sim.shakeTime - dt);
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) sim.particles.splice(i, 1);
        }
      }

      // --- RENDER ---
      ctx.save();
      ctx.scale(dpr, dpr);

      if (sim.shakeTime > 0) {
        const mag = sim.shakeMag * (sim.shakeTime / 0.35);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // 1. Atmospheric Sky Backdrop (warms subtly as Ícaro nears the Sun)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, sim.height);
      skyGrad.addColorStop(0, '#131A36');
      skyGrad.addColorStop(0.45, '#332854');
      skyGrad.addColorStop(0.78, '#9A5451');
      skyGrad.addColorStop(1, '#E89B54');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, sim.width, sim.height);

      const bgImg = backdropImgRef.current;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
        const canvasRatio = sim.width / sim.height;
        let drawW = sim.width;
        let drawH = sim.height;
        let offsetX = 0;
        let offsetY = 0;
        if (canvasRatio > imgRatio) {
          drawH = sim.width / imgRatio;
          offsetY = (sim.height - drawH) * 0.5;
        } else {
          drawW = sim.height * imgRatio;
          offsetX = (sim.width - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
        ctx.restore();

        const topScrim = ctx.createLinearGradient(0, 0, 0, sim.height * 0.55);
        topScrim.addColorStop(0, 'rgba(13, 17, 34, 0.48)');
        topScrim.addColorStop(1, 'rgba(13, 17, 34, 0.08)');
        ctx.fillStyle = topScrim;
        ctx.fillRect(0, 0, sim.width, sim.height);
      }

      // Golden zenith warmth glow as Ícaro approaches the Sun
      if (sim.sunProgressSmooth > 0.05) {
        const zenithGlow = ctx.createLinearGradient(0, 0, 0, sim.height * 0.6);
        zenithGlow.addColorStop(0, `rgba(251, 191, 36, ${(sim.sunProgressSmooth * 0.28).toFixed(2)})`);
        zenithGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = zenithGlow;
        ctx.fillRect(0, 0, sim.width, sim.height * 0.6);
      }

      // 1.5. Twinkling stars & drifting solar dust motes
      for (const s of sim.stars) {
        const twinkle = 0.25 + 0.55 * Math.abs(Math.sin(s.phase + sim.elapsed * 1.4));
        ctx.fillStyle = `rgba(254, 243, 199, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. The Rising Sun ("O Sol") with volumetric god-rays
      drawSun(ctx, sim.width / 2, sim.sunY, sim.sunProgressSmooth, sim.sunApproach, sim.elapsed);

      // 3. Painterly multi-puff clouds with warm golden sunlit top rims
      for (const c of sim.clouds) {
        ctx.save();
        ctx.translate(c.x, c.y);
        const hw = c.width * 0.5;
        const hh = c.height * 0.5;

        // Soft shaded twilight underside
        ctx.fillStyle = `rgba(255, 237, 213, ${(c.alpha * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.roundRect(-hw, 0, c.width, hh * 1.25, hh);
        ctx.arc(-hw * 0.36, 0, hh * 0.95, 0, Math.PI * 2);
        ctx.arc(hw * 0.1, -hh * 0.28, hh * 1.15, 0, Math.PI * 2);
        ctx.arc(hw * 0.46, hh * 0.08, hh * 0.78, 0, Math.PI * 2);
        ctx.fill();

        // Warm sunlit upper rim highlight
        ctx.strokeStyle = `rgba(254, 240, 138, ${(c.alpha * 1.45).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(hw * 0.1, -hh * 0.28, hh * 1.15, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Speed streaks during Dash, Wind Boost, or Sun Ascent
      if (state === 'PLAYING' && (sim.dashTimer > 0 || sim.windBoostTimer > 0 || sim.sunApproach)) {
        ctx.strokeStyle =
          sim.dashTimer > 0 || sim.sunApproach
            ? 'rgba(253, 224, 71, 0.36)'
            : 'rgba(125, 211, 252, 0.28)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 9; i++) {
          const lx = ((i * 53 + sim.elapsed * 90) % (sim.width - 20)) + 10;
          const ly = ((i * 117 + sim.elapsed * 980) % (sim.height + 80)) - 40;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + 42);
          ctx.stroke();
        }
      }

      // 5. Collectibles (Solar Light Points, Shield Orbs, Wind Rings)
      for (const item of sim.collectibles) {
        ctx.save();
        ctx.translate(item.x, item.y);

        if (item.kind === 'shard') {
          const scaleX = 0.72 + Math.abs(Math.cos(item.phase)) * 0.35;
          const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
          aura.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
          aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();

          ctx.scale(scaleX, 1);
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.moveTo(0, -13);
          ctx.lineTo(9, 0);
          ctx.lineTo(0, 13);
          ctx.lineTo(-9, 0);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(4, 0);
          ctx.lineTo(0, 9);
          ctx.lineTo(-4, 0);
          ctx.closePath();
          ctx.fill();
        } else if (item.kind === 'shield') {
          const pulse = 1 + Math.sin(item.phase) * 0.08;
          ctx.scale(pulse, pulse);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.strokeStyle = '#38BDF8';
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

          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.kind === 'wind') {
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      // 6. Obstacles
      for (const ob of sim.obstacles) {
        ctx.save();
        ctx.translate(ob.x, ob.y);
        ctx.rotate(ob.rotation);

        if (ob.kind === 'monolith') {
          const hw = ob.width / 2;
          const hh = ob.height / 2;
          ctx.fillStyle = '#181E34';
          ctx.beginPath();
          ctx.moveTo(0, -hh);
          ctx.lineTo(hw, -hh * 0.35);
          ctx.lineTo(hw * 0.82, hh);
          ctx.lineTo(-hw * 0.82, hh);
          ctx.lineTo(-hw, -hh * 0.35);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#0F1324';
          ctx.beginPath();
          ctx.moveTo(0, -hh);
          ctx.lineTo(hw, -hh * 0.35);
          ctx.lineTo(hw * 0.82, hh);
          ctx.lineTo(0, hh);
          ctx.closePath();
          ctx.fill();

          // Carved golden temple trim inside monolith
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -hh * 0.55);
          ctx.lineTo(0, hh * 0.55);
          ctx.moveTo(-hw * 0.42, 0);
          ctx.lineTo(hw * 0.42, 0);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-hw * 0.82, hh);
          ctx.lineTo(-hw, -hh * 0.35);
          ctx.lineTo(0, -hh);
          ctx.lineTo(hw, -hh * 0.35);
          ctx.stroke();
        } else {
          const hw = ob.width / 2;
          const hh = ob.height / 2;
          ctx.fillStyle = '#1B2238';
          ctx.beginPath();
          ctx.roundRect(-hw, -hh * 0.55, ob.width, ob.height * 0.85, 16);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(-hw * 0.32, -hh * 0.35, hh * 0.65, 0, Math.PI * 2);
          ctx.arc(hw * 0.25, -hh * 0.45, hh * 0.72, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(248, 113, 113, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-hw + 12, hh * 0.3);
          ctx.lineTo(hw - 12, hh * 0.3);
          ctx.stroke();
        }

        ctx.restore();
      }

      // 6.5. Drifting golden feathers / embers / stars behind Ícaro
      for (const f of sim.feathers) {
        const alpha = Math.max(0, f.life / f.maxLife) * 0.85;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        if (f.shape === 'star') {
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(1.6, -1.6);
          ctx.lineTo(5, 0);
          ctx.lineTo(1.6, 1.6);
          ctx.lineTo(0, 5);
          ctx.lineTo(-1.6, 1.6);
          ctx.lineTo(-5, 0);
          ctx.lineTo(-1.6, -1.6);
          ctx.closePath();
          ctx.fill();
        } else if (f.shape === 'ember') {
          ctx.beginPath();
          ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Dual Wingtip Light Ribbons
      if (sim.trail.length > 1 && state !== 'GAME_OVER' && state !== 'VICTORY') {
        for (let i = 1; i < sim.trail.length; i++) {
          const prev = sim.trail[i - 1];
          const curr = sim.trail[i];
          const alpha = Math.max(0, curr.life / 0.34) * 0.58;
          ctx.strokeStyle = activeSkin.trailColor.replace(/[\d.]+\)$/, `${alpha.toFixed(2)})`);
          ctx.lineWidth = (i / sim.trail.length) * (sim.dashTimer > 0 || sim.sunApproach ? 4.5 : 2.6);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.lx, prev.ly);
          ctx.lineTo(curr.lx, curr.ly);
          ctx.moveTo(prev.rx, prev.ry);
          ctx.lineTo(curr.rx, curr.ry);
          ctx.stroke();
        }
      }

      // 8. Ícaro Winged Arrow Character
      if (state !== 'GAME_OVER' && state !== 'VICTORY') {
        drawIcarusArrow(
          ctx,
          sim.playerX,
          sim.playerY,
          sim.bankAngle,
          activeSkin,
          sim.dashTimer > 0 || sim.sunApproach,
          sim.hasShield,
          sim.invulnTimer,
          sim.sunProgressSmooth,
          sim.elapsed
        );
      }

      // 9. Particles
      for (const p of sim.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 10. Floating texts
      for (const ft of sim.floatingTexts) {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0D111A';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [spawnFloatingText, spawnParticles]);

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
              <div className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums leading-none">
                {hud.score.toLocaleString('pt-BR')}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-200/95 tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                  <Sun className="h-3.5 w-3.5" />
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

              {/* Progresso até o Sol */}
              <div className="mt-2 flex items-center gap-2">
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
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {hud.hasShield && (
                <div
                  className="mr-1 flex items-center gap-1 text-xs font-medium text-sky-300"
                  aria-label="Escudo ativo"
                >
                  <Shield className="h-4 w-4" />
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
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" />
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
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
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
            <Zap className="h-5 w-5" />
          </button>
          <span className="text-[11px] font-medium text-slate-200/85 drop-shadow">
            {dashReady ? 'Impulso' : 'Recarga'}
          </span>
        </div>
      )}

      {/* TITLE MENU OVERLAY */}
      {gameState === 'TITLE_MENU' && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between p-6 bg-gradient-to-t from-[#0D111A]/90 via-[#0D111A]/40 to-[#0D111A]/60">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-200/90 tabular-nums">
              <span>Recorde {progress.bestScore.toLocaleString('pt-BR')}</span>
              <span className="mx-2 text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-300">{progress.totalShards} frag.</span>
            </div>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={progress.soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D111A]/60 text-slate-100 backdrop-blur-md border border-white/10 hover:bg-[#0D111A]/85 transition-colors"
            >
              {progress.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#1E2440]/90 to-[#111626]/95 p-2 shadow-xl">
              {icarusDataUrl ? (
                <img
                  src={icarusDataUrl}
                  alt="Personagem Ícaro com asas douradas"
                  referrerPolicy="no-referrer"
                  style={{ filter: getSkinFilterCss(skin.id) }}
                  className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(245,158,11,0.35)]"
                />
              ) : !emblemError ? (
                <img
                  src={GLIDER_EMBLEM_SRC}
                  alt="Emblema de Ícaro voando até o Sol"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemError(true)}
                  className="h-full w-full rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-500/20 to-slate-900 text-amber-400">
                  <Wind className="h-9 w-9" />
                </div>
              )}
            </div>

            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Voo de Ícaro
            </h2>
            <p className="mt-2 max-w-[270px] text-sm leading-relaxed text-slate-200/90">
              Guie a setinha alada de Ícaro, recolha {targetPointsForSunLevel(1)} pontos de luz e suba até alcançar o Sol.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => startGame(1)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Play className="h-4 w-4 fill-current" />
              <span className="whitespace-nowrap">Iniciar Voo</span>
            </button>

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
              <Play className="h-4 w-4 fill-current" />
              <span className="whitespace-nowrap">Continuar</span>
            </button>

            <button
              type="button"
              onClick={() => startGame(sunLevel)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-800/90 px-5 text-sm font-medium text-slate-100 border border-slate-700 hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="whitespace-nowrap">Reiniciar</span>
            </button>
          </div>
        </div>
      )}

      {/* VICTORY OVERLAY — ÍCARO CHEGOU AO SOL! */}
      {gameState === 'VICTORY' && lastSummary && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 bg-gradient-to-b from-[#2A1D0E]/92 via-[#121726]/92 to-[#0D111A]/95 backdrop-blur-md">
          <div className="pt-4 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
              <Sun className="h-7 w-7" />
            </div>
            <div className="text-xs font-semibold text-amber-300">
              Sol {lastSummary.sunLevel} Alcançado · +15 frag. de bônus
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
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenHangar();
              }}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-slate-800/80 px-5 text-sm font-medium text-slate-200 border border-slate-700/80 hover:bg-slate-800 transition-colors"
            >
              <span className="whitespace-nowrap">Abrir Hangar ({progress.totalShards} frag.)</span>
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {gameState === 'GAME_OVER' && lastSummary && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 bg-[#0D111A]/88 backdrop-blur-md">
          <div className="pt-4 text-center">
            {lastSummary.isNewBest && (
              <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Novo Recorde Pessoal</span>
              </div>
            )}
            <h3 className="font-display text-2xl font-bold text-white">Queda de Ícaro</h3>
            <div className="mt-2 font-mono text-4xl font-bold tracking-tight text-amber-400 tabular-nums">
              {lastSummary.score.toLocaleString('pt-BR')}
            </div>
            <div className="mt-1 text-xs text-slate-400 tabular-nums">
              Faltaram {Math.max(0, lastSummary.sunTarget - lastSummary.shards)} pontos para chegar ao Sol {lastSummary.sunLevel}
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
              <RotateCcw className="h-4 w-4" />
              <span className="whitespace-nowrap">Tentar Novamente</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenHangar();
              }}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-slate-800/80 px-5 text-sm font-medium text-slate-200 border border-slate-700/80 hover:bg-slate-800 transition-colors"
            >
              <span className="whitespace-nowrap">Abrir Hangar ({progress.totalShards} frag.)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
