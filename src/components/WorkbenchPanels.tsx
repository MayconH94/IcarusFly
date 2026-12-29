import React, { useEffect, useMemo, useState } from 'react';
import {
  AbilityMedallion,
  CloseCrossIcon,
  CodeBracketIcon,
  CopySheetsIcon,
  ExportArrowIcon,
  ForgeEmblemIcon,
  PadlockIcon,
  RestartOrbitIcon,
  SealCheckIcon,
  TreasuryIcon,
  TuningDialIcon,
  VerifiedShieldIcon,
  WingCrestIcon,
} from './GameIcons';
import {
  DEFAULT_PHYSICS,
  GLIDER_SKINS,
  GliderSkin,
  MISSIONS,
  PHYSICS_PRESETS,
  PhysicsConfig,
  PlayerProgress,
  UPGRADES,
  UpgradeDef,
  WorkbenchTab,
} from '../types/game';
import { generateAndroidStudioFiles } from '../utils/androidStudioCodeGen';
import { generateFlutterFiles } from '../utils/flutterCodeGen';
import { getSkinFilterCss, loadProcessedIcarusSprite } from '../utils/icarusSprite';
import { soundEngine } from '../utils/sound';

export type CodeStack = 'android_studio' | 'flutter';

interface WorkbenchPanelsProps {
  activeTab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  codeStack: CodeStack;
  onCodeStackChange: (stack: CodeStack) => void;
  physics: PhysicsConfig;
  onPhysicsChange: (next: PhysicsConfig) => void;
  progress: PlayerProgress;
  selectedSkin: GliderSkin;
  onSelectSkin: (skinId: string) => void;
  onUnlockSkin: (skin: GliderSkin) => void;
  onBuyUpgrade: (upgrade: UpgradeDef) => void;
  onDownloadBundle: () => void;
  hideTabBar?: boolean;
}

const GliderSvgPreview: React.FC<{ skin: GliderSkin; icarusUrl: string | null }> = ({
  skin,
  icarusUrl,
}) => {
  if (icarusUrl) {
    return (
      <img
        src={icarusUrl}
        alt={skin.name}
        referrerPolicy="no-referrer"
        style={{ filter: getSkinFilterCss(skin.id) }}
        className="h-14 w-14 shrink-0 object-contain"
      />
    );
  }
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-12 w-12 shrink-0"
      aria-hidden="true"
    >
      <polygon points="28,24 4,35 12,41 9,45 20,45 25,42" fill={skin.primaryColor} />
      <polygon points="36,24 60,35 52,41 55,45 44,45 39,42" fill={skin.wingAccent} />
      <polygon points="32,7 22,34 29,32 28,49 32,45" fill={skin.secondaryColor} />
      <polygon points="32,7 42,34 35,32 36,49 32,45" fill={skin.primaryColor} />
      <circle cx="32" cy="22" r="2.8" fill="#FFFBEB" />
    </svg>
  );
};

export const WorkbenchPanels: React.FC<WorkbenchPanelsProps> = ({
  activeTab,
  onTabChange,
  codeStack,
  onCodeStackChange,
  physics,
  onPhysicsChange,
  progress,
  selectedSkin,
  onSelectSkin,
  onUnlockSkin,
  onBuyUpgrade,
  onDownloadBundle,
  hideTabBar = false,
}) => {
  const [selectedFileId, setSelectedFileId] = useState<string>('as_store');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [icarusUrl, setIcarusUrl] = useState<string | null>(null);
  const [hangarSection, setHangarSection] = useState<'skins' | 'upgrades'>('skins');
  const [skinFilter, setSkinFilter] = useState<'all' | 'free' | 'premium'>('all');
  const [pendingPurchaseSkin, setPendingPurchaseSkin] = useState<GliderSkin | null>(null);

  const filteredSkins = useMemo(() => {
    if (skinFilter === 'all') return GLIDER_SKINS;
    return GLIDER_SKINS.filter((s) => s.tier === skinFilter);
  }, [skinFilter]);

  useEffect(() => {
    let active = true;
    loadProcessedIcarusSprite().then((sprite) => {
      if (active && sprite) setIcarusUrl(sprite.dataUrl);
    });
    return () => {
      active = false;
    };
  }, []);

  const projectFiles = useMemo(
    () =>
      codeStack === 'android_studio'
        ? generateAndroidStudioFiles(physics, selectedSkin)
        : generateFlutterFiles(physics, selectedSkin),
    [codeStack, physics, selectedSkin]
  );

  const activeFile = useMemo(
    () => projectFiles.find((f) => f.id === selectedFileId) ?? projectFiles[0],
    [projectFiles, selectedFileId]
  );

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      soundEngine.playClick();
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback copy via textarea if clipboard permission is blocked in iframe
      const textarea = document.createElement('textarea');
      textarea.value = activeFile.content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      soundEngine.playClick();
      setCopiedId(activeFile.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const handleDownloadSingleFile = () => {
    soundEngine.playClick();
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const updateSlider = (key: keyof PhysicsConfig, value: number) => {
    onPhysicsChange({
      ...physics,
      [key]: value,
    });
  };

  const isPresetActive = (presetCfg: PhysicsConfig) =>
    Math.abs(physics.baseSpeed - presetCfg.baseSpeed) < 1 &&
    Math.abs(physics.lateralAgility - presetCfg.lateralAgility) < 0.2 &&
    Math.abs(physics.obstacleRate - presetCfg.obstacleRate) < 0.05 &&
    Math.abs(physics.dashImpulse - presetCfg.dashImpulse) < 0.05 &&
    Math.abs(physics.difficultyRamp - presetCfg.difficultyRamp) < 0.05;

  return (
    <div className="flex h-full flex-col">
      {/* Desktop Segmented Workbench Tabs */}
      {!hideTabBar && (
        <div className="hidden lg:flex mb-6 items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Painéis do protótipo"
            className="inline-flex items-center gap-1 rounded-xl bg-[#151B28] p-1 border border-slate-800/80"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'physics'}
              onClick={() => {
                soundEngine.playClick();
                onTabChange('physics');
              }}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'physics'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <TuningDialIcon className="h-3.5 w-3.5" />
              <span>Física e Missões</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'hangar'}
              onClick={() => {
                soundEngine.playClick();
                onTabChange('hangar');
              }}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'hangar'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <WingCrestIcon className="h-3.5 w-3.5" />
              <span>Loja & Asas</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'code'}
              onClick={() => {
                soundEngine.playClick();
                onTabChange('code');
              }}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'code'
                  ? codeStack === 'android_studio'
                    ? 'bg-emerald-400 text-slate-950 font-semibold'
                    : 'bg-sky-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CodeBracketIcon className="h-3.5 w-3.5" />
              <span>{codeStack === 'android_studio' ? 'Android Studio' : 'Código Flutter'}</span>
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400 tabular-nums">
            {codeStack === 'android_studio' ? (
              <>
                <span>Android SDK 35</span>
                <span aria-hidden="true">·</span>
                <span>Kotlin + Compose</span>
                <span aria-hidden="true">·</span>
                <span>60 FPS</span>
              </>
            ) : (
              <>
                <span>Flutter 3.24</span>
                <span aria-hidden="true">·</span>
                <span>Flame 1.21</span>
                <span aria-hidden="true">·</span>
                <span>60 FPS</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: PHYSICS & MISSIONS */}
      {activeTab === 'physics' && (
        <div className="space-y-8">
          {/* Player Overview Row (Unboxed clean metrics) */}
          <section aria-label="Resumo do jogador">
            <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-slate-800/80">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Balanceamento em Tempo Real
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Ajuste a física durante o teste; os parâmetros atualizam o jogo e o código Dart automaticamente.
                </p>
              </div>
              <div className="flex items-center gap-5 text-sm tabular-nums">
                <div>
                  <div className="text-xs text-slate-400">Recorde</div>
                  <div className="font-mono text-base font-semibold text-white">
                    {progress.bestScore.toLocaleString('pt-BR')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Fragmentos</div>
                  <div className="font-mono text-base font-semibold text-amber-400">
                    {progress.totalShards}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Partidas</div>
                  <div className="font-mono text-base font-semibold text-slate-200">
                    {progress.gamesPlayed}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Preset Bar + Sliders */}
          <section className="rounded-2xl bg-[#141A26] p-6 border border-slate-800/80 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#0D111A] p-1 border border-slate-800/80">
                {Object.entries(PHYSICS_PRESETS).map(([key, preset]) => {
                  const active = isPresetActive(preset.config);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onPhysicsChange({ ...preset.config });
                      }}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onPhysicsChange({ ...DEFAULT_PHYSICS });
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <RestartOrbitIcon className="h-3.5 w-3.5" />
                <span>Restaurar Padrão</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label htmlFor="slider-speed" className="font-medium text-slate-200">
                    Velocidade Base
                  </label>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {physics.baseSpeed} px/s
                  </span>
                </div>
                <input
                  id="slider-speed"
                  type="range"
                  min={180}
                  max={420}
                  step={5}
                  value={physics.baseSpeed}
                  onChange={(e) => updateSlider('baseSpeed', Number(e.target.value))}
                  className="studio-slider"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label htmlFor="slider-agility" className="font-medium text-slate-200">
                    Agilidade Lateral
                  </label>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {physics.lateralAgility.toFixed(1)}
                  </span>
                </div>
                <input
                  id="slider-agility"
                  type="range"
                  min={5}
                  max={16}
                  step={0.5}
                  value={physics.lateralAgility}
                  onChange={(e) => updateSlider('lateralAgility', Number(e.target.value))}
                  className="studio-slider"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label htmlFor="slider-rate" className="font-medium text-slate-200">
                    Frequência de Monólitos
                  </label>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {physics.obstacleRate.toFixed(2)} /s
                  </span>
                </div>
                <input
                  id="slider-rate"
                  type="range"
                  min={0.6}
                  max={2.0}
                  step={0.05}
                  value={physics.obstacleRate}
                  onChange={(e) => updateSlider('obstacleRate', Number(e.target.value))}
                  className="studio-slider"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label htmlFor="slider-dash" className="font-medium text-slate-200">
                    Impulso do Dash
                  </label>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {physics.dashImpulse.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="slider-dash"
                  type="range"
                  min={1.3}
                  max={2.4}
                  step={0.05}
                  value={physics.dashImpulse}
                  onChange={(e) => updateSlider('dashImpulse', Number(e.target.value))}
                  className="studio-slider"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <label htmlFor="slider-ramp" className="font-medium text-slate-200">
                    Curva de Dificuldade Progressiva
                  </label>
                  <span className="font-mono text-amber-400 tabular-nums">
                    {physics.difficultyRamp.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="slider-ramp"
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={physics.difficultyRamp}
                  onChange={(e) => updateSlider('difficultyRamp', Number(e.target.value))}
                  className="studio-slider"
                />
              </div>
            </div>
          </section>

          {/* Prototype Missions */}
          <section aria-label="Missões do protótipo">
            <div className="mb-4 flex items-baseline justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Missões de Teste
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {progress.completedMissionIds.length} de {MISSIONS.length} concluídas
              </span>
            </div>

            <div className="divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
              {MISSIONS.map((mission) => {
                const done = progress.completedMissionIds.includes(mission.id);
                return (
                  <div
                    key={mission.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <span className={done ? 'line-through text-slate-400' : ''}>
                          {mission.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{mission.description}</p>
                    </div>

                    <div className="shrink-0 text-right text-xs tabular-nums">
                      {done ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                          <SealCheckIcon className="h-3.5 w-3.5" />
                          Concluída
                        </span>
                      ) : (
                        <span className="font-mono font-medium text-amber-300">
                          +{mission.reward} frag.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: LOJA & ASAS (SKINS GRATUITAS + PREMIUM GOOGLE PLAY BILLING) */}
      {activeTab === 'hangar' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-slate-800/80">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Loja & Asas de Ícaro
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Desbloqueie skins com pontos de luz ou teste o checkout de skins premium com efeitos exclusivos no voo.
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xs text-slate-400">Pontos de luz</div>
              <div className="font-mono text-xl font-bold text-amber-400">
                {progress.totalShards} frag.
              </div>
            </div>
          </div>

          {/* Sub-section switch: Skins & Asas vs Oficina de Poderes */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#141A26] p-1 border border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setHangarSection('skins');
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  hangarSection === 'skins'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <WingCrestIcon className="h-3.5 w-3.5" />
                <span>Skins & Asas</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setHangarSection('upgrades');
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  hangarSection === 'upgrades'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ForgeEmblemIcon className="h-3.5 w-3.5" />
                <span>Oficina de Poderes</span>
              </button>
            </div>

            {hangarSection === 'skins' ? (
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="tablist"
                  aria-label="Filtrar skins"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#141A26] p-1 border border-slate-800/80"
                >
                  {(
                    [
                      { id: 'all', label: `Todas (${GLIDER_SKINS.length})` },
                      {
                        id: 'free',
                        label: `Fragmentos (${GLIDER_SKINS.filter((s) => s.tier === 'free').length})`,
                      },
                      {
                        id: 'premium',
                        label: `Premium (${GLIDER_SKINS.filter((s) => s.tier === 'premium').length})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={skinFilter === item.id}
                      onClick={() => {
                        soundEngine.playClick();
                        setSkinFilter(item.id);
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        skinFilter === item.id
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onCodeStackChange('android_studio');
                    setSelectedFileId('as_billing');
                    onTabChange('code');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <CodeBracketIcon className="h-3.5 w-3.5" />
                  <span>BillingManager.kt</span>
                </button>
              </div>
            ) : (
              <span className="text-xs text-slate-400">
                Melhorias permanentes aplicadas na hora em todo voo
              </span>
            )}
          </div>

          {hangarSection === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {UPGRADES.map((up) => {
                const level = progress.upgrades[up.id] ?? 0;
                const isMax = level >= up.maxLevel;
                const nextCost = isMax ? 0 : up.costs[level];
                const canAfford = !isMax && progress.totalShards >= nextCost;

                return (
                  <div
                    key={up.id}
                    className={`flex flex-col justify-between rounded-2xl p-5 border transition-colors ${
                      isMax
                        ? 'bg-[#15221D] border-emerald-500/45'
                        : 'bg-[#141A26] border-slate-800/80 hover:border-amber-500/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <AbilityMedallion id={up.id} size="md" />
                          <div>
                            <h3 className="font-display text-base font-semibold text-white">
                              {up.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-400">{up.subtitle}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-1.5">
                        {Array.from({ length: up.maxLevel }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-1.5 flex-1 rounded-full ${
                              idx < level ? 'bg-amber-400' : 'bg-slate-800'
                            }`}
                          />
                        ))}
                        <span className="ml-2 font-mono text-[11px] text-slate-300 tabular-nums">
                          {isMax ? 'MÁX' : `Nv. ${level}/${up.maxLevel}`}
                        </span>
                      </div>

                      <div className="mt-2.5 text-[11px] text-amber-200/90">
                        {up.effectPerLevel}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-800/70 flex items-center justify-between gap-3">
                      <span className="font-mono text-xs text-slate-300 tabular-nums">
                        {isMax ? 'Evolução completa' : `${nextCost} fragmentos`}
                      </span>
                      {isMax ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <SealCheckIcon className="h-3.5 w-3.5" />
                          No Máximo
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyUpgrade(up)}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                            canAfford
                              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                              : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <span>Evoluir</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {hangarSection === 'skins' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredSkins.map((skin) => {
              const unlocked = progress.unlockedSkins.includes(skin.id);
              const equipped = progress.selectedSkinId === skin.id;
              const isPremium = skin.tier === 'premium';
              const canAfford = progress.totalShards >= skin.cost;

              return (
                <div
                  key={skin.id}
                  className={`flex flex-col justify-between rounded-2xl p-5 border transition-colors ${
                    equipped
                      ? 'bg-[#171F30] border-amber-500/60'
                      : isPremium
                        ? 'bg-[#151B29] border-slate-700/90 hover:border-amber-500/40'
                        : 'bg-[#141A26] border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#0D111A] border border-slate-800/80 p-1"
                      style={
                        isPremium
                          ? {
                              backgroundImage: `radial-gradient(circle at 50% 50%, ${skin.trailColor.replace(
                                /0\.\d+\)/,
                                '0.26)'
                              )}, #0D111A 72%)`,
                            }
                          : undefined
                      }
                    >
                      <GliderSvgPreview skin={skin} icarusUrl={icarusUrl} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-white">
                        {skin.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">{skin.subtitle}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-300">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/20 shrink-0"
                          style={{ backgroundColor: skin.primaryColor }}
                        />
                        <span className="font-medium text-amber-200/90">{skin.vfxLabel}</span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-slate-400">
                          {isPremium ? `Play Billing · ${skin.priceBrl}` : 'Fragmentos'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-800/70 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-400 tabular-nums">
                      {unlocked ? (
                        equipped ? (
                          <span className="font-medium text-amber-400">Equipado no voo</span>
                        ) : (
                          <span>Adquirido</span>
                        )
                      ) : isPremium ? (
                        <span className="font-mono font-semibold text-emerald-400">
                          {skin.priceBrl}
                        </span>
                      ) : (
                        <span className="font-mono text-slate-300">{skin.cost} fragmentos</span>
                      )}
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectSkin(skin.id);
                        }}
                        className={`h-9 rounded-lg px-4 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          equipped
                            ? 'bg-slate-800 text-slate-400 cursor-default'
                            : 'bg-slate-100 text-slate-950 hover:bg-white'
                        }`}
                      >
                        {equipped ? 'Em Uso' : 'Equipar'}
                      </button>
                    ) : isPremium ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setPendingPurchaseSkin(skin);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 text-xs font-semibold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0"
                      >
                        <TreasuryIcon className="h-3.5 w-3.5" />
                        <span>Comprar · {skin.priceBrl}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockSkin(skin)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          canAfford
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <PadlockIcon className="h-3.5 w-3.5" />
                        <span>Desbloquear</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* TAB 3: ANDROID STUDIO (KOTLIN) & FLUTTER CODE INSPECTOR */}
      {activeTab === 'code' && (
        <div className="flex flex-col space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-800/80">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                {codeStack === 'android_studio'
                  ? 'Projeto Android Studio (Kotlin + Compose)'
                  : 'Projeto Flutter + Flame'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {codeStack === 'android_studio'
                  ? `Projeto nativo Android pronto para abrir no Android Studio, com física e cores do planador ${selectedSkin.name} sincronizadas.`
                  : `Arquitetura pronta para Android e iOS com as constantes físicas e cores do planador ${selectedSkin.name} sincronizadas.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#141A26] p-1 border border-slate-800/80">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onCodeStackChange('android_studio');
                    setSelectedFileId('as_screen');
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    codeStack === 'android_studio'
                      ? 'bg-emerald-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Android Studio
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onCodeStackChange('flutter');
                    setSelectedFileId('game');
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    codeStack === 'flutter'
                      ? 'bg-sky-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Flutter
                </button>
              </div>

              <button
                type="button"
                onClick={onDownloadBundle}
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0 ${
                  codeStack === 'android_studio'
                    ? 'bg-emerald-400 hover:bg-emerald-300'
                    : 'bg-sky-400 hover:bg-sky-300'
                }`}
              >
                <ExportArrowIcon className="h-3.5 w-3.5" />
                <span>
                  {codeStack === 'android_studio' ? 'Baixar .ZIP Completo' : 'Baixar Projeto'}
                </span>
              </button>
            </div>
          </div>

          {/* File Selector Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll">
            {projectFiles.map((file) => {
              const active = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedFileId(file.id);
                  }}
                  className={`rounded-lg px-3 py-2 font-mono text-xs whitespace-nowrap shrink-0 transition-colors border ${
                    active
                      ? codeStack === 'android_studio'
                        ? 'bg-[#122620] text-emerald-300 border-emerald-500/40'
                        : 'bg-[#172033] text-sky-300 border-sky-500/40'
                      : 'bg-[#121723] text-slate-400 border-slate-800/80 hover:text-slate-200'
                  }`}
                >
                  {file.filename}
                </button>
              );
            })}
          </div>

          {/* Code Viewer Card */}
          <div className="overflow-hidden rounded-2xl bg-[#0B0F17] border border-slate-800/90">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#121824] px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono text-xs font-medium text-slate-200 truncate">
                  {activeFile.path}
                </div>
                <div className="mt-0.5 text-xs text-slate-400 truncate">
                  {activeFile.summary}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyFile}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedId === activeFile.id ? (
                    <>
                      <SealCheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copiado</span>
                    </>
                  ) : (
                    <>
                      <CopySheetsIcon className="h-3.5 w-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingleFile}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-800/70 px-3 text-xs font-medium text-slate-200 border border-slate-700/70 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <ExportArrowIcon className="h-3.5 w-3.5" />
                  <span>Baixar</span>
                </button>
              </div>
            </div>

            <div className="max-h-[420px] overflow-auto p-4 studio-scroll">
              <pre className="font-mono text-[12px] leading-relaxed text-slate-200">
                <code>{activeFile.content}</code>
              </pre>
            </div>
          </div>

          {/* Concise Local Build Instructions */}
          {codeStack === 'android_studio' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs">
              <div className="rounded-xl bg-[#141A26] p-4 border border-slate-800/80">
                <div className="font-semibold text-slate-200">01. Extrair e Abrir</div>
                <p className="mt-1.5 text-slate-400">
                  Baixe o <span className="font-mono text-emerald-300">.ZIP</span> (já inclui sprites em <span className="font-mono text-emerald-300">res/drawable</span>) e abra no Android Studio.
                </p>
              </div>
              <div className="rounded-xl bg-[#141A26] p-4 border border-slate-800/80">
                <div className="font-semibold text-slate-200">02. SKUs na Play Console</div>
                <p className="mt-1.5 text-slate-400">
                  Cadastre <span className="font-mono text-emerald-300">sku_icarus_phoenix</span>, <span className="font-mono text-emerald-300">astral</span> e <span className="font-mono text-emerald-300">helios</span> em Produtos no app.
                </p>
              </div>
              <div className="rounded-xl bg-[#141A26] p-4 border border-slate-800/80">
                <div className="font-semibold text-slate-200">03. Gerar .AAB Assinado</div>
                <p className="mt-1.5 font-mono text-[11px] text-emerald-300">
                  Build → Generate Signed App Bundle (.aab)
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs">
              <div className="rounded-xl bg-[#141A26] p-4 border border-slate-800/80">
                <div className="font-semibold text-slate-200">01. Testar no Android</div>
                <p className="mt-1.5 font-mono text-[11px] text-sky-300">
                  flutter run -d android --release
                </p>
              </div>
              <div className="rounded-xl bg-[#141A26] p-4 border border-slate-800/80">
                <div className="font-semibold text-slate-200">02. Gerar APK (Teste)</div>
                <p className="mt-1.5 font-mono text-[11px] text-sky-300">
                  flutter build apk --release
                </p>
              </div>
              <div className="rounded-xl bg-[#141A26] p-4 border border-slate-800/80">
                <div className="font-semibold text-slate-200">03. Publicar na Play Store</div>
                <p className="mt-1.5 font-mono text-[11px] text-sky-300">
                  flutter build appbundle
                </p>
              </div>
            </div>
          )}
        </div>
      )}
      {/* SIMULATED GOOGLE PLAY BILLING TEST CHECKOUT MODAL */}
      {pendingPurchaseSkin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="play-billing-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#131926] border border-slate-700/90 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <VerifiedShieldIcon className="h-4 w-4" />
                <span>Google Play Billing · Modo Teste</span>
              </div>
              <button
                type="button"
                aria-label="Fechar janela de compra"
                onClick={() => {
                  soundEngine.playClick();
                  setPendingPurchaseSkin(null);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <CloseCrossIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#0D111A] border border-slate-800 p-1"
                  style={{
                    backgroundImage: `radial-gradient(circle at 50% 50%, ${pendingPurchaseSkin.trailColor.replace(
                      /0\.\d+\)/,
                      '0.3)'
                    )}, #0D111A 74%)`,
                  }}
                >
                  <GliderSvgPreview skin={pendingPurchaseSkin} icarusUrl={icarusUrl} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="play-billing-modal-title"
                    className="font-display text-lg font-bold text-white"
                  >
                    {pendingPurchaseSkin.name}
                  </h3>
                  <p className="text-xs text-slate-400">{pendingPurchaseSkin.subtitle}</p>
                  <div className="mt-1.5 font-mono text-[11px] text-slate-400">
                    SKU: <span className="text-slate-200">{pendingPurchaseSkin.skuId}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0D111A] border border-slate-800/90 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Efeito visual exclusivo</span>
                  <span className="font-medium text-amber-300">
                    {pendingPurchaseSkin.vfxLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Tipo de item (Play Console)</span>
                  <span className="font-mono text-slate-200">In-App · Compra única</span>
                </div>
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-200">Valor na Play Store</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {pendingPurchaseSkin.priceBrl}
                  </span>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-400">
                Simulação de protótipo sem cobrança real. No APK Android, este fluxo chama{' '}
                <span className="font-mono text-slate-200">BillingManager.kt</span> usando a
                Google Play Billing Library v7.
              </p>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setPendingPurchaseSkin(null);
                  }}
                  className="h-11 flex-1 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUnlockSkin(pendingPurchaseSkin);
                    setPendingPurchaseSkin(null);
                  }}
                  className="h-11 flex-[1.5] rounded-xl bg-emerald-400 text-xs font-bold text-slate-950 hover:bg-emerald-300 transition-colors"
                >
                  Confirmar Compra (Teste)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
