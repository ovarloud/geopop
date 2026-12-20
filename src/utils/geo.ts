import { geoNaturalEarth1, geoPath } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import type { RegionFilter } from '../types';
import { CONTINENT_MAP } from '../data/continents';

/** Shared base SVG coordinate space for the world map */
export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 520;

/**
 * Natural Earth projection rotated by -11° longitude so the antimeridian sits
 * cleanly in the open Pacific Ocean (keeps Eurasia, Australia, NZ, and Americas intact).
 */
export const mapProjection = geoNaturalEarth1()
  .rotate([-11, 0])
  .scale(186)
  .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 12]);

export const mapPathGenerator = geoPath(mapProjection);

export function projectLonLat(lon: number, lat: number): [number, number] | null {
  return mapProjection([lon, lat]);
}

export function unprojectPoint(x: number, y: number): [number, number] | null {
  if (!mapProjection.invert) return null;
  const res = mapProjection.invert([x, y]);
  if (!res || Number.isNaN(res[0]) || Number.isNaN(res[1])) return null;
  return res;
}

export function pathForFeature(obj: GeoPermissibleObjects): string {
  return mapPathGenerator(obj) || '';
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return 'À moins d’1 km';
  return `${km.toLocaleString('fr-FR')} km`;
}

export function evaluatePinDistance(
  distanceKm: number,
  region: RegionFilter
): { correct: boolean; tier: 'bullseye' | 'great' | 'close' | 'miss'; label: string; xp: number } {
  // Thresholds adapted to regional vs world scale
  const isWorld = region === 'world';
  const isSmallCont = region === 'europe' || region === 'south_america';

  const bullseye = isWorld ? 220 : isSmallCont ? 120 : 180;
  const great = isWorld ? 650 : isSmallCont ? 340 : 480;
  const close = isWorld ? 1250 : isSmallCont ? 650 : 900;

  if (distanceKm <= bullseye) {
    return { correct: true, tier: 'bullseye', label: 'Dans le mille !', xp: 40 };
  }
  if (distanceKm <= great) {
    return { correct: true, tier: 'great', label: 'Super précis !', xp: 28 };
  }
  if (distanceKm <= close) {
    return { correct: true, tier: 'close', label: 'Bien joué, tout près !', xp: 18 };
  }
  return { correct: false, tier: 'miss', label: 'Un peu loin cette fois', xp: 0 };
}

export interface CameraTransform {
  scale: number;
  tx: number;
  ty: number;
}

/**
 * Computes a clean centered CameraTransform fitting a region's bbox
 * inside a container of given aspect ratio (handles portrait mobile & desktop nicely).
 */
export function computeRegionCamera(
  region: RegionFilter,
  viewWidth: number,
  viewHeight: number
): CameraTransform {
  if (region === 'world') {
    return { scale: 1, tx: 0, ty: 0 };
  }

  const [minLon, minLat, maxLon, maxLat] = CONTINENT_MAP[region].bbox;
  const samples: Array<[number, number]> = [
    [minLon, minLat],
    [minLon, maxLat],
    [maxLon, minLat],
    [maxLon, maxLat],
    [(minLon + maxLon) / 2, minLat],
    [(minLon + maxLon) / 2, maxLat],
    [minLon, (minLat + maxLat) / 2],
    [maxLon, (minLat + maxLat) / 2],
  ];

  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;

  for (const [lon, lat] of samples) {
    const pt = projectLonLat(lon, lat);
    if (!pt) continue;
    if (pt[0] < x0) x0 = pt[0];
    if (pt[0] > x1) x1 = pt[0];
    if (pt[1] < y0) y0 = pt[1];
    if (pt[1] > y1) y1 = pt[1];
  }

  if (!Number.isFinite(x0) || !Number.isFinite(y0)) {
    return { scale: 1, tx: 0, ty: 0 };
  }

  const bw = Math.max(40, x1 - x0);
  const bh = Math.max(40, y1 - y0);

  // Account for SVG meet scaling inside the actual container
  const mapAspect = MAP_WIDTH / MAP_HEIGHT;
  const viewAspect = viewWidth > 0 && viewHeight > 0 ? viewWidth / viewHeight : mapAspect;

  let effScaleX = 0.88;
  let effScaleY = 0.88;
  if (viewAspect < mapAspect) {
    // Portrait container: vertical space is tighter relative to SVG viewBox height
    effScaleY = 0.9;
    effScaleX = 0.92;
  }

  const scale = Math.min(7, Math.max(1, Math.min((MAP_WIDTH * effScaleX) / bw, (MAP_HEIGHT * effScaleY) / bh)));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;

  const tx = MAP_WIDTH / 2 - cx * scale;
  const ty = MAP_HEIGHT / 2 - cy * scale;
  return clampCamera({ scale, tx, ty });
}

export function clampCamera(cam: CameraTransform): CameraTransform {
  const scale = Math.min(9, Math.max(1, cam.scale));
  const maxOffsetX = (MAP_WIDTH * (scale - 1)) / 2 + MAP_WIDTH * 0.25 * scale;
  const maxOffsetY = (MAP_HEIGHT * (scale - 1)) / 2 + MAP_HEIGHT * 0.25 * scale;

  // Keep map center within comfortable pan bounds
  const centerX = (MAP_WIDTH / 2) * (1 - scale);
  const centerY = (MAP_HEIGHT / 2) * (1 - scale);

  const tx = Math.max(centerX - maxOffsetX * 0.55, Math.min(centerX + maxOffsetX * 0.55, cam.tx));
  const ty = Math.max(centerY - maxOffsetY * 0.55, Math.min(centerY + maxOffsetY * 0.55, cam.ty));

  return { scale, tx, ty };
}
