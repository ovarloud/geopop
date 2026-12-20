import type { ContinentId, ContinentMeta, RegionFilter } from '../types';

export const CONTINENTS: ContinentMeta[] = [
  {
    id: 'europe',
    name: 'Europe',
    shortName: 'Europe',
    color: '#FF5C8A',
    colorDark: '#D63665',
    colorSoft: '#FFE4EC',
    bbox: [-25, 34, 46, 71],
    tagline: 'Châteaux, capitales historiques & fjords',
  },
  {
    id: 'africa',
    name: 'Afrique',
    shortName: 'Afrique',
    color: '#FF9F1C',
    colorDark: '#D97706',
    colorSoft: '#FFF1D6',
    bbox: [-20, -36, 53, 38],
    tagline: 'Savanes, déserts mythiques & 54 nations',
  },
  {
    id: 'asia',
    name: 'Asie',
    shortName: 'Asie',
    color: '#00C2A8',
    colorDark: '#009682',
    colorSoft: '#D8FAF4',
    bbox: [26, -10, 148, 66],
    tagline: 'Mégapoles néon, Himalaya & archipels',
  },
  {
    id: 'north_america',
    name: 'Amérique du Nord',
    shortName: 'Am. Nord',
    color: '#3B82F6',
    colorDark: '#1D4ED8',
    colorSoft: '#DBEAFE',
    bbox: [-168, 7, -52, 72],
    tagline: 'Grands espaces, Caraïbes & métropoles',
  },
  {
    id: 'south_america',
    name: 'Amérique du Sud',
    shortName: 'Am. Sud',
    color: '#22C55E',
    colorDark: '#15803D',
    colorSoft: '#DCFCE7',
    bbox: [-84, -56, -34, 14],
    tagline: 'Andes, Amazonie & rythmes latinos',
  },
  {
    id: 'oceania',
    name: 'Océanie',
    shortName: 'Océanie',
    color: '#A855F7',
    colorDark: '#7E22CE',
    colorSoft: '#F3E8FF',
    bbox: [110, -49, 179.5, -1],
    tagline: 'Récifs coralliens, îles & grands espaces',
  },
];

export const WORLD_META: ContinentMeta = {
  id: 'world',
  name: 'Monde entier',
  shortName: 'Monde',
  color: '#FF6B4A',
  colorDark: '#D9482B',
  colorSoft: '#FFE8E1',
  bbox: [-168, -56, 179, 74],
  tagline: 'Le grand défi sur les 6 continents',
};

export const ALL_REGIONS: ContinentMeta[] = [WORLD_META, ...CONTINENTS];

export const CONTINENT_MAP: Record<RegionFilter, ContinentMeta> = {
  world: WORLD_META,
  europe: CONTINENTS[0],
  africa: CONTINENTS[1],
  asia: CONTINENTS[2],
  north_america: CONTINENTS[3],
  south_america: CONTINENTS[4],
  oceania: CONTINENTS[5],
};

export const CONTINENT_IDS: ContinentId[] = [
  'europe',
  'africa',
  'asia',
  'north_america',
  'south_america',
  'oceania',
];
