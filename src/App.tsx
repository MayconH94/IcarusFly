import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CodeBracketIcon,
  ExportArrowIcon,
  PlayChevronIcon,
  TuningDialIcon,
  WingCrestIcon,
} from './components/GameIcons';
import { MobileGameCanvas } from './components/MobileGameCanvas';
import { CodeStack, WorkbenchPanels } from './components/WorkbenchPanels';
import {
  DEFAULT_PHYSICS,
  DEFAULT_UPGRADES,
  DEVICE_PRESETS,
  DevicePresetId,
  GAME_MODES,
  GLIDER_SKINS,
  GameModeId,
  GameState,
  GliderSkin,
  INITIAL_PROGRESS,
  MISSIONS,
  MobileNavTab,
  PhysicsConfig,
  PlayerProgress,
  RunSummary,
  UpgradeDef,
  WorkbenchTab,
} from './types/game';
import { buildAndroidStudioZipBlob } from './utils/androidStudioCodeGen';
import { buildExportBundleText } from './utils/flutterCodeGen';
import { soundEngine } from './utils/sound';

const PROGRESS_STORAGE_KEY = 'asas_de_sol_progress_v1';
const PHYSICS_STORAGE_KEY = 'asas_de_sol_physics_v1';

function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...INITIAL_PROGRESS,
      ...parsed,
      unlockedSkins:
        Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
          ? parsed.unlockedSkins
          : INITIAL_PROGRESS.unlockedSkins,
      completedMissionIds: Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds
        : [],
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades ?? {}),
      },
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

function loadPhysics(): PhysicsConfig {
  try {
    const raw = window.localStorage.getItem(PHYSICS_STORAGE_KEY);
    if (!raw) return DEFAULT_PHYSICS;
    const parsed = JSON.parse(raw) as Partial<PhysicsConfig>;
    return { ...DEFAULT_PHYSICS, ...parsed };
  } catch {
    return DEFAULT_PHYSICS;
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameModeId, setGameModeId] = useState<GameModeId>('classic');
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('code');
  const [codeStack, setCodeStack] = useState<CodeStack>('android_studio');
  const [mobileTab, setMobileTab] = useState<MobileNavTab>('play');
  const [devicePresetId, setDevicePresetId] = useState<DevicePresetId>('pixel9');
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [physics, setPhysics] = useState<PhysicsConfig>(() => loadPhysics());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    soundEngine.setEnabled(progress.soundEnabled);
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PHYSICS_STORAGE_KEY, JSON.stringify(physics));
    } catch {
      // Ignore storage quota errors
    }
  }, [physics]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const selectedSkin = useMemo(
    () => GLIDER_SKINS.find((s) => s.id === progress.selectedSkinId) ?? GLIDER_SKINS[0],
    [progress.selectedSkinId]
  );

  const activeDevice = useMemo(
    () => DEVICE_PRESETS.find((d) => d.id === devicePresetId) ?? DEVICE_PRESETS[0],
    [devicePresetId]
  );

  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      soundEngine.setEnabled(nextEnabled);
      if (nextEnabled) soundEngine.playClick();
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, []);

  const handleRunFinished = useCallback(
    (raw: Omit<RunSummary, 'isNewBest' | 'newlyCompletedMissions'>): RunSummary => {
      let computedSummary: RunSummary = {
        ...raw,
        isNewBest: false,
        newlyCompletedMissions: [],
      };

      setProgress((prev) => {
        const isNewBest = raw.score > prev.bestScore;
        const newlyCompleted: string[] = [];
        let bonusShards = 0;

        for (const m of MISSIONS) {
          if (prev.completedMissionIds.includes(m.id)) continue;
          const achieved =
            (m.metric === 'reachedSun' && raw.reachedSun) ||
            (m.metric === 'distance' && raw.distance >= m.target) ||
            (m.metric === 'shards' && raw.shards >= m.target) ||
            (m.metric === 'combo' && raw.maxCombo >= m.target) ||
            (m.metric === 'nearMisses' && raw.nearMisses >= m.target) ||
            (m.metric === 'portals' && raw.portalsPassed >= m.target);

          if (achieved) {
            newlyCompleted.push(m.id);
            bonusShards += m.reward;
          }
        }

        const modeDef = GAME_MODES.find((m) => m.id === raw.modeId) ?? GAME_MODES[0];
        const nextSunStreak = raw.reachedSun ? prev.sunStreak + 1 : 0;
        const sunClearBonus = raw.reachedSun ? 15 + Math.min(25, nextSunStreak * 5) : 0;
        const earnedShards = Math.round(raw.shards * modeDef.shardBonusMultiplier);

        computedSummary = {
          ...raw,
          isNewBest,
          newlyCompletedMissions: newlyCompleted,
        };

        return {
          ...prev,
          bestScore: Math.max(prev.bestScore, raw.score),
          bestDistance: Math.max(prev.bestDistance, raw.distance),
          totalShards: prev.totalShards + earnedShards + bonusShards + sunClearBonus,
          gamesPlayed: prev.gamesPlayed + 1,
          sunStreak: nextSunStreak,
          bestStreak: Math.max(prev.bestStreak, nextSunStreak),
          completedMissionIds: [...prev.completedMissionIds, ...newlyCompleted],
        };
      });

      return computedSummary;
    },
    []
  );

  const handleSelectSkin = useCallback((skinId: string) => {
    setProgress((prev) => ({ ...prev, selectedSkinId: skinId }));
  }, []);

  const handleUnlockSkin = useCallback(
    (skin: GliderSkin) => {
      setProgress((prev) => {
        if (prev.unlockedSkins.includes(skin.id)) {
          return prev;
        }
        if (skin.tier === 'premium') {
          soundEngine.playUnlock();
          showToast(`${skin.name} adquirido (modo teste) e equipado`);
          return {
            ...prev,
            unlockedSkins: [...prev.unlockedSkins, skin.id],
            selectedSkinId: skin.id,
          };
        }
        if (prev.totalShards < skin.cost) {
          return prev;
        }
        soundEngine.playUnlock();
        showToast(`${skin.name} desbloqueado e equipado`);
        return {
          ...prev,
          totalShards: prev.totalShards - skin.cost,
          unlockedSkins: [...prev.unlockedSkins, skin.id],
          selectedSkinId: skin.id,
        };
      });
    },
    [showToast]
  );

  const handleBuyUpgrade = useCallback(
    (upgrade: UpgradeDef) => {
      setProgress((prev) => {
        const currentLevel = prev.upgrades[upgrade.id] ?? 0;
        if (currentLevel >= upgrade.maxLevel) return prev;
        const cost = upgrade.costs[currentLevel];
        if (prev.totalShards < cost) return prev;

        soundEngine.playUnlock();
        showToast(`${upgrade.name} evoluído para o Nível ${currentLevel + 1}`);
        return {
          ...prev,
          totalShards: prev.totalShards - cost,
          upgrades: {
            ...prev.upgrades,
            [upgrade.id]: currentLevel + 1,
          },
        };
      });
    },
    [showToast]
  );

  const handleDownloadBundle = useCallback(async () => {
    soundEngine.playClick();
    const isAndroidStudio = codeStack === 'android_studio';
    if (isAndroidStudio) {
      const zipBlob = await buildAndroidStudioZipBlob(physics, selectedSkin);
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'AsasDeSol_AndroidStudio.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Projeto Android Studio (.zip) com sprites exportado');
      return;
    }

    const content = buildExportBundleText(physics, selectedSkin);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'asas_de_sol_flutter_prototype.dart';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Protótipo Flutter exportado com sucesso');
  }, [codeStack, physics, selectedSkin, showToast]);

  const handleDesktopNav = (target: MobileNavTab) => {
    soundEngine.playClick();
    setMobileTab(target);
    if (target !== 'play') {
      setWorkbenchTab(target);
    }
  };

  const handleOpenHangarFromGame = useCallback(() => {
    setWorkbenchTab('hangar');
    setMobileTab('hangar');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#0D111A] text-slate-100">
      {/* TOP BAR CONTRACT: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 h-14 border-b border-slate-800/80 bg-[#0D111A]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#jogar"
            onClick={(e) => {
              e.preventDefault();
              handleDesktopNav('play');
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Asas de Sol
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            <button
              type="button"
              onClick={() => handleDesktopNav('play')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                mobileTab === 'play' ? 'text-white' : ''
              }`}
            >
              Jogar
            </button>
            <button
              type="button"
              onClick={() => handleDesktopNav('physics')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                workbenchTab === 'physics' && mobileTab !== 'play' ? 'text-white' : ''
              }`}
            >
              Física
            </button>
            <button
              type="button"
              onClick={() => handleDesktopNav('hangar')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                workbenchTab === 'hangar' ? 'text-white' : ''
              }`}
            >
              Loja
            </button>
            <button
              type="button"
              onClick={() => handleDesktopNav('code')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                workbenchTab === 'code' ? 'text-white' : ''
              }`}
            >
              Android Studio
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadBundle}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <ExportArrowIcon className="h-3.5 w-3.5" />
              <span>{codeStack === 'android_studio' ? 'Exportar .ZIP' : 'Exportar Dart'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-0 sm:px-6 lg:px-8 pb-16 lg:pb-10 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-10 items-start">
          {/* LEFT / PRIMARY ANCHOR: PLAYABLE MOBILE PROTOTYPE */}
          <section
            aria-label="Simulador interativo do jogo mobile"
            className={`lg:col-span-5 flex flex-col items-center ${
              mobileTab === 'play' ? 'block' : 'hidden lg:flex'
            }`}
          >
            {/* Desktop Device Viewport Switcher */}
            <div className="hidden lg:flex w-full max-w-[400px] items-center justify-between mb-4">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#141A26] p-1 border border-slate-800/80">
                {DEVICE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setDevicePresetId(preset.id);
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      devicePresetId === preset.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {activeDevice.aspectLabel}
              </span>
            </div>

            {/* Mobile full-bleed stage on <lg, slim crisp phone frame on lg+ */}
            <div
              className="w-full h-[calc(100dvh-7rem)] sm:my-4 sm:h-[680px] sm:max-w-[390px] sm:rounded-[32px] sm:border-[6px] sm:border-[#1E2638] sm:shadow-2xl sm:shadow-black/50 lg:my-0 lg:max-w-full lg:w-[var(--device-w)] lg:h-[var(--device-h)] overflow-hidden bg-[#131A36] transition-all duration-200"
              style={
                {
                  '--device-w': `${activeDevice.width}px`,
                  '--device-h': `${activeDevice.height}px`,
                } as React.CSSProperties
              }
            >
              <MobileGameCanvas
                gameState={gameState}
                onGameStateChange={setGameState}
                modeId={gameModeId}
                onModeChange={setGameModeId}
                physics={physics}
                skin={selectedSkin}
                progress={progress}
                onToggleSound={handleToggleSound}
                onRunFinished={handleRunFinished}
                onOpenHangar={handleOpenHangarFromGame}
                onSelectSkin={handleSelectSkin}
                onUnlockSkin={handleUnlockSkin}
                onBuyUpgrade={handleBuyUpgrade}
              />
            </div>

            {/* Quiet keyboard / touch tip beneath desktop frame */}
            <div className="hidden lg:flex mt-4 items-center gap-3 text-xs text-slate-400">
              <span>Mouse ou toque para guiar</span>
              <span aria-hidden="true">·</span>
              <span>Teclas ← → / A D</span>
              <span aria-hidden="true">·</span>
              <span>Espaço para Impulso</span>
            </div>
          </section>

          {/* RIGHT COLUMN: PHYSICS, HANGAR & FLUTTER CODE WORKBENCH */}
          <section
            aria-label="Ferramentas do protótipo Flutter"
            className={`lg:col-span-7 px-4 py-6 sm:px-0 lg:py-0 ${
              mobileTab !== 'play' ? 'block' : 'hidden lg:block'
            }`}
          >
            <WorkbenchPanels
              activeTab={workbenchTab}
              onTabChange={(tab) => {
                setWorkbenchTab(tab);
                setMobileTab(tab);
              }}
              codeStack={codeStack}
              onCodeStackChange={setCodeStack}
              physics={physics}
              onPhysicsChange={setPhysics}
              progress={progress}
              selectedSkin={selectedSkin}
              onSelectSkin={handleSelectSkin}
              onUnlockSkin={handleUnlockSkin}
              onBuyUpgrade={handleBuyUpgrade}
              onDownloadBundle={handleDownloadBundle}
            />
          </section>
        </div>
      </main>

      {/* MOBILE FIXED BOTTOM TAB BAR (Only <lg, compact 56px to respect 15% sticky cap) */}
      <nav
        aria-label="Navegação mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-slate-800/90 bg-[#0D111A]/95 backdrop-blur-md"
      >
        <div className="grid h-full grid-cols-4">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMobileTab('play');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              mobileTab === 'play' ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <PlayChevronIcon className="h-5 w-5" />
            <span>Jogar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWorkbenchTab('physics');
              setMobileTab('physics');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              mobileTab === 'physics' ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <TuningDialIcon className="h-5 w-5" />
            <span>Física</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWorkbenchTab('hangar');
              setMobileTab('hangar');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              mobileTab === 'hangar' ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <WingCrestIcon className="h-5 w-5" />
            <span>Loja</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWorkbenchTab('code');
              setMobileTab('code');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              mobileTab === 'code' ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            <CodeBracketIcon className="h-5 w-5" />
            <span>Android</span>
          </button>
        </div>
      </nav>

      {/* Subtle Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-100 shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
