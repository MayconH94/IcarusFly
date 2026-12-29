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

export type GameModeId = 'classic' | 'crystal_rain' | 'turbo_chaos' | 'zeus_storm';

export interface GameModeDef {
  id: GameModeId;
  label: string;
  shortLabel: string;
  description: string;
  scoreMultiplier: number;
  shardBonusMultiplier: number;
  accentColor: string;
}

export interface BiomeDef {
  id: string;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  veilTop: string;
  veilMid: string;
  veilBottom: string;
  cloudTop: string;
  cloudMid: string;
  cloudBottom: string;
  sunCore: string;
  sunMid: string;
  sunEdge: string;
  rayColor: string;
  starDensityBoost: number;
  ambientLightning: boolean;
}

export type UpgradeId = 'magnet' | 'dash' | 'fever' | 'startShield';

export interface PlayerUpgrades {
  magnet: number;
  dash: number;
  fever: number;
  startShield: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  subtitle: string;
  maxLevel: number;
  costs: number[];
  effectPerLevel: string;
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
  portalsPassed: number;
  obstaclesDodged: number;
  modeId: GameModeId;
  isNewBest: boolean;
  newlyCompletedMissions: string[];
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  metric: 'distance' | 'shards' | 'combo' | 'nearMisses' | 'reachedSun' | 'portals';
}

export interface PlayerProgress {
  bestScore: number;
  bestDistance: number;
  totalShards: number;
  gamesPlayed: number;
  sunStreak: number;
  bestStreak: number;
  unlockedSkins: string[];
  selectedSkinId: string;
  soundEnabled: boolean;
  completedMissionIds: string[];
  upgrades: PlayerUpgrades;
}

export const DEFAULT_UPGRADES: PlayerUpgrades = {
  magnet: 0,
  dash: 0,
  fever: 0,
  startShield: 0,
};

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'magnet',
    name: 'Ímã Solar Aprimorado',
    subtitle: 'Aumenta a duração e o alcance de atração dos cristais',
    maxLevel: 3,
    costs: [25, 55, 95],
    effectPerLevel: '+1,5s de duração e +28px de alcance por nível',
  },
  {
    id: 'dash',
    name: 'Recarga das Asas',
    subtitle: 'Reduz o tempo de espera do Impulso Solar',
    maxLevel: 3,
    costs: [30, 65, 110],
    effectPerLevel: '-0,45s de recarga do Impulso por nível',
  },
  {
    id: 'fever',
    name: 'Chama da Fúria',
    subtitle: 'Prolonga o Modo Fúria Solar 2x e acelera sua carga',
    maxLevel: 3,
    costs: [35, 70, 120],
    effectPerLevel: '+1,1s de Fúria e +12% de carga por nível',
  },
  {
    id: 'startShield',
    name: 'Bênção de Atena',
    subtitle: 'Comece toda subida já protegido pelo Escudo Égide',
    maxLevel: 1,
    costs: [75],
    effectPerLevel: 'Escudo inicial ativo em todas as partidas',
  },
];

export const GAME_MODES: GameModeDef[] = [
  {
    id: 'classic',
    label: 'Clássico',
    shortLabel: 'Clássico',
    description: 'Ascensão equilibrada rumo ao Sol com biomas progressivos',
    scoreMultiplier: 1,
    shardBonusMultiplier: 1,
    accentColor: '#F59E0B',
  },
  {
    id: 'crystal_rain',
    label: 'Chuva de Cristais',
    shortLabel: 'Cristais',
    description: '2x mais formações de luz e Portais Solares (+25% pts)',
    scoreMultiplier: 1.25,
    shardBonusMultiplier: 1.2,
    accentColor: '#FDE047',
  },
  {
    id: 'turbo_chaos',
    label: 'Caos Turbo',
    shortLabel: 'Turbo',
    description: 'Velocidade extrema e Fúria 1,6x mais rápida (+50% pts)',
    scoreMultiplier: 1.5,
    shardBonusMultiplier: 1.35,
    accentColor: '#FB923C',
  },
  {
    id: 'zeus_storm',
    label: 'Fúria de Zeus',
    shortLabel: 'Zeus',
    description: 'Tempestades, Raios de Zeus e Ventos de Bóreas (+60% pts)',
    scoreMultiplier: 1.6,
    shardBonusMultiplier: 1.5,
    accentColor: '#38BDF8',
  },
];

export const BIOMES: BiomeDef[] = [
  {
    id: 'olympus_dawn',
    name: 'Amanhecer do Olimpo',
    skyTop: '#0F1B3D',
    skyMid: '#27305A',
    skyBottom: '#784852',
    veilTop: 'rgba(12, 16, 36, 0.30)',
    veilMid: 'rgba(20, 18, 42, 0.08)',
    veilBottom: 'rgba(18, 16, 34, 0.22)',
    cloudTop: '254, 243, 199',
    cloudMid: '253, 186, 116',
    cloudBottom: '91, 61, 112',
    sunCore: '#FFFFFF',
    sunMid: '#FDE047',
    sunEdge: '#F59E0B',
    rayColor: '254, 240, 138',
    starDensityBoost: 1,
    ambientLightning: false,
  },
  {
    id: 'blazing_sunset',
    name: 'Pôr do Sol Flamejante',
    skyTop: '#26102F',
    skyMid: '#6E223D',
    skyBottom: '#C2532B',
    veilTop: 'rgba(42, 12, 34, 0.42)',
    veilMid: 'rgba(124, 34, 46, 0.22)',
    veilBottom: 'rgba(180, 72, 24, 0.28)',
    cloudTop: '254, 215, 170',
    cloudMid: '251, 113, 133',
    cloudBottom: '88, 28, 66',
    sunCore: '#FFFBEB',
    sunMid: '#FB923C',
    sunEdge: '#EA580C',
    rayColor: '251, 146, 60',
    starDensityBoost: 1.1,
    ambientLightning: false,
  },
  {
    id: 'zeus_tempest',
    name: 'Tempestade de Zeus',
    skyTop: '#080D1F',
    skyMid: '#18244A',
    skyBottom: '#2B2B5C',
    veilTop: 'rgba(8, 14, 38, 0.62)',
    veilMid: 'rgba(22, 36, 78, 0.44)',
    veilBottom: 'rgba(15, 23, 52, 0.56)',
    cloudTop: '186, 230, 253',
    cloudMid: '99, 102, 241',
    cloudBottom: '23, 28, 62',
    sunCore: '#F0F9FF',
    sunMid: '#7DD3FC',
    sunEdge: '#38BDF8',
    rayColor: '125, 211, 252',
    starDensityBoost: 1.25,
    ambientLightning: true,
  },
  {
    id: 'golden_cosmos',
    name: 'Cosmos Dourado',
    skyTop: '#050714',
    skyMid: '#1A133B',
    skyBottom: '#3B1E54',
    veilTop: 'rgba(6, 7, 22, 0.68)',
    veilMid: 'rgba(34, 18, 68, 0.48)',
    veilBottom: 'rgba(28, 16, 48, 0.52)',
    cloudTop: '224, 231, 255',
    cloudMid: '167, 139, 250',
    cloudBottom: '39, 25, 76',
    sunCore: '#FFFFFF',
    sunMid: '#FEF08A',
    sunEdge: '#A855F7',
    rayColor: '233, 213, 255',
    starDensityBoost: 1.9,
    ambientLightning: false,
  },
];

export function getBiomeForSunLevel(sunLevel: number, modeId: GameModeId = 'classic'): BiomeDef {
  if (modeId === 'zeus_storm') {
    return BIOMES[2];
  }
  const idx = Math.max(0, sunLevel - 1) % BIOMES.length;
  return BIOMES[idx];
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
    id: 'portals_3',
    title: 'Mestre dos Portais',
    description: 'Atravesse 3 Portais Solares em uma única subida',
    target: 3,
    reward: 45,
    metric: 'portals',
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
  sunStreak: 0,
  bestStreak: 0,
  unlockedSkins: ['origami_sol'],
  selectedSkinId: 'origami_sol',
  soundEnabled: true,
  completedMissionIds: [],
  upgrades: { ...DEFAULT_UPGRADES },
};
