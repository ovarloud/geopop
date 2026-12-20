import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Building2,
  Compass,
  Flag,
  Globe2,
  Play,
  Target,
  Users,
} from 'lucide-react';
import { ALL_REGIONS, CONTINENT_MAP } from './data/continents';
import { Header } from './components/Header';
import {
  InstallAppBanner,
  InstallAppModal,
  useInstallApp,
} from './components/InstallAppBanner';
import { PassportView } from './components/PassportView';
import { ProfileModal } from './components/ProfileModal';
import { ProfilesView } from './components/ProfilesView';
import { WorldMap } from './components/WorldMap';
import { CitiesQuizGame } from './components/games/CitiesQuizGame';
import { FlagsQuizGame } from './components/games/FlagsQuizGame';
import { MapQuizGame } from './components/games/MapQuizGame';
import { RoundSummary } from './components/games/RoundSummary';
import type {
  AppState,
  AppTab,
  CitiesSubMode,
  Country,
  Difficulty,
  FlagsSubMode,
  GameMode,
  PlayerProfile,
  QuestionResult,
  QuizQuestion,
  RegionFilter,
  RoundSummaryData,
} from './types';
import { generateRound } from './utils/quizGenerator';
import { playSelect, playTap, setSoundEnabled } from './utils/sound';
import {
  applyRoundResults,
  computeContinentMastery,
  createProfile,
  getMissedCountries,
  loadState,
  saveState,
} from './utils/storage';

const MODE_CARDS: Array<{
  id: GameMode;
  title: string;
  subtitle: string;
  color: string;
  colorDark: string;
  colorSoft: string;
  icon: typeof Globe2;
}> = [
  {
    id: 'map',
    title: 'Mappemonde',
    subtitle: 'Trouve le pays sur la carte',
    color: '#3B82F6',
    colorDark: '#1D4ED8',
    colorSoft: '#DBEAFE',
    icon: Globe2,
  },
  {
    id: 'cities',
    title: 'Capitales & Villes',
    subtitle: 'QCM rapide & épingle sur carte',
    color: '#00C2A8',
    colorDark: '#009682',
    colorSoft: '#D8FAF4',
    icon: Building2,
  },
  {
    id: 'flags',
    title: 'Drapeaux',
    subtitle: 'Devine le pays grâce au drapeau',
    color: '#FF5C8A',
    colorDark: '#D63665',
    colorSoft: '#FFE4EC',
    icon: Flag,
  },
];

const DIFFICULTIES: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'college', label: 'Collège', desc: 'Les essentiels' },
  { id: 'lycee', label: 'Lycée', desc: 'Plus de défis' },
  { id: 'expert', label: 'Expert', desc: 'Tout le monde' },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadState();
    setSoundEnabled(loaded.soundEnabled);
    return loaded;
  });

  const [tab, setTab] = useState<AppTab>('play');
  const [region, setRegion] = useState<RegionFilter>('world');
  const [mode, setMode] = useState<GameMode>('map');
  const [difficulty, setDifficulty] = useState<Difficulty>('college');
  const [citiesSubMode, setCitiesSubMode] = useState<CitiesSubMode>('mixed');
  const [flagsSubMode, setFlagsSubMode] = useState<FlagsSubMode>('mixed');

  const [activeRound, setActiveRound] = useState<{
    mode: GameMode;
    region: RegionFilter;
    difficulty: Difficulty;
    questions: QuizQuestion[];
  } | null>(null);
  const [roundSummary, setRoundSummary] = useState<RoundSummaryData | null>(null);

  const [modalMode, setModalMode] = useState<'none' | 'create' | 'edit'>('none');
  const [editingProfile, setEditingProfile] = useState<PlayerProfile | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const installApp = useInstallApp();

  // Persist state on every change
  useEffect(() => {
    saveState(state);
    setSoundEnabled(state.soundEnabled);
  }, [state]);

  const activeProfile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? null,
    [state.profiles, state.activeProfileId]
  );

  const continentMastery = useMemo(() => computeContinentMastery(activeProfile), [activeProfile]);
  const missedCountries = useMemo(() => getMissedCountries(activeProfile), [activeProfile]);

  const showOnboarding = state.profiles.length === 0;

  const handleToggleSound = () => {
    setState((prev) => {
      const next = !prev.soundEnabled;
      setSoundEnabled(next);
      return { ...prev, soundEnabled: next };
    });
  };

  const handleCreateProfile = (name: string, avatarId: string, accentColor: string) => {
    const created = createProfile(name, avatarId, accentColor);
    playTap();
    setState((prev) => ({
      ...prev,
      activeProfileId: created.id,
      profiles: [...prev.profiles, created],
    }));
    setModalMode('none');
  };

  const handleUpdateProfile = (name: string, avatarId: string, accentColor: string) => {
    if (!editingProfile) return;
    playTap();
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === editingProfile.id ? { ...p, name, avatarId, accentColor } : p
      ),
    }));
    setEditingProfile(null);
    setModalMode('none');
  };

  const handleDeleteProfile = (id: string) => {
    setState((prev) => {
      const remaining = prev.profiles.filter((p) => p.id !== id);
      const nextActive =
        prev.activeProfileId === id ? remaining[0]?.id ?? null : prev.activeProfileId;
      return { ...prev, profiles: remaining, activeProfileId: nextActive };
    });
  };

  const startRound = (
    overrideMode: GameMode = mode,
    overrideRegion: RegionFilter = region,
    customCountries?: Country[]
  ) => {
    playTap();
    const qs = generateRound({
      mode: overrideMode,
      region: customCountries ? 'world' : overrideRegion,
      difficulty,
      profile: activeProfile,
      count: customCountries ? Math.min(10, customCountries.length) : 10,
      citiesSubMode,
      flagsSubMode,
      customCountries,
    });
    setRoundSummary(null);
    setActiveRound({
      mode: overrideMode,
      region: customCountries ? 'world' : overrideRegion,
      difficulty,
      questions: qs,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRoundFinish = (results: QuestionResult[], maxStreak: number) => {
    if (!activeRound || !activeProfile) return;
    const prevXp = activeProfile.xp;
    const { updated, newlyUnlockedBadges, totalXp } = applyRoundResults(
      activeProfile,
      results,
      activeRound.mode,
      maxStreak
    );

    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
    }));

    setRoundSummary({
      mode: activeRound.mode,
      region: activeRound.region,
      difficulty: activeRound.difficulty,
      results,
      totalXp,
      maxStreak,
      newlyUnlockedBadges,
      previousXp: prevXp,
      newXp: updated.xp,
    });
    setActiveRound(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitGame = () => {
    playTap();
    setActiveRound(null);
    setRoundSummary(null);
  };

  const activeRegionMeta = CONTINENT_MAP[region];
  const activeModeMeta = MODE_CARDS.find((m) => m.id === mode) ?? MODE_CARDS[0];

  const isPlayingOrSummary = !!activeRound || !!roundSummary;

  return (
    <div className="app-shell flex flex-col">
      <Header
        profile={activeProfile}
        soundEnabled={state.soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenProfiles={() => {
          playTap();
          if (activeRound) {
            if (window.confirm('Quitter la partie en cours pour changer de profil ?')) {
              setActiveRound(null);
              setRoundSummary(null);
              setTab('profiles');
            }
          } else {
            setRoundSummary(null);
            setTab('profiles');
          }
        }}
      />

      <main className="flex-1 w-full">
        {activeRound ? (
          activeRound.mode === 'map' ? (
            <MapQuizGame
              questions={activeRound.questions}
              region={activeRound.region}
              onFinish={handleRoundFinish}
              onExit={handleExitGame}
            />
          ) : activeRound.mode === 'cities' ? (
            <CitiesQuizGame
              questions={activeRound.questions}
              region={activeRound.region}
              onFinish={handleRoundFinish}
              onExit={handleExitGame}
            />
          ) : (
            <FlagsQuizGame
              questions={activeRound.questions}
              region={activeRound.region}
              onFinish={handleRoundFinish}
              onExit={handleExitGame}
            />
          )
        ) : roundSummary ? (
          <RoundSummary
            summary={roundSummary}
            onReplay={() => startRound(roundSummary.mode, roundSummary.region)}
            onReviewMistakes={(countries) => startRound(roundSummary.mode, 'world', countries)}
            onHome={handleExitGame}
          />
        ) : tab === 'passport' && activeProfile ? (
          <PassportView
            profile={activeProfile}
            onReviewMissed={(countries) => startRound('map', 'world', countries)}
          />
        ) : tab === 'profiles' ? (
          <ProfilesView
            profiles={state.profiles}
            activeProfileId={activeProfile?.id ?? null}
            onSelectProfile={(id) => {
              playSelect();
              setState((prev) => ({ ...prev, activeProfileId: id }));
            }}
            onAddProfile={() => {
              playTap();
              setModalMode('create');
            }}
            onEditProfile={(p) => {
              playTap();
              setEditingProfile(p);
              setModalMode('edit');
            }}
            onDeleteProfile={handleDeleteProfile}
            onOpenInstall={
              !installApp.standalone
                ? () => {
                    playTap();
                    setInstallModalOpen(true);
                  }
                : undefined
            }
          />
        ) : (
          /* ============== HOME / PLAY ============== */
          <div className="max-w-4xl mx-auto px-3.5 pt-2.5 pb-28 space-y-2.5">
            {/* Compact install banner (hidden automatically once installed standalone) */}
            {!installApp.standalone && !installApp.dismissed && (
              <InstallAppBanner
                onOpenModal={() => setInstallModalOpen(true)}
                onDismiss={installApp.dismiss}
              />
            )}

            {/* Brand headline */}
            <div className="flex items-end justify-between gap-2 px-0.5">
              <div>
                <h1 className="text-2xl sm:text-[1.75rem] font-bold text-slate-900 leading-none">
                  Geo<span style={{ color: '#FF5C8A' }}>Pop</span>
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5">
                  Choisis un continent sur la carte et lance le défi !
                </p>
              </div>
              {missedCountries.length > 0 && (
                <button
                  type="button"
                  onClick={() => startRound('flags', 'world', missedCountries.slice(0, 10))}
                  className="px-3 h-9 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-800 text-xs font-extrabold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
                >
                  <Target className="w-3.5 h-3.5" />
                  Réviser ({missedCountries.length})
                </button>
              )}
            </div>

            {/* Interactive World Map picker */}
            <WorldMap
              interactionMode="picker"
              region={region}
              onSelectRegion={(r) => {
                playSelect();
                setRegion(r === region ? 'world' : r);
              }}
              heightClass="h-[220px] sm:h-[275px]"
              compactControls
            />

            {/* Continent pills */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-3.5 px-3.5">
              {ALL_REGIONS.map((reg) => {
                const active = region === reg.id;
                const pct =
                  reg.id === 'world'
                    ? null
                    : continentMastery[reg.id as keyof typeof continentMastery] ?? 0;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    id={`region-pill-${reg.id}`}
                    onClick={() => {
                      playSelect();
                      setRegion(reg.id);
                    }}
                    className="px-3.5 h-11 rounded-2xl border-2 font-extrabold text-xs whitespace-nowrap flex items-center gap-1.5 shrink-0 transition active:translate-y-[1px]"
                    style={{
                      backgroundColor: active ? reg.color : '#FFFFFF',
                      borderColor: active ? reg.colorDark : '#E1E9F6',
                      color: active ? '#FFFFFF' : '#334155',
                      boxShadow: active ? `0 3px 0 ${reg.colorDark}` : '0 2px 0 #E1E9F6',
                    }}
                  >
                    <span>{reg.shortName}</span>
                    {pct !== null && (
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[10px]"
                        style={{
                          backgroundColor: active ? 'rgba(255,255,255,0.25)' : reg.colorSoft,
                          color: active ? '#FFFFFF' : reg.colorDark,
                        }}
                      >
                        {pct}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 3 Game Mode Cards */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {MODE_CARDS.map((card) => {
                const Icon = card.icon;
                const active = mode === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    id={`mode-card-${card.id}`}
                    onClick={() => {
                      playSelect();
                      setMode(card.id);
                    }}
                    className="p-2.5 sm:p-3 rounded-[1.15rem] sm:rounded-[1.25rem] border-2 text-center sm:text-left flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 transition active:translate-y-[2px]"
                    style={{
                      backgroundColor: active ? card.colorSoft : '#FFFFFF',
                      borderColor: active ? card.color : '#E1E9F6',
                      boxShadow: active ? `0 4px 0 ${card.colorDark}` : '0 3px 0 #E4ECF8',
                    }}
                  >
                    <span
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-sm"
                      style={{ backgroundColor: card.color }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] sm:text-[15px] font-extrabold text-slate-900 leading-tight">
                        {card.id === 'cities' ? (
                          <>
                            <span className="sm:hidden">Capitales</span>
                            <span className="hidden sm:inline">{card.title}</span>
                          </>
                        ) : (
                          card.title
                        )}
                      </div>
                      <div className="hidden sm:block text-xs font-semibold text-slate-500 mt-0.5 leading-snug">
                        {card.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Optional Sub-mode selector for Cities or Flags */}
            {mode === 'cities' && (
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border-2 border-slate-200/80">
                {[
                  { id: 'mixed' as const, label: 'Mixte' },
                  { id: 'qcm' as const, label: 'QCM Rapide' },
                  { id: 'pin' as const, label: 'Épingle carte' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setCitiesSubMode(opt.id);
                    }}
                    className={`flex-1 h-9 rounded-xl text-xs font-extrabold transition ${
                      citiesSubMode === opt.id
                        ? 'bg-teal-500 text-white shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {mode === 'flags' && (
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border-2 border-slate-200/80">
                {[
                  { id: 'mixed' as const, label: 'Mixte' },
                  { id: 'flag_to_country' as const, label: 'Drapeau → Pays' },
                  { id: 'country_to_flag' as const, label: 'Pays → Drapeau' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      setFlagsSubMode(opt.id);
                    }}
                    className={`flex-1 h-9 rounded-xl text-xs font-extrabold transition ${
                      flagsSubMode === opt.id
                        ? 'bg-pink-500 text-white shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Difficulty selector */}
            <div className="card-arcade p-2">
              <div className="grid grid-cols-3 gap-1.5">
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      id={`diff-btn-${d.id}`}
                      onClick={() => {
                        playTap();
                        setDifficulty(d.id);
                      }}
                      className={`py-1.5 px-2 rounded-xl border-2 transition text-center ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                          : 'bg-slate-50 border-transparent text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-xs font-extrabold leading-tight">{d.label}</div>
                      <div
                        className={`text-[10px] font-semibold mt-0.5 ${
                          active ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        {d.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Big arcade CTA */}
            <button
              type="button"
              id="start-game-btn"
              onClick={() => startRound()}
              className="w-full h-[52px] text-white text-lg btn-arcade flex items-center justify-center gap-2.5"
              style={{
                backgroundColor: activeModeMeta.color,
                ['--btn-shadow' as string]: activeModeMeta.colorDark,
              }}
            >
              <Play className="w-5 h-5 fill-white" />
              <span>
                Jouer · {activeRegionMeta.shortName}
              </span>
            </button>
          </div>
        )}
      </main>

      {/* Bottom mobile navigation */}
      {!isPlayingOrSummary && (
        <nav
          aria-label="Navigation principale"
          className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 safe-bottom"
        >
          <div className="max-w-md mx-auto grid grid-cols-3 gap-1 px-2 pt-1.5">
            {[
              { id: 'play' as const, label: 'Jouer', icon: Compass },
              { id: 'passport' as const, label: 'Passeport', icon: Award },
              { id: 'profiles' as const, label: 'Profils', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  id={`nav-tab-${item.id}`}
                  onClick={() => {
                    playTap();
                    setTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex flex-col items-center justify-center h-12 rounded-2xl transition ${
                    active ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] font-extrabold mt-0.5">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* First-launch onboarding modal */}
      {showOnboarding && (
        <ProfileModal isFirstLaunch onSave={handleCreateProfile} />
      )}

      {/* Add / Edit profile modal */}
      {!showOnboarding && modalMode === 'create' && (
        <ProfileModal
          title="Ajouter un profil"
          submitLabel="Créer ce profil"
          onSave={handleCreateProfile}
          onClose={() => setModalMode('none')}
        />
      )}

      {!showOnboarding && modalMode === 'edit' && editingProfile && (
        <ProfileModal
          title="Modifier le profil"
          submitLabel="Sauvegarder"
          initialName={editingProfile.name}
          initialAvatarId={editingProfile.avatarId}
          initialColor={editingProfile.accentColor}
          onSave={handleUpdateProfile}
          onClose={() => {
            setEditingProfile(null);
            setModalMode('none');
          }}
        />
      )}

      {installModalOpen && (
        <InstallAppModal
          canPromptNative={installApp.canPromptNative}
          onTriggerNativePrompt={installApp.triggerNativePrompt}
          onClose={() => setInstallModalOpen(false)}
        />
      )}
    </div>
  );
}
