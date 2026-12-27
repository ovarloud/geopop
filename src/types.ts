export type ContinentId =
  | 'europe'
  | 'africa'
  | 'asia'
  | 'north_america'
  | 'south_america'
  | 'oceania';

export type RegionFilter = ContinentId | 'world';

export type Difficulty = 'college' | 'lycee' | 'expert';

export type GameMode = 'map' | 'cities' | 'flags';

export type CitiesSubMode = 'mixed' | 'qcm' | 'pin';

export type FlagsSubMode = 'mixed' | 'flag_to_country' | 'country_to_flag';

export type AppTab = 'play' | 'passport' | 'profiles';

export interface CityInfo {
  name: string;
  lat: number;
  lon: number;
  difficulty: Difficulty;
}

export interface CapitalInfo {
  name: string;
  lat: number;
  lon: number;
}

export interface Country {
  iso2: string;
  numericId: string;
  name: string;
  continent: ContinentId;
  difficulty: Difficulty;
  capital: CapitalInfo;
  cities: CityInfo[];
  /** [lon, lat] on the mainland used for focusing camera & small touch markers */
  focusCoord: [number, number];
  /** Render enlarged touch target dot on map for easier mobile tapping */
  smallTarget?: boolean;
  /** Short, fun, accurate French anecdote for 13–16 year olds */
  fact: string;
}

export interface ContinentMeta {
  id: RegionFilter;
  name: string;
  shortName: string;
  color: string;
  colorDark: string;
  colorSoft: string;
  /** Geographic bounding box [minLon, minLat, maxLon, maxLat] */
  bbox: [number, number, number, number];
  tagline: string;
}

export interface CountryStat {
  correct: number;
  wrong: number;
  lastSeen: number;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatarId: string;
  accentColor: string;
  xp: number;
  bestStreak: number;
  gamesPlayed: number;
  perfectRounds: number;
  flagsCorrectTotal: number;
  pinsCloseTotal: number;
  countryStats: Record<string, CountryStat>;
  unlockedBadges: string[];
  continentsPlayed: ContinentId[];
  createdAt: number;
}

export interface AppState {
  version: number;
  soundEnabled: boolean;
  activeProfileId: string | null;
  profiles: PlayerProfile[];
}

export interface QuizQuestion {
  id: string;
  mode: GameMode;
  country: Country;
  /** For cities QCM & pin */
  targetCity?: { name: string; lat: number; lon: number; isCapital: boolean };
  subKind?:
    | 'find_country'
    | 'country_to_capital'
    | 'city_to_country'
    | 'pin_city'
    | 'flag_to_country'
    | 'country_to_flag';
  options?: Country[];
  capitalOptions?: string[];
  correctCapital?: string;
}

export interface QuestionResult {
  question: QuizQuestion;
  correct: boolean;
  xpEarned: number;
  detail?: string;
  distanceKm?: number;
  userAnswerLabel?: string;
  hintUsed?: boolean;
  scoreEarned?: number;
}

export interface RoundSummaryData {
  mode: GameMode;
  region: RegionFilter;
  difficulty: Difficulty;
  results: QuestionResult[];
  totalXp: number;
  maxStreak: number;
  newlyUnlockedBadges: string[];
  previousXp: number;
  newXp: number;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  colorSoft: string;
  check: (profile: PlayerProfile, context: BadgeCheckContext) => boolean;
}

export interface BadgeCheckContext {
  roundCorrectCount: number;
  roundTotal: number;
  roundMaxStreak: number;
  roundMode: GameMode;
  roundPinsClose: number;
  roundHintsUsed: number;
  continentMastery: Record<ContinentId, number>;
}
