export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type WorkbenchTab = 'physics' | 'hangar' | 'code';

export type MobileNavTab = 'play' | 'physics' | 'hangar' | 'code';

export type DevicePresetId = 'iphone16' | 'pixel9' | 'compact';

export interface DevicePreset {
  id: DevicePresetId;
  label: string;
  width: number;
  height: number;
  aspectLabel: string;
}

export interface PhysicsConfig {
  baseSpeed: number; // 180 - 420 px/s
  lateralAgility: number; // 5 - 16
  obstacleRate: number; // 0.6 - 2.0 spawns/s
  dashImpulse: number; // 1.3 - 2.4 multiplier
  difficultyRamp: number; // 0.5 - 2.0 multiplier
}

export type SkinVfxStyle = 'classic' | 'phoenix' | 'astral' | 'helios';

export interface GliderSkin {
  id: string;
  name: string;
  subtitle: string;
  tier: 'free' | 'premium';
  cost: number;
  priceBrl?: string;
  skuId?: string;
  vfxLabel: string;
  vfxStyle: SkinVfxStyle;
  primaryColor: string;
  secondaryColor: string;
  wingAccent: string;
  trailColor: string;
  flutterPrimaryHex: string;
  flutterAccentHex: string;
}

export interface RunSummary {
  score: number;
  distance: number;
  shards: number;
  sunTarget: number;
  sunLevel: number;
  reachedSun: boolean;
  maxCombo: number;
  nearMisses: number;
  obstaclesDodged: number;
  isNewBest: boolean;
  newlyCompletedMissions: string[];
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  metric: 'distance' | 'shards' | 'combo' | 'nearMisses' | 'reachedSun';
}

export interface PlayerProgress {
  bestScore: number;
  bestDistance: number;
  totalShards: number;
  gamesPlayed: number;
  unlockedSkins: string[];
  selectedSkinId: string;
  soundEnabled: boolean;
  completedMissionIds: string[];
}

export const DEFAULT_PHYSICS: PhysicsConfig = {
  baseSpeed: 265,
  lateralAgility: 11,
  obstacleRate: 1.15,
  dashImpulse: 1.8,
  difficultyRamp: 1.0,
};

export const PHYSICS_PRESETS: Record<string, { label: string; config: PhysicsConfig }> = {
  classic: {
    label: 'Clássico',
    config: DEFAULT_PHYSICS,
  },
  zen: {
    label: 'Zen',
    config: {
      baseSpeed: 210,
      lateralAgility: 12.5,
      obstacleRate: 0.8,
      dashImpulse: 1.6,
      difficultyRamp: 0.65,
    },
  },
  turbo: {
    label: 'Turbo',
    config: {
      baseSpeed: 345,
      lateralAgility: 14,
      obstacleRate: 1.55,
      dashImpulse: 2.15,
      difficultyRamp: 1.5,
    },
  },
};

export const DEVICE_PRESETS: DevicePreset[] = [
  {
    id: 'iphone16',
    label: 'iPhone 16',
    width: 380,
    height: 700,
    aspectLabel: '393 × 852',
  },
  {
    id: 'pixel9',
    label: 'Pixel 9',
    width: 396,
    height: 720,
    aspectLabel: '412 × 915',
  },
  {
    id: 'compact',
    label: 'Compacto',
    width: 348,
    height: 640,
    aspectLabel: '360 × 780',
  },
];

export const GLIDER_SKINS: GliderSkin[] = [
  {
    id: 'origami_sol',
    name: 'Ícaro Dourado',
    subtitle: 'Asas clássicas de cera e ouro',
    tier: 'free',
    cost: 0,
    vfxLabel: 'Penas douradas',
    vfxStyle: 'classic',
    primaryColor: '#F59E0B',
    secondaryColor: '#FEF3C7',
    wingAccent: '#D97706',
    trailColor: 'rgba(251, 191, 36, 0.6)',
    flutterPrimaryHex: '0xFFF59E0B',
    flutterAccentHex: '0xFFFEF3C7',
  },
  {
    id: 'cobre_dunas',
    name: 'Ícaro de Bronze',
    subtitle: 'Penas forjadas em cobre do Egeu',
    tier: 'free',
    cost: 25,
    vfxLabel: 'Faíscas de bronze',
    vfxStyle: 'classic',
    primaryColor: '#EA580C',
    secondaryColor: '#FFEDD5',
    wingAccent: '#9A3412',
    trailColor: 'rgba(251, 146, 60, 0.6)',
    flutterPrimaryHex: '0xFFEA580C',
    flutterAccentHex: '0xFFFFEDD5',
  },
  {
    id: 'azul_flutter',
    name: 'Ícaro Celeste',
    subtitle: 'Asas azuis dos ventos do Olimpo',
    tier: 'free',
    cost: 60,
    vfxLabel: 'Brisa azulada',
    vfxStyle: 'classic',
    primaryColor: '#38BDF8',
    secondaryColor: '#F0F9FF',
    wingAccent: '#0284C7',
    trailColor: 'rgba(56, 189, 248, 0.6)',
    flutterPrimaryHex: '0xFF38BDF8',
    flutterAccentHex: '0xFFF0F9FF',
  },
  {
    id: 'icarus_phoenix',
    name: 'Ícaro Fênix',
    subtitle: 'Asas flamejantes com rastro de brasas vivas',
    tier: 'premium',
    cost: 0,
    priceBrl: 'R$ 4,90',
    skuId: 'sku_icarus_phoenix',
    vfxLabel: 'Brasas + rastro de fogo',
    vfxStyle: 'phoenix',
    primaryColor: '#F97316',
    secondaryColor: '#FEF08A',
    wingAccent: '#DC2626',
    trailColor: 'rgba(249, 115, 22, 0.72)',
    flutterPrimaryHex: '0xFFF97316',
    flutterAccentHex: '0xFFFEF08A',
  },
  {
    id: 'icarus_astral',
    name: 'Ícaro Astral',
    subtitle: 'Aura estelar com constelações cintilantes no voo',
    tier: 'premium',
    cost: 0,
    priceBrl: 'R$ 7,90',
    skuId: 'sku_icarus_astral',
    vfxLabel: 'Constelações + aura cósmica',
    vfxStyle: 'astral',
    primaryColor: '#818CF8',
    secondaryColor: '#E0E7FF',
    wingAccent: '#4F46E5',
    trailColor: 'rgba(129, 140, 248, 0.72)',
    flutterPrimaryHex: '0xFF818CF8',
    flutterAccentHex: '0xFFE0E7FF',
  },
  {
    id: 'icarus_helios',
    name: 'Ícaro Divino (Hélio)',
    subtitle: 'Halo solar giratório e penas de luz prismática',
    tier: 'premium',
    cost: 0,
    priceBrl: 'R$ 12,90',
    skuId: 'sku_icarus_helios',
    vfxLabel: 'Halo divino + penas de luz',
    vfxStyle: 'helios',
    primaryColor: '#FDE047',
    secondaryColor: '#FFFBEB',
    wingAccent: '#F59E0B',
    trailColor: 'rgba(253, 224, 71, 0.8)',
    flutterPrimaryHex: '0xFFFDE047',
    flutterAccentHex: '0xFFFFFBEB',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'reach_sun_1',
    title: 'Voo de Ícaro',
    description: 'Recolha os pontos de luz e chegue até o Sol',
    target: 1,
    reward: 40,
    metric: 'reachedSun',
  },
  {
    id: 'shards_15',
    title: 'Coletor Solar',
    description: 'Recolha 15 pontos de luz em uma única subida',
    target: 15,
    reward: 25,
    metric: 'shards',
  },
  {
    id: 'combo_4',
    title: 'Cadência Dourada',
    description: 'Alcance multiplicador de combo 4x',
    target: 4,
    reward: 30,
    metric: 'combo',
  },
  {
    id: 'nearmiss_3',
    title: 'Rasante Preciso',
    description: 'Faça 3 raspões próximos a monólitos',
    target: 3,
    reward: 35,
    metric: 'nearMisses',
  },
];

export const INITIAL_PROGRESS: PlayerProgress = {
  bestScore: 0,
  bestDistance: 0,
  totalShards: 15,
  gamesPlayed: 0,
  unlockedSkins: ['origami_sol'],
  selectedSkinId: 'origami_sol',
  soundEnabled: true,
  completedMissionIds: [],
};
