import { useState } from 'react';
import { ArrowRight, CheckCircle2, Radar, XCircle } from 'lucide-react';
import type { Country, QuestionResult, QuizQuestion, RegionFilter } from '../../types';
import { MAP_HEIGHT, MAP_WIDTH, projectLonLat, unprojectPoint } from '../../utils/geo';
import { playCorrect, playTap, playWrong } from '../../utils/sound';
import { FlagCard } from '../FlagCard';
import { WorldMap } from '../WorldMap';
import { GameTopBar } from './GameTopBar';

interface MapQuizGameProps {
  questions: QuizQuestion[];
  region: RegionFilter;
  onFinish: (results: QuestionResult[], maxStreak: number) => void;
  onExit: () => void;
}

const ZONE_RADIUS_BY_REGION: Record<RegionFilter, number> = {
  europe: 30,
  south_america: 42,
  africa: 48,
  oceania: 46,
  north_america: 50,
  asia: 54,
  world: 66,
};

export function MapQuizGame({ questions, region, onFinish, onExit }: MapQuizGameProps) {
  const maxHints = Math.min(5, Math.max(1, Math.ceil(questions.length / 2)));

  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [hintsRemaining, setHintsRemaining] = useState(maxHints);
  const [hintZone, setHintZone] = useState<{ cx: number; cy: number; radius: number } | null>(null);
  const [answered, setAnswered] = useState<{
    correct: boolean;
    pickedIso: string;
    xpEarned: number;
    hintUsed: boolean;
  } | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    lon: number;
    lat: number;
    zoom?: number;
    exactZoom?: boolean;
    seq: number;
  } | null>(null);

  const current = questions[index];
  if (!current) return null;

  const target = current.country;

  const handleSelectCountry = (picked: Country) => {
    if (answered) return;
    const isCorrect = picked.iso2 === target.iso2;
    const usedHint = !!hintZone;

    // Using the Zone hint applies a strict malus: max 50 % score, flat 10 XP, and resets combo streak.
    const nextStreak = isCorrect && !usedHint ? streak + 1 : 0;
    const mult = isCorrect && !usedHint ? Math.min(3, 1 + Math.floor(streak / 3)) : 1;
    const xpEarned = isCorrect ? (usedHint ? 10 : 25 * mult) : 0;
    const scoreEarned = isCorrect ? (usedHint ? 0.5 : 1) : 0;

    if (isCorrect) {
      playCorrect(nextStreak);
    } else {
      playWrong();
      setFocusTarget({
        lon: target.focusCoord[0],
        lat: target.focusCoord[1],
        zoom: region === 'world' ? 3.5 : 4.2,
        seq: Date.now(),
      });
    }

    setStreak(nextStreak);
    setMaxStreak((prev) => Math.max(prev, nextStreak));
    setAnswered({ correct: isCorrect, pickedIso: picked.iso2, xpEarned, hintUsed: usedHint });

    setResults((prev) => [
      ...prev,
      {
        question: current,
        correct: isCorrect,
        xpEarned,
        hintUsed: usedHint,
        scoreEarned,
        userAnswerLabel: picked.name,
        detail: isCorrect
          ? usedHint
            ? 'Trouvé avec indice Zone (50 %)'
            : 'Trouvé sans indice (100 %)'
          : `Tu as touché : ${picked.name}`,
      },
    ]);
  };

  const handleZoneHint = () => {
    if (answered || hintZone || hintsRemaining <= 0) return;
    const pt = projectLonLat(target.focusCoord[0], target.focusCoord[1]);
    if (!pt) return;

    playTap();
    const radius = ZONE_RADIUS_BY_REGION[region];
    // Offset the circle randomly so the target country is inside the broad zone, never dead-center
    const angle = Math.random() * Math.PI * 2;
    const distance = radius * (0.3 + Math.random() * 0.26);
    const cx = Math.min(MAP_WIDTH - 16, Math.max(16, pt[0] + Math.cos(angle) * distance));
    const cy = Math.min(MAP_HEIGHT - 16, Math.max(16, pt[1] + Math.sin(angle) * distance));

    setHintZone({ cx, cy, radius });
    setHintsRemaining((prev) => Math.max(0, prev - 1));

    // In World mode only, gently pan toward the broad offset zone without zooming onto the country
    if (region === 'world') {
      const offsetLonLat = unprojectPoint(cx, cy);
      if (offsetLonLat) {
        setFocusTarget({
          lon: offsetLonLat[0],
          lat: offsetLonLat[1],
          zoom: 1.45,
          exactZoom: true,
          seq: Date.now(),
        });
      }
    }
  };

  const handleNext = () => {
    playTap();
    if (index + 1 >= questions.length) {
      onFinish(results, maxStreak);
      return;
    }
    setIndex(index + 1);
    setHintZone(null);
    setAnswered(null);
    setFocusTarget(null);
  };

  const hintButtonDisabled = !!answered || !!hintZone || hintsRemaining <= 0;

  return (
    <div className="flex flex-col min-h-[calc(100dvh-64px)] max-w-4xl mx-auto">
      <GameTopBar
        currentIndex={index}
        total={questions.length}
        streak={streak}
        region={region}
        onExit={onExit}
      />

      {/* Prompt banner */}
      <div className="px-3.5 pb-2.5">
        <div className="card-arcade px-3.5 py-2.5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Trouve sur la carte
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
              {target.name}
            </h2>
            {hintZone && !answered && (
              <div className="text-xs font-bold text-amber-700 mt-0.5 leading-snug">
                Zone large affichée · Malus −50 % sur cette question
              </div>
            )}
          </div>

          <button
            type="button"
            id="map-hint-btn"
            onClick={handleZoneHint}
            disabled={hintButtonDisabled}
            className="btn-arcade-soft px-3 py-1.5 min-h-[44px] flex items-center gap-1.5 text-amber-800 border-amber-300 bg-amber-50 shrink-0 disabled:opacity-50"
          >
            <Radar className="w-4 h-4 text-orange-500 shrink-0" />
            <span className="flex flex-col items-start leading-tight text-left">
              <span className="text-xs font-extrabold whitespace-nowrap">
                {hintZone
                  ? 'Zone active'
                  : hintsRemaining > 0
                    ? `Zone (${hintsRemaining}/${maxHints})`
                    : '0 zone'}
              </span>
              <span className="text-[10px] font-bold text-orange-700 whitespace-nowrap">
                {hintZone ? '−50 %' : hintsRemaining > 0 ? 'Malus −50 %' : 'Épuisé'}
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Interactive Map */}
      <div className="px-3.5 flex-1 flex flex-col">
        <WorldMap
          interactionMode="country_quiz"
          region={region}
          onSelectCountry={handleSelectCountry}
          correctIso={answered ? target.iso2 : null}
          wrongIso={answered && !answered.correct ? answered.pickedIso : null}
          hintZone={!answered ? hintZone : null}
          focusTarget={focusTarget}
          heightClass="h-[52dvh] min-h-[300px] sm:h-[470px]"
          disabled={!!answered}
        />

        {!answered && (
          <p className="text-center text-xs font-semibold text-slate-500 mt-2.5">
            Pince pour zoomer, glisse pour déplacer, puis touche le pays.
          </p>
        )}
      </div>

      {/* Feedback sheet */}
      {answered && (
        <div className="sticky bottom-0 z-20 px-3.5 pt-2 safe-bottom bg-gradient-to-t from-[#F6F9FF] via-[#F6F9FF]/95 to-transparent">
          <div
            className={`rounded-[1.35rem] border-2 p-3.5 shadow-lg animate-slide-up ${
              answered.correct
                ? answered.hintUsed
                  ? 'bg-amber-50 border-amber-300'
                  : 'bg-emerald-50 border-emerald-300'
                : 'bg-rose-50 border-rose-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <FlagCard iso2={target.iso2} countryName={target.name} size="sm" className="mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div
                    className={`font-extrabold text-base flex items-center gap-1.5 ${
                      answered.correct
                        ? answered.hintUsed
                          ? 'text-amber-800'
                          : 'text-emerald-800'
                        : 'text-rose-800'
                    }`}
                  >
                    {answered.correct ? (
                      answered.hintUsed ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 shrink-0 text-amber-600" />
                          <span>Trouvé avec indice (50 %)</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5 shrink-0" />
                          <span>Bravo ! (100 %)</span>
                        </>
                      )
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 shrink-0" /> C’était {target.name}
                      </>
                    )}
                  </div>
                  {answered.xpEarned > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-white text-xs font-extrabold whitespace-nowrap animate-float-xp ${
                        answered.hintUsed ? 'bg-amber-600' : 'bg-emerald-600'
                      }`}
                    >
                      +{answered.xpEarned} XP{answered.hintUsed ? ' · Malus −50 %' : ''}
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-700 mt-0.5">
                  Capitale : {target.capital.name}
                </p>
                <p className="text-xs text-slate-600 mt-1 leading-snug">{target.fact}</p>
              </div>
            </div>

            <button
              type="button"
              id="map-next-btn"
              onClick={handleNext}
              className="w-full h-12 mt-3 text-white text-sm btn-arcade flex items-center justify-center gap-2"
              style={{
                backgroundColor: answered.correct
                  ? answered.hintUsed
                    ? '#D97706'
                    : '#16A34A'
                  : '#EF4444',
                ['--btn-shadow' as string]: answered.correct
                  ? answered.hintUsed
                    ? '#B45309'
                    : '#15803D'
                  : '#B91C1C',
              }}
            >
              <span>{index + 1 >= questions.length ? 'Voir mon score' : 'Question suivante'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
