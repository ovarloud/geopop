import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import worldAtlas from 'world-atlas/countries-50m.json';
import { Crosshair, Minus, Plus, RotateCcw } from 'lucide-react';
import { CONTINENT_MAP } from '../data/continents';
import { COUNTRIES, COUNTRY_BY_NUMERIC_ID } from '../data/countries';
import type { Country, RegionFilter } from '../types';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  clampCamera,
  computeRegionCamera,
  pathForFeature,
  projectLonLat,
  unprojectPoint,
  type CameraTransform,
} from '../utils/geo';

interface PreparedFeature {
  key: string;
  numericId: string;
  path: string;
  country: Country | null;
}

// Precompute static Natural Earth SVG paths once at module load for silky 60 FPS pan/zoom
const PREPARED_FEATURES: PreparedFeature[] = (() => {
  const topo = worldAtlas as unknown as Topology<{ countries: GeometryCollection }>;
  const fc = feature(topo, topo.objects.countries) as FeatureCollection<Geometry>;
  const out: PreparedFeature[] = [];

  fc.features.forEach((f, idx) => {
    const numId = typeof f.id === 'string' || typeof f.id === 'number' ? String(f.id).padStart(3, '0') : '';
    if (numId === '010') return; // Hide Antarctica for cleaner arcade framing
    const d = pathForFeature(f);
    if (!d) return;
    // Note: Ashmore and Cartier Is. shares numericId '036' with Australia; only link main polygon to country stats
    const propName = (f.properties as { name?: string } | null)?.name;
    const isSubIslandDup = numId === '036' && propName && propName !== 'Australia';
    const country = !isSubIslandDup && numId ? COUNTRY_BY_NUMERIC_ID[numId] ?? null : null;
    out.push({
      key: `${numId || 'unk'}_${idx}`,
      numericId: numId,
      path: d,
      country,
    });
  });

  return out;
})();

interface WorldMapProps {
  /** 'picker' highlights continents for navigation; 'country_quiz' allows country taps; 'pin_quiz' places city pins; 'reveal' is read-only highlight */
  interactionMode: 'picker' | 'country_quiz' | 'pin_quiz' | 'reveal';
  region: RegionFilter;
  onSelectRegion?: (region: RegionFilter) => void;
  onSelectCountry?: (country: Country) => void;
  onPlacePin?: (lat: number, lon: number) => void;
  correctIso?: string | null;
  wrongIso?: string | null;
  hintZone?: { cx: number; cy: number; radius: number } | null;
  focusTarget?: { lon: number; lat: number; zoom?: number; exactZoom?: boolean; seq: number } | null;
  playerPin?: { lat: number; lon: number } | null;
  targetPin?: { lat: number; lon: number; label?: string } | null;
  showDistanceLine?: boolean;
  heightClass?: string;
  compactControls?: boolean;
  disabled?: boolean;
}

interface MapPathsLayerProps {
  interactionMode: WorldMapProps['interactionMode'];
  region: RegionFilter;
  correctIso?: string | null;
  wrongIso?: string | null;
  hoveredIso: string | null;
  hoveredContinent: RegionFilter | null;
  onPathEnter: (iso: string | null, cont: RegionFilter | null) => void;
}

const MapPathsLayer = React.memo(function MapPathsLayer({
  interactionMode,
  region,
  correctIso,
  wrongIso,
  hoveredIso,
  hoveredContinent,
  onPathEnter,
}: MapPathsLayerProps) {
  return (
    <g>
      {PREPARED_FEATURES.map((feat) => {
        const c = feat.country;
        const isCorrect = c && correctIso === c.iso2;
        const isWrong = c && wrongIso === c.iso2;
        const inActiveRegion = !c ? false : region === 'world' || c.continent === region;

        let fill = '#E5EEF8';
        let stroke = '#FFFFFF';
        let strokeWidth = 0.55;
        let opacity = 1;

        if (interactionMode === 'picker') {
          if (c) {
            const cMeta = CONTINENT_MAP[c.continent];
            const isSelectedCont = region === 'world' || region === c.continent;
            const isHovered = hoveredContinent === c.continent;
            fill = isSelectedCont ? cMeta.color : '#DCE6F2';
            if (isHovered && isSelectedCont) fill = cMeta.colorDark;
            opacity = isSelectedCont ? (region === c.continent ? 1 : 0.92) : 0.65;
            stroke = 'rgba(255,255,255,0.68)';
            strokeWidth = 0.4;
          } else {
            fill = '#DDE7F3';
            opacity = 0.7;
          }
        } else {
          // Gameplay modes (country_quiz, pin_quiz, reveal)
          if (isCorrect) {
            fill = '#22C55E';
            stroke = '#FFFFFF';
            strokeWidth = 0.95;
          } else if (isWrong) {
            fill = '#EF4444';
            stroke = '#FFFFFF';
            strokeWidth = 0.95;
          } else if (c && inActiveRegion) {
            const cMeta = CONTINENT_MAP[c.continent];
            if (interactionMode === 'reveal') {
              fill = '#D7E5F5';
              stroke = '#FFFFFF';
            } else if (region === 'world') {
              fill = hoveredIso === c.iso2 ? cMeta.colorDark : cMeta.colorSoft;
              stroke = '#FFFFFF';
            } else {
              fill = hoveredIso === c.iso2 ? cMeta.color : '#F8FAFD';
              stroke = hoveredIso === c.iso2 ? '#FFFFFF' : '#B7C8E0';
            }
          } else {
            fill = '#DDE7F2';
            stroke = '#EDF3FA';
            opacity = 0.75;
          }
        }

        return (
          <path
            key={feat.key}
            d={feat.path}
            data-iso={c?.iso2 ?? undefined}
            data-cont={c?.continent ?? undefined}
            fill={fill}
            fillOpacity={opacity}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{
              cursor:
                interactionMode === 'picker' && c
                  ? 'pointer'
                  : interactionMode === 'country_quiz' && c && inActiveRegion
                    ? 'pointer'
                    : interactionMode === 'pin_quiz'
                      ? 'crosshair'
                      : 'grab',
              transition: 'fill 160ms ease, fill-opacity 160ms ease',
            }}
            onPointerEnter={() => {
              if (c) onPathEnter(c.iso2, c.continent);
            }}
            onPointerLeave={() => onPathEnter(null, null)}
          />
        );
      })}
    </g>
  );
});

export function WorldMap({
  interactionMode,
  region,
  onSelectRegion,
  onSelectCountry,
  onPlacePin,
  correctIso,
  wrongIso,
  hintZone,
  focusTarget,
  playerPin,
  targetPin,
  showDistanceLine = false,
  heightClass = 'h-[320px] sm:h-[380px]',
  compactControls = false,
  disabled = false,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [containerSize, setContainerSize] = useState({ w: 390, h: 320 });
  const [camera, setCamera] = useState<CameraTransform>({ scale: 1, tx: 0, ty: 0 });
  const [isAnimating, setIsAnimating] = useState(true);
  const [hoveredIso, setHoveredIso] = useState<string | null>(null);
  const [hoveredContinent, setHoveredContinent] = useState<RegionFilter | null>(null);

  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  // Multi-touch / drag tracking
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    moved: boolean;
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
    pinchStartDist: number;
    pinchStartScale: number;
    pinchMidSvgX: number;
    pinchMidSvgY: number;
  } | null>(null);

  // Measure container for accurate portrait/desktop region framing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setContainerSize({ w: el.clientWidth || 390, h: el.clientHeight || 320 });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-frame camera cleanly when region changes
  useEffect(() => {
    setIsAnimating(true);
    const next = computeRegionCamera(region, containerSize.w, containerSize.h);
    setCamera(next);
  }, [region, containerSize.w, containerSize.h]);

  // Focus camera on a specific coordinate (e.g. after wrong answer or gentle pan to hint zone)
  useEffect(() => {
    if (!focusTarget) return;
    const pt = projectLonLat(focusTarget.lon, focusTarget.lat);
    if (!pt) return;
    setIsAnimating(true);
    const targetScale = focusTarget.exactZoom
      ? focusTarget.zoom ?? cameraRef.current.scale
      : Math.max(cameraRef.current.scale, focusTarget.zoom ?? 3.6);
    setCamera(
      clampCamera({
        scale: targetScale,
        tx: MAP_WIDTH / 2 - pt[0] * targetScale,
        ty: MAP_HEIGHT / 2 - pt[1] * targetScale,
      })
    );
  }, [focusTarget]);

  const clientToSvg = useCallback((clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current;
    if (!svg) return [MAP_WIDTH / 2, MAP_HEIGHT / 2];
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return [MAP_WIDTH / 2, MAP_HEIGHT / 2];
    // PreserveAspectRatio xMidYMid meet mapping
    const scaleX = rect.width / MAP_WIDTH;
    const scaleY = rect.height / MAP_HEIGHT;
    const s = Math.min(scaleX, scaleY);
    const offsetX = (rect.width - MAP_WIDTH * s) / 2;
    const offsetY = (rect.height - MAP_HEIGHT * s) / 2;
    return [(clientX - rect.left - offsetX) / s, (clientY - rect.top - offsetY) / s];
  }, []);

  const zoomAt = useCallback(
    (factor: number, svgX = MAP_WIDTH / 2, svgY = MAP_HEIGHT / 2) => {
      setIsAnimating(true);
      setCamera((prev) => {
        const nextScale = Math.min(9, Math.max(1, prev.scale * factor));
        const ratio = nextScale / prev.scale;
        const tx = svgX - (svgX - prev.tx) * ratio;
        const ty = svgY - (svgY - prev.ty) * ratio;
        return clampCamera({ scale: nextScale, tx, ty });
      });
    },
    []
  );

  const handleResetView = useCallback(() => {
    setIsAnimating(true);
    setCamera(computeRegionCamera(region, containerSize.w, containerSize.h));
  }, [region, containerSize.w, containerSize.h]);

  const handleTap = useCallback(
    (clientX: number, clientY: number, targetEl: EventTarget | null) => {
      if (disabled) return;

      // Pin-on-map mode: convert click directly to lon/lat
      if (interactionMode === 'pin_quiz' && onPlacePin) {
        const [sx, sy] = clientToSvg(clientX, clientY);
        const cur = cameraRef.current;
        const mapX = (sx - cur.tx) / cur.scale;
        const mapY = (sy - cur.ty) / cur.scale;
        const lonLat = unprojectPoint(mapX, mapY);
        if (lonLat) onPlacePin(lonLat[1], lonLat[0]);
        return;
      }

      const el = targetEl instanceof Element ? targetEl.closest('[data-iso],[data-cont]') : null;
      if (!el) return;

      if (interactionMode === 'picker' && onSelectRegion) {
        const cont = el.getAttribute('data-cont') as RegionFilter | null;
        if (cont) onSelectRegion(cont);
        return;
      }

      if (interactionMode === 'country_quiz' && onSelectCountry) {
        const iso = el.getAttribute('data-iso');
        if (!iso) return;
        const country = COUNTRIES.find((c) => c.iso2 === iso);
        if (!country) return;
        if (region !== 'world' && country.continent !== region) return;
        onSelectCountry(country);
      }
    },
    [clientToSvg, disabled, interactionMode, onPlacePin, onSelectCountry, onSelectRegion, region]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsAnimating(false);

    if (pointersRef.current.size === 1) {
      gestureRef.current = {
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        startTx: cameraRef.current.tx,
        startTy: cameraRef.current.ty,
        pinchStartDist: 0,
        pinchStartScale: cameraRef.current.scale,
        pinchMidSvgX: MAP_WIDTH / 2,
        pinchMidSvgY: MAP_HEIGHT / 2,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const [midX, midY] = clientToSvg((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
      gestureRef.current = {
        moved: true,
        startX: 0,
        startY: 0,
        startTx: cameraRef.current.tx,
        startTy: cameraRef.current.ty,
        pinchStartDist: Math.max(10, dist),
        pinchStartScale: cameraRef.current.scale,
        pinchMidSvgX: midX,
        pinchMidSvgY: midY,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointersRef.current.has(e.pointerId) || !gestureRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;
    const renderScale = Math.min(svgRect.width / MAP_WIDTH, svgRect.height / MAP_HEIGHT) || 1;

    if (pointersRef.current.size === 1) {
      const dx = e.clientX - gestureRef.current.startX;
      const dy = e.clientY - gestureRef.current.startY;
      if (Math.hypot(dx, dy) > 8) {
        gestureRef.current.moved = true;
      }
      if (gestureRef.current.moved) {
        setCamera(
          clampCamera({
            scale: cameraRef.current.scale,
            tx: gestureRef.current.startTx + dx / renderScale,
            ty: gestureRef.current.startTy + dy / renderScale,
          })
        );
      }
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleFactor = dist / gestureRef.current.pinchStartDist;
      const nextScale = Math.min(9, Math.max(1, gestureRef.current.pinchStartScale * scaleFactor));
      const [midX, midY] = clientToSvg((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);

      setCamera((prev) => {
        const ratio = nextScale / prev.scale;
        const tx = midX - (midX - prev.tx) * ratio;
        const ty = midY - (midY - prev.ty) * ratio;
        return clampCamera({ scale: nextScale, tx, ty });
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gestureRef.current;
    const wasSingle = pointersRef.current.size === 1;
    pointersRef.current.delete(e.pointerId);

    if (wasSingle && g && !g.moved) {
      // Hit-test exact element beneath finger/cursor because pointer capture redirects e.target to <svg>
      const hitEl = document.elementFromPoint(e.clientX, e.clientY);
      handleTap(e.clientX, e.clientY, hitEl);
    }

    if (pointersRef.current.size === 0) {
      gestureRef.current = null;
    } else if (pointersRef.current.size === 1) {
      const remaining = Array.from(pointersRef.current.values())[0];
      gestureRef.current = {
        moved: true,
        startX: remaining.x,
        startY: remaining.y,
        startTx: cameraRef.current.tx,
        startTy: cameraRef.current.ty,
        pinchStartDist: 0,
        pinchStartScale: cameraRef.current.scale,
        pinchMidSvgX: MAP_WIDTH / 2,
        pinchMidSvgY: MAP_HEIGHT / 2,
      };
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const [sx, sy] = clientToSvg(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.24 : 0.8;
    setIsAnimating(false);
    setCamera((prev) => {
      const nextScale = Math.min(9, Math.max(1, prev.scale * factor));
      const ratio = nextScale / prev.scale;
      const tx = sx - (sx - prev.tx) * ratio;
      const ty = sy - (sy - prev.ty) * ratio;
      return clampCamera({ scale: nextScale, tx, ty });
    });
  };

  // Small countries touch dots (scaled inversely with zoom so tap size stays comfortable)
  const smallCountries = useMemo(() => {
    if (interactionMode !== 'country_quiz') return [];
    return COUNTRIES.filter((c) => {
      if (!c.smallTarget) return false;
      return region === 'world' || c.continent === region;
    });
  }, [interactionMode, region]);

  const invScale = 1 / Math.max(1, camera.scale);
  const playerPt = playerPin ? projectLonLat(playerPin.lon, playerPin.lat) : null;
  const targetPt = targetPin ? projectLonLat(targetPin.lon, targetPin.lat) : null;

  const isInteractiveMap = interactionMode === 'country_quiz' || interactionMode === 'pin_quiz';

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isInteractiveMap || disabled) return;
    if (interactionMode === 'picker') {
      const hitEl = document.elementFromPoint(e.clientX, e.clientY);
      handleTap(e.clientX, e.clientY, hitEl);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-[1.4rem] border-2 border-white/90 shadow-[0_8px_24px_rgba(37,99,235,0.12)] ocean-surface ${heightClass}`}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full block ${isInteractiveMap ? 'touch-none' : 'touch-pan-y'}`}
        onPointerDown={isInteractiveMap ? handlePointerDown : undefined}
        onPointerMove={isInteractiveMap ? handlePointerMove : undefined}
        onPointerUp={isInteractiveMap ? handlePointerUp : undefined}
        onPointerCancel={isInteractiveMap ? handlePointerUp : undefined}
        onWheel={isInteractiveMap ? handleWheel : undefined}
        onClick={handleSvgClick}
        role="img"
        aria-label="Mappemonde interactive"
      >
        <defs>
          <radialGradient id="hintZoneGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.10" />
            <stop offset="68%" stopColor="#F59E0B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FF6B4A" stopOpacity="0.28" />
          </radialGradient>
        </defs>

        {/* Subtle latitude/equator shimmer */}
        <g
          style={{
            transform: `translate(${camera.tx}px, ${camera.ty}px) scale(${camera.scale})`,
            transformOrigin: '0 0',
            transition: isAnimating ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
          }}
        >
          <line
            x1={0}
            y1={projectLonLat(0, 0)?.[1] ?? MAP_HEIGHT / 2}
            x2={MAP_WIDTH}
            y2={projectLonLat(0, 0)?.[1] ?? MAP_HEIGHT / 2}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth={0.8}
            strokeDasharray="6 6"
            vectorEffect="non-scaling-stroke"
          />

          <MapPathsLayer
            interactionMode={interactionMode}
            region={region}
            correctIso={correctIso}
            wrongIso={wrongIso}
            hoveredIso={hoveredIso}
            hoveredContinent={hoveredContinent}
            onPathEnter={(iso, cont) => {
              setHoveredIso(iso);
              setHoveredContinent(cont);
            }}
          />

          {/* Enlarged touch targets for small countries */}
          {smallCountries.map((c) => {
            const pt = projectLonLat(c.focusCoord[0], c.focusCoord[1]);
            if (!pt) return null;
            const isCorrect = correctIso === c.iso2;
            const isWrong = wrongIso === c.iso2;
            const dotColor = isCorrect
              ? '#16A34A'
              : isWrong
                ? '#DC2626'
                : CONTINENT_MAP[c.continent].color;
            return (
              <g
                key={`dot_${c.iso2}`}
                data-iso={c.iso2}
                data-cont={c.continent}
                transform={`translate(${pt[0]}, ${pt[1]})`}
                style={{ cursor: 'pointer' }}
              >
                {/* Invisible generous hit area */}
                <circle r={Math.min(18, 12 * invScale)} fill="transparent" />
                {/* Visible crisp dot */}
                <circle
                  r={Math.min(5.2, 4.2 * invScale)}
                  fill={dotColor}
                  fillOpacity={isCorrect || isWrong ? 1 : 0.72}
                  stroke="#FFFFFF"
                  strokeWidth={Math.min(1.8, 1.5 * invScale)}
                />
              </g>
            );
          })}

          {/* Broad offset Zone search circle (never highlights target country or exact center) */}
          {hintZone && (
            <g
              transform={`translate(${hintZone.cx}, ${hintZone.cy})`}
              pointerEvents="none"
              data-testid="hint-zone-circle"
            >
              {/* Soft translucent search area */}
              <circle r={hintZone.radius} fill="url(#hintZoneGrad)" />
              {/* Subtle inner concentric ring */}
              <circle
                r={hintZone.radius * 0.88}
                fill="none"
                stroke="#F59E0B"
                strokeOpacity={0.35}
                strokeWidth={1.2 * invScale}
                strokeDasharray={`${4 * invScale} ${4 * invScale}`}
              />
              {/* Animated outer dashed rim */}
              <circle
                r={hintZone.radius}
                fill="none"
                stroke="#F97316"
                strokeWidth={2.6 * invScale}
                strokeDasharray={`${8 * invScale} ${5 * invScale}`}
                strokeLinecap="round"
                className="hint-zone-spin"
              />
              {/* 4 subtle compass ticks on the outer rim (no center dot) */}
              {[0, 90, 180, 270].map((deg) => (
                <line
                  key={`tick_${deg}`}
                  x1={0}
                  y1={-hintZone.radius - 4 * invScale}
                  x2={0}
                  y2={-hintZone.radius + 4 * invScale}
                  stroke="#EA580C"
                  strokeWidth={2.2 * invScale}
                  strokeLinecap="round"
                  transform={`rotate(${deg})`}
                />
              ))}
              {/* Clean floating pill label above the circle (scaled for mobile legibility) */}
              {(() => {
                const labelScale = invScale * (containerSize.w < 520 ? 1.65 : 1.0);
                const placeBelow = hintZone.cy - hintZone.radius - 32 * labelScale < 8;
                const yOffset = placeBelow
                  ? hintZone.radius + 22 * labelScale
                  : -hintZone.radius - 11 * labelScale;
                return (
                  <g transform={`translate(0, ${yOffset})`}>
                    <rect
                      x={-54 * labelScale}
                      y={-18 * labelScale}
                      width={108 * labelScale}
                      height={25 * labelScale}
                      rx={12.5 * labelScale}
                      fill="#9A3412"
                      fillOpacity={0.94}
                      stroke="#FFFFFF"
                      strokeWidth={1.8 * labelScale}
                    />
                    <text
                      textAnchor="middle"
                      y={-1 * labelScale}
                      fill="#FFFFFF"
                      fontSize={13.5 * labelScale}
                      fontWeight={700}
                    >
                      Zone large
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Distance line between player pin and actual city */}
          {showDistanceLine && playerPt && targetPt && (
            <line
              x1={playerPt[0]}
              y1={playerPt[1]}
              x2={targetPt[0]}
              y2={targetPt[1]}
              stroke="#18233A"
              strokeWidth={2.4 * invScale}
              strokeDasharray={`${6 * invScale} ${4 * invScale}`}
              strokeLinecap="round"
              pointerEvents="none"
            />
          )}

          {/* Player pin marker */}
          {playerPt && (
            <g transform={`translate(${playerPt[0]}, ${playerPt[1]})`} pointerEvents="none">
              <circle r={11 * invScale} fill="#3B82F6" fillOpacity={0.25} />
              <circle
                r={6.2 * invScale}
                fill="#3B82F6"
                stroke="#FFFFFF"
                strokeWidth={2.2 * invScale}
              />
            </g>
          )}

          {/* Target city marker */}
          {targetPt && (
            <g transform={`translate(${targetPt[0]}, ${targetPt[1]})`} pointerEvents="none">
              <circle
                r={18 * invScale}
                fill="#22C55E"
                fillOpacity={0.3}
                className="pulse-ring"
              />
              <circle
                r={7 * invScale}
                fill="#16A34A"
                stroke="#FFFFFF"
                strokeWidth={2.4 * invScale}
              />
              {targetPin?.label && (
                <g transform={`translate(0, ${-14 * invScale})`}>
                  <rect
                    x={-Math.max(36, targetPin.label.length * 4.2) * invScale}
                    y={-15 * invScale}
                    width={Math.max(72, targetPin.label.length * 8.4) * invScale}
                    height={19 * invScale}
                    rx={6 * invScale}
                    fill="#18233A"
                  />
                  <text
                    textAnchor="middle"
                    y={-2 * invScale}
                    fill="#FFFFFF"
                    fontSize={10.5 * invScale}
                    fontWeight={700}
                  >
                    {targetPin.label}
                  </text>
                </g>
              )}
            </g>
          )}
        </g>
      </svg>

      {/* Floating Zoom / Recenter controls */}
      {interactionMode !== 'reveal' && (
        <div
          className={`absolute ${compactControls ? 'bottom-2.5 right-2.5' : 'bottom-3 right-3'} flex flex-col gap-1.5 z-10`}
        >
          <button
            type="button"
            onClick={() => zoomAt(1.45)}
            aria-label="Zoomer"
            className="w-10 h-10 rounded-xl bg-white/95 text-slate-800 border-2 border-slate-200/80 shadow-md flex items-center justify-center active:scale-95 transition"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => zoomAt(0.68)}
            aria-label="Dézoomer"
            className="w-10 h-10 rounded-xl bg-white/95 text-slate-800 border-2 border-slate-200/80 shadow-md flex items-center justify-center active:scale-95 transition"
          >
            <Minus className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="Recentrer la carte"
            className="w-10 h-10 rounded-xl bg-white/95 text-slate-800 border-2 border-slate-200/80 shadow-md flex items-center justify-center active:scale-95 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subtle continent hover pill in picker mode */}
      {interactionMode === 'picker' && (
        <div className="absolute top-2.5 left-2.5 pointer-events-none">
          <div className="px-3 py-1 rounded-full bg-white/92 text-xs font-bold text-slate-700 shadow-sm border border-white flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor:
                  CONTINENT_MAP[hoveredContinent ?? region]?.color ?? '#FF6B4A',
              }}
            />
            {hoveredContinent
              ? CONTINENT_MAP[hoveredContinent].name
              : region === 'world'
                ? 'Touche un continent pour zoomer'
                : CONTINENT_MAP[region].name}
          </div>
        </div>
      )}

      {/* Pin-on-map helper badge */}
      {interactionMode === 'pin_quiz' && !playerPin && !targetPin && (
        <div className="absolute top-2.5 left-2.5 pointer-events-none">
          <div className="px-2.5 py-1 rounded-full bg-white/92 text-[11px] font-bold text-slate-700 shadow-sm flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-blue-500" />
            Touche pour placer ton épingle
          </div>
        </div>
      )}
    </div>
  );
}
