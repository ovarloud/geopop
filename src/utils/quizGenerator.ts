import { COUNTRIES } from '../data/countries';
import type {
  CitiesSubMode,
  Country,
  Difficulty,
  FlagsSubMode,
  GameMode,
  PlayerProfile,
  QuizQuestion,
  RegionFilter,
} from '../types';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getCountryPool(region: RegionFilter, difficulty: Difficulty): Country[] {
  const inRegion =
    region === 'world' ? COUNTRIES : COUNTRIES.filter((c) => c.continent === region);

  if (difficulty === 'college') {
    const col = inRegion.filter((c) => c.difficulty === 'college');
    return col.length >= 4 ? col : inRegion;
  }
  if (difficulty === 'lycee') {
    const lyc = inRegion.filter((c) => c.difficulty === 'college' || c.difficulty === 'lycee');
    return lyc.length >= 4 ? lyc : inRegion;
  }
  return inRegion;
}

/**
 * Weighted sampling that favors unseen or recently missed countries,
 * and leans toward harder countries in higher difficulty levels.
 */
function pickWeightedCountries(
  pool: Country[],
  count: number,
  difficulty: Difficulty,
  profile: PlayerProfile | null
): Country[] {
  if (pool.length <= count) return shuffle(pool);

  const scored = pool.map((c) => {
    const stat = profile?.countryStats[c.iso2];
    let weight = 1.0;

    if (!stat) {
      weight += 1.4; // Encourage discovery
    } else if (stat.wrong > stat.correct) {
      weight += 2.6; // Smart repetition for missed countries
    } else if (stat.correct >= 3 && stat.wrong === 0) {
      weight *= 0.45; // Already well known
    }

    if (difficulty === 'lycee' && c.difficulty === 'lycee') weight += 0.9;
    if (difficulty === 'expert') {
      if (c.difficulty === 'expert') weight += 1.5;
      else if (c.difficulty === 'lycee') weight += 0.7;
    }

    // Add randomness so each session feels fresh
    const jitter = Math.random() * 1.8 + 0.3;
    return { country: c, score: weight * jitter };
  });

  scored.sort((a, b) => b.score - a.score);
  return shuffle(scored.slice(0, count).map((s) => s.country));
}

function buildCountryOptions(target: Country, count = 4): Country[] {
  const sameContinent = COUNTRIES.filter(
    (c) => c.continent === target.continent && c.iso2 !== target.iso2
  );
  const fallbackWorld = COUNTRIES.filter(
    (c) => c.continent !== target.continent && c.iso2 !== target.iso2
  );

  // Prefer similar difficulty distractors first
  const preferredSame = shuffle(sameContinent.filter((c) => c.difficulty === target.difficulty));
  const otherSame = shuffle(sameContinent.filter((c) => c.difficulty !== target.difficulty));
  const distractors: Country[] = [];

  for (const cand of [...preferredSame, ...otherSame, ...shuffle(fallbackWorld)]) {
    if (distractors.length >= count - 1) break;
    if (!distractors.some((d) => d.iso2 === cand.iso2)) {
      distractors.push(cand);
    }
  }

  return shuffle([target, ...distractors]);
}

function buildCapitalOptions(target: Country, count = 4): string[] {
  const targetCap = target.capital.name;
  const sameContinent = COUNTRIES.filter(
    (c) => c.continent === target.continent && c.iso2 !== target.iso2
  ).map((c) => c.capital.name);
  const worldCaps = COUNTRIES.filter(
    (c) => c.continent !== target.continent && c.iso2 !== target.iso2
  ).map((c) => c.capital.name);

  const chosen = new Set<string>([targetCap]);
  for (const cap of [...shuffle(sameContinent), ...shuffle(worldCaps)]) {
    if (chosen.size >= count) break;
    if (cap !== targetCap) chosen.add(cap);
  }
  return shuffle(Array.from(chosen));
}

export interface GenerateRoundParams {
  mode: GameMode;
  region: RegionFilter;
  difficulty: Difficulty;
  profile: PlayerProfile | null;
  count?: number;
  citiesSubMode?: CitiesSubMode;
  flagsSubMode?: FlagsSubMode;
  customCountries?: Country[];
}

export function generateRound(params: GenerateRoundParams): QuizQuestion[] {
  const {
    mode,
    region,
    difficulty,
    profile,
    count = 10,
    citiesSubMode = 'mixed',
    flagsSubMode = 'mixed',
    customCountries,
  } = params;

  const basePool =
    customCountries && customCountries.length > 0
      ? shuffle(customCountries).slice(0, count)
      : pickWeightedCountries(getCountryPool(region, difficulty), count, difficulty, profile);

  return basePool.map((country, idx) => {
    const id = `q_${Date.now()}_${idx}_${country.iso2}`;

    if (mode === 'map') {
      return {
        id,
        mode,
        country,
        subKind: 'find_country',
      };
    }

    if (mode === 'flags') {
      const subKind =
        flagsSubMode === 'mixed'
          ? idx % 3 === 2
            ? 'country_to_flag'
            : 'flag_to_country'
          : flagsSubMode;
      return {
        id,
        mode,
        country,
        subKind,
        options: buildCountryOptions(country, 4),
      };
    }

    // Cities & Capitals mode
    const allowedCities = country.cities.filter((ct) => {
      if (difficulty === 'college') return ct.difficulty === 'college';
      if (difficulty === 'lycee') return ct.difficulty !== 'expert';
      return true;
    });

    const useNonCapitalCity = allowedCities.length > 0 && idx % 2 === 1;
    const pickedCity = useNonCapitalCity
      ? allowedCities[Math.floor(Math.random() * allowedCities.length)]
      : null;

    const targetCity = pickedCity
      ? { name: pickedCity.name, lat: pickedCity.lat, lon: pickedCity.lon, isCapital: false }
      : {
          name: country.capital.name,
          lat: country.capital.lat,
          lon: country.capital.lon,
          isCapital: true,
        };

    let subKind: QuizQuestion['subKind'];
    if (citiesSubMode === 'pin') {
      subKind = 'pin_city';
    } else if (citiesSubMode === 'qcm') {
      subKind = pickedCity ? 'city_to_country' : 'country_to_capital';
    } else {
      // Mixed: ~40% pin on map, ~60% fast QCM
      if (idx % 5 === 2 || idx % 5 === 4) {
        subKind = 'pin_city';
      } else {
        subKind = pickedCity ? 'city_to_country' : 'country_to_capital';
      }
    }

    if (subKind === 'country_to_capital') {
      return {
        id,
        mode,
        country,
        targetCity: {
          name: country.capital.name,
          lat: country.capital.lat,
          lon: country.capital.lon,
          isCapital: true,
        },
        subKind,
        correctCapital: country.capital.name,
        capitalOptions: buildCapitalOptions(country, 4),
      };
    }

    if (subKind === 'city_to_country') {
      return {
        id,
        mode,
        country,
        targetCity,
        subKind,
        options: buildCountryOptions(country, 4),
      };
    }

    return {
      id,
      mode,
      country,
      targetCity,
      subKind: 'pin_city',
    };
  });
}
