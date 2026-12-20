import { useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, XCircle } from 'lucide-react';
import type { QuestionResult, QuizQuestion, RegionFilter } from '../../types';
import { evaluatePinDistance, formatDistanceKm, haversineKm } from '../../utils/geo';
import { playCorrect, playTap, playWrong } from '../../utils/sound';
import { FlagCard } from '../FlagCard';
import { WorldMap } from '../WorldMap';
import { GameTopBar } from './GameTopBar';

interface CitiesQuizGameProps {
  questions: QuizQuestion[];
  region: RegionFilter;
  onFinish: (results: QuestionResult[], maxStreak: number) => void;
  onExit: () => void;
}

const OPTION_ACCENTS = [
  { bg: '#EFF6FF', border: '#93C5FD', badge: '#3B82F6', label: 'A' },
  { bg: '#FDF2F8', border: '#F9A8D4', badge: '#FF5C8A', label: 'B' },
  { bg: '#ECFDF5', border: '#6EE7B7', badge: '#10B981', label: 'C' },
  { bg: '#FFFBEB', border: '#FCD34D', badge: '#F59E0B', label: 'D' },
];

export function CitiesQuizGame({ questions, region, onFinish, onExit }: CitiesQuizGameProps) {
  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [selectedPin, setSelectedPin] = useState<{ lat: number; lon: number } | null>(null);
  const [answered, setAnswered] = useState<{
    correct: boolean;
    xpEarned: number;
    pickedLabel: string;
    distanceKm?: number;
    tierLabel?: string;
  } | null>(null);

  const current = questions[index];
  if (!current || !current.targetCity) return null;

  const target = current.country;
  const city = current.targetCity;
  const isPinMode = current.subKind === 'pin_city';
  const isCapitalQcm = current.subKind === 'country_to_capital';

  const commitAnswer = (
    correct: boolean,
    pickedLabel: string,
    baseXp: number,
    distanceKm?: number,
    tierLabel?: string
  ) => {
    const nextStreak = correct ? streak + 1 : 0;
    const mult = correct ? Math.min(3, 1 + Math.floor(streak / 3)) : 1;
    const xpEarned = correct ? baseXp * mult : 0;

    if (correct) playCorrect(nextStreak);
    else playWrong();

    setStreak(nextStreak);
    setMaxStreak((prev) => Math.max(prev, nextStreak));
    setAnswered({ correct, xpEarned, pickedLabel, distanceKm, tierLabel });

    setResults((prev) => [
      ...prev,
      {
        question: current,
        correct,
        xpEarned,
        distanceKm,
        userAnswerLabel: pickedLabel,
        detail:
          distanceKm !== undefined
            ? `${city.name} (${target.name}) · ${formatDistanceKm(distanceKm)}`
            : isCapitalQcm
              ? `Capitale de ${target.name} : ${target.capital.name}`
              : `${city.name} se trouve en ${target.name}`,
      },
    ]);
  };

  const handleCapitalChoice = (capName: string) => {
    if (answered) return;
    commitAnswer(capName === current.correctCapital, capName, 20);
  };

  const handleCountryChoice = (iso2: string, name: string) => {
    if (answered) return;
    commitAnswer(iso2 === target.iso2, name, 20);
  };

  const handleValidatePin = () => {
    if (!selectedPin || answered) return;
    const dist = haversineKm(selectedPin.lat, selectedPin.lon, city.lat, city.lon);
    const evalRes = evaluatePinDistance(dist, region);
    commitAnswer(evalRes.correct, `${formatDistanceKm(dist)}`, evalRes.xp, dist, evalRes.label);
  };

  const handleNext = () => {
    playTap();
    if (index + 1 >= questions.length) {
      onFinish(results, maxStreak);
      return;
    }
    setIndex(index + 1);
    setSelectedPin(null);
    setAnswered(null);
  };

  return (
    <div className="flex flex-col min-h-[calc(100dvh-64px)] max-w-4xl mx-auto">
      <GameTopBar
        currentIndex={index}
        total={questions.length}
        streak={streak}
        region={region}
        onExit={onExit}
      />

      <div className="px-3.5 pb-4 flex-1 flex flex-col gap-3">
        {/* Prompt card */}
        <div className="card-arcade px-4 py-3.5 flex items-center gap-3">
          {!isPinMode && isCapitalQcm ? (
            <FlagCard iso2={target.iso2} countryName={target.name} size="md" />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-teal-50 border-2 border-teal-200 flex items-center justify-center shrink-0">
              <MapPin className="w-6 h-6 text-teal-600" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              {isPinMode
                ? `Place ${city.isCapital ? 'la capitale' : 'la ville'} sur la carte`
                : isCapitalQcm
                  ? 'Quelle est la capitale ?'
                  : 'Dans quel pays se trouve cette ville ?'}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight mt-0.5">
              {isPinMode
                ? `${city.name} (${target.name})`
                : isCapitalQcm
                  ? target.name
                  : city.name}
            </h2>
          </div>
        </div>

        {/* Pin-on-Map interaction */}
        {isPinMode ? (
          <>
            <WorldMap
              interactionMode="pin_quiz"
              region={region}
              onPlacePin={(lat, lon) => {
                if (!answered) {
                  playTap();
                  setSelectedPin({ lat, lon });
                }
              }}
              playerPin={selectedPin}
              targetPin={
                answered ? { lat: city.lat, lon: city.lon, label: city.name } : null
              }
              correctIso={answered ? target.iso2 : null}
              showDistanceLine={!!answered}
              heightClass="h-[46dvh] min-h-[280px] sm:h-[430px]"
              disabled={!!answered}
            />

            {!answered && (
              <button
                type="button"
                id="pin-validate-btn"
                disabled={!selectedPin}
                onClick={handleValidatePin}
                className="w-full h-13 text-white text-base btn-arcade"
                style={{
                  backgroundColor: '#00C2A8',
                  ['--btn-shadow' as string]: '#009682',
                }}
              >
                {selectedPin ? 'Valider mon épingle' : 'Touche la carte pour placer ton épingle'}
              </button>
            )}
          </>
        ) : (
          /* QCM Fast 4-choice grid */
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {isCapitalQcm
                ? (current.capitalOptions ?? []).map((cap, idx) => {
                    const accent = OPTION_ACCENTS[idx % 4];
                    const isRight = cap === current.correctCapital;
                    const isPicked = answered?.pickedLabel === cap;

                    let bg = '#FFFFFF';
                    let border = '#E1E9F6';
                    let shadow = '#DCE5F2';
                    if (answered) {
                      if (isRight) {
                        bg = '#DCFCE7';
                        border = '#22C55E';
                        shadow = '#16A34A';
                      } else if (isPicked) {
                        bg = '#FEE2E2';
                        border = '#EF4444';
                        shadow = '#DC2626';
                      }
                    }

                    return (
                      <button
                        key={cap}
                        type="button"
                        disabled={!!answered}
                        onClick={() => handleCapitalChoice(cap)}
                        className={`min-h-[60px] px-3.5 py-2.5 rounded-2xl border-2 flex items-center gap-3 text-left font-bold text-slate-800 transition active:translate-y-[2px] ${
                          answered && isPicked && !isRight ? 'animate-shake' : ''
                        }`}
                        style={{
                          backgroundColor: bg,
                          borderColor: border,
                          boxShadow: `0 4px 0 ${shadow}`,
                        }}
                      >
                        <span
                          className="w-8 h-8 rounded-xl text-white font-extrabold text-sm flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: answered && isRight ? '#16A34A' : accent.badge,
                          }}
                        >
                          {accent.label}
                        </span>
                        <span className="text-base leading-snug">{cap}</span>
                      </button>
                    );
                  })
                : (current.options ?? []).map((opt, idx) => {
                    const accent = OPTION_ACCENTS[idx % 4];
                    const isRight = opt.iso2 === target.iso2;
                    const isPicked = answered?.pickedLabel === opt.name;

                    let bg = '#FFFFFF';
                    let border = '#E1E9F6';
                    let shadow = '#DCE5F2';
                    if (answered) {
                      if (isRight) {
                        bg = '#DCFCE7';
                        border = '#22C55E';
                        shadow = '#16A34A';
                      } else if (isPicked) {
                        bg = '#FEE2E2';
                        border = '#EF4444';
                        shadow = '#DC2626';
                      }
                    }

                    return (
                      <button
                        key={opt.iso2}
                        type="button"
                        disabled={!!answered}
                        onClick={() => handleCountryChoice(opt.iso2, opt.name)}
                        className={`min-h-[62px] px-3.5 py-2 rounded-2xl border-2 flex items-center gap-3 text-left font-bold text-slate-800 transition active:translate-y-[2px] ${
                          answered && isPicked && !isRight ? 'animate-shake' : ''
                        }`}
                        style={{
                          backgroundColor: bg,
                          borderColor: border,
                          boxShadow: `0 4px 0 ${shadow}`,
                        }}
                      >
                        <FlagCard iso2={opt.iso2} countryName={opt.name} size="sm" />
                        <span className="text-base leading-snug">{opt.name}</span>
                        <span
                          className="ml-auto w-6 h-6 rounded-lg text-white text-[11px] font-extrabold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: accent.badge }}
                        >
                          {accent.label}
                        </span>
                      </button>
                    );
                  })}
            </div>

            {/* Reveal mini-map locating the city */}
            {answered && (
              <div className="animate-pop-in">
                <WorldMap
                  interactionMode="reveal"
                  region={region}
                  correctIso={target.iso2}
                  targetPin={{ lat: city.lat, lon: city.lon, label: city.name }}
                  heightClass="h-[190px] sm:h-[220px]"
                  compactControls
                />
              </div>
            )}
          </>
        )}

        {/* Learning feedback bar */}
        {answered && (
          <div
            className={`rounded-[1.35rem] border-2 p-3.5 shadow-md animate-slide-up mt-auto ${
              answered.correct
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-rose-50 border-rose-300'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={`font-extrabold text-base flex items-center gap-1.5 ${
                  answered.correct ? 'text-emerald-800' : 'text-rose-800'
                }`}
              >
                {answered.correct ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 shrink-0" />
                )}
                <span>
                  {isPinMode ? (
                    <>
                      {answered.tierLabel} ·{' '}
                      <span className="whitespace-nowrap">
                        {formatDistanceKm(answered.distanceKm ?? 0)}
                      </span>
                    </>
                  ) : answered.correct ? (
                    'Exact !'
                  ) : isCapitalQcm ? (
                    `Réponse : ${target.capital.name}`
                  ) : (
                    `C’est en ${target.name}`
                  )}
                </span>
              </div>
              {answered.xpEarned > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold shrink-0">
                  +{answered.xpEarned} XP
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-snug">{target.fact}</p>

            <button
              type="button"
              id="cities-next-btn"
              onClick={handleNext}
              className="w-full h-12 mt-3 text-white text-sm btn-arcade flex items-center justify-center gap-2"
              style={{
                backgroundColor: answered.correct ? '#16A34A' : '#EF4444',
                ['--btn-shadow' as string]: answered.correct ? '#15803D' : '#B91C1C',
              }}
            >
              <span>{index + 1 >= questions.length ? 'Voir mon score' : 'Question suivante'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
