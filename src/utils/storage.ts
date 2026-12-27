import { AVATARS, BADGES, PROFILE_COLORS } from '../data/badges';
import { CONTINENT_IDS } from '../data/continents';
import { COUNTRIES } from '../data/countries';
import type {
  AppState,
  BadgeCheckContext,
  ContinentId,
  GameMode,
  PlayerProfile,
  QuestionResult,
} from '../types';

const STORAGE_KEY = 'geopop_state_v1';

export const EXPLORER_RANKS = [
  { level: 1, minXp: 0, title: 'Curieuse' },
  { level: 2, minXp: 150, title: 'Voyageuse' },
  { level: 3, minXp: 400, title: 'Exploratrice' },
  { level: 4, minXp: 800, title: 'Navigatrice' },
  { level: 5, minXp: 1400, title: 'Cartographe' },
  { level: 6, minXp: 2200, title: 'Globe-trotteuse' },
  { level: 7, minXp: 3400, title: 'Légende GeoPop' },
];

export function getLevelInfo(xp: number) {
  let current = EXPLORER_RANKS[0];
  let next = EXPLORER_RANKS[1];

  for (let i = 0; i < EXPLORER_RANKS.length; i++) {
    if (xp >= EXPLORER_RANKS[i].minXp) {
      current = EXPLORER_RANKS[i];
      next = EXPLORER_RANKS[i + 1] ?? EXPLORER_RANKS[i];
    }
  }

  const isMax = current.level === EXPLORER_RANKS[EXPLORER_RANKS.length - 1].level;
  const span = Math.max(1, next.minXp - current.minXp);
  const progress = isMax ? 100 : Math.min(100, Math.round(((xp - current.minXp) / span) * 100));

  return {
    level: current.level,
    title: current.title,
    currentMinXp: current.minXp,
    nextMinXp: next.minXp,
    progress,
    isMax,
  };
}

export function getDefaultState(): AppState {
  return {
    version: 1,
    soundEnabled: true,
    activeProfileId: null,
    profiles: [],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.profiles)) return getDefaultState();
    return {
      version: 1,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      activeProfileId:
        typeof parsed.activeProfileId === 'string' &&
        parsed.profiles.some((p) => p.id === parsed.activeProfileId)
          ? parsed.activeProfileId
          : parsed.profiles[0]?.id ?? null,
      profiles: parsed.profiles,
    };
  } catch {
    return getDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function createProfile(
  name: string,
  avatarId?: string,
  accentColor?: string
): PlayerProfile {
  const cleanName = name.trim().slice(0, 18) || 'Exploratrice';
  return {
    id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    avatarId: avatarId || AVATARS[0].id,
    accentColor: accentColor || PROFILE_COLORS[0].value,
    xp: 0,
    bestStreak: 0,
    gamesPlayed: 0,
    perfectRounds: 0,
    flagsCorrectTotal: 0,
    pinsCloseTotal: 0,
    countryStats: {},
    unlockedBadges: [],
    continentsPlayed: [],
    createdAt: Date.now(),
  };
}

export function computeContinentMastery(profile: PlayerProfile | null): Record<ContinentId, number> {
  const out = {} as Record<ContinentId, number>;
  for (const cid of CONTINENT_IDS) {
    const list = COUNTRIES.filter((c) => c.continent === cid);
    if (!profile || list.length === 0) {
      out[cid] = 0;
      continue;
    }
    let mastered = 0;
    for (const c of list) {
      const s = profile.countryStats[c.iso2];
      if (!s) continue;
      if (s.correct >= 1 && s.correct >= s.wrong) {
        mastered += s.correct >= 2 ? 1 : 0.7;
      } else if (s.correct > 0) {
        mastered += 0.35;
      }
    }
    out[cid] = Math.min(100, Math.round((mastered / list.length) * 100));
  }
  return out;
}

export function computeGlobalMastery(profile: PlayerProfile | null): number {
  if (!profile) return 0;
  let score = 0;
  for (const c of COUNTRIES) {
    const s = profile.countryStats[c.iso2];
    if (!s) continue;
    if (s.correct >= 1 && s.correct >= s.wrong) {
      score += s.correct >= 2 ? 1 : 0.7;
    } else if (s.correct > 0) {
      score += 0.35;
    }
  }
  return Math.min(100, Math.round((score / COUNTRIES.length) * 100));
}

export function getMissedCountries(profile: PlayerProfile | null) {
  if (!profile) return [];
  return COUNTRIES.filter((c) => {
    const s = profile.countryStats[c.iso2];
    return s && s.wrong > 0 && s.wrong >= s.correct;
  });
}

export function applyRoundResults(
  profile: PlayerProfile,
  results: QuestionResult[],
  mode: GameMode,
  maxStreak: number
): { updated: PlayerProfile; newlyUnlockedBadges: string[]; totalXp: number } {
  const now = Date.now();
  const nextStats = { ...profile.countryStats };
  let totalXp = 0;
  let roundCorrect = 0;
  let roundPinsClose = 0;
  let flagsCorrect = 0;
  let roundHintsUsed = 0;
  const continentsTouched = new Set<ContinentId>(profile.continentsPlayed);

  for (const r of results) {
    const iso = r.question.country.iso2;
    const prev = nextStats[iso] || { correct: 0, wrong: 0, lastSeen: 0 };
    const usedHint = !!r.hintUsed;
    if (usedHint) roundHintsUsed += 1;
    nextStats[iso] = {
      correct: prev.correct + (r.correct ? (usedHint ? 0.5 : 1) : 0),
      wrong: prev.wrong + (r.correct ? 0 : 1),
      lastSeen: now,
    };
    totalXp += r.xpEarned;
    if (r.correct) {
      roundCorrect += 1;
      if (mode === 'flags') flagsCorrect += 1;
    }
    if (typeof r.distanceKm === 'number' && r.distanceKm <= 250) {
      roundPinsClose += 1;
    }
    continentsTouched.add(r.question.country.continent);
  }

  const updated: PlayerProfile = {
    ...profile,
    xp: profile.xp + totalXp,
    bestStreak: Math.max(profile.bestStreak, maxStreak),
    gamesPlayed: profile.gamesPlayed + 1,
    perfectRounds:
      profile.perfectRounds +
      (results.length >= 5 && roundCorrect === results.length && roundHintsUsed === 0 ? 1 : 0),
    flagsCorrectTotal: profile.flagsCorrectTotal + flagsCorrect,
    pinsCloseTotal: profile.pinsCloseTotal + roundPinsClose,
    countryStats: nextStats,
    continentsPlayed: Array.from(continentsTouched),
    unlockedBadges: [...profile.unlockedBadges],
  };

  const context: BadgeCheckContext = {
    roundCorrectCount: roundCorrect,
    roundTotal: results.length,
    roundMaxStreak: maxStreak,
    roundMode: mode,
    roundPinsClose,
    roundHintsUsed,
    continentMastery: computeContinentMastery(updated),
  };

  const newlyUnlockedBadges: string[] = [];
  for (const badge of BADGES) {
    if (!updated.unlockedBadges.includes(badge.id) && badge.check(updated, context)) {
      updated.unlockedBadges.push(badge.id);
      newlyUnlockedBadges.push(badge.id);
    }
  }

  return { updated, newlyUnlockedBadges, totalXp };
}

export function getAvatar(avatarId: string) {
  return AVATARS.find((a) => a.id === avatarId) ?? AVATARS[0];
}
