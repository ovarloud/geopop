import { useState } from 'react';
import { ArrowRight, CheckCircle2, Lightbulb, XCircle } from 'lucide-react';
import type { Country, QuestionResult, QuizQuestion, RegionFilter } from '../../types';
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

export function MapQuizGame({ questions, region, onFinish, onExit }: MapQuizGameProps) {
  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [answered, setAnswered] = useState<{
    correct: boolean;
    pickedIso: string;
    xpEarned: number;
  } | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    lon: number;
    lat: number;
    zoom?: number;
    seq: number;
  } | null>(null);

  const current = questions[index];
  if (!current) return null;

  const target = current.country;

  const handleSelectCountry = (picked: Country) => {
    if (answered) return;
    const isCorrect = picked.iso2 === target.iso2;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const mult = isCorrect ? Math.min(3, 1 + Math.floor(streak / 3)) : 1;
    const hintPenalty = hintLevel === 2 ? 10 : hintLevel === 1 ? 5 : 0;
    const xpEarned = isCorrect ? Math.max(10, (25 - hintPenalty) * mult) : 0;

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
    setAnswered({ correct: isCorrect, pickedIso: picked.iso2, xpEarned });

    setResults((prev) => [
      ...prev,
      {
        question: current,
        correct: isCorrect,
        xpEarned,
        userAnswerLabel: picked.name,
        detail: isCorrect ? `Trouvé !` : `Tu as touché : ${picked.name}`,
      },
    ]);
  };

  const handleHint = () => {
    if (answered || hintLevel >= 2) return;
    playTap();
    const next = (hintLevel + 1) as 1 | 2;
    setHintLevel(next);
    if (next === 2) {
      setFocusTarget({
        lon: target.focusCoord[0],
        lat: target.focusCoord[1],
        zoom: region === 'world' ? 3.0 : 3.2,
        seq: Date.now(),
      });
    }
  };

  const handleNext = () => {
    playTap();
    if (index + 1 >= questions.length) {
      onFinish(results, maxStreak);
      return;
    }
    setIndex(index + 1);
    setHintLevel(0);
    setAnswered(null);
    setFocusTarget(null);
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
            {hintLevel >= 1 && !answered && (
              <div className="text-xs font-bold text-amber-700 mt-0.5">
                Indice : capitale « {target.capital.name} »
                {hintLevel === 2 ? ' · Zone entourée sur la carte' : ''}
              </div>
            )}
          </div>

          <button
            type="button"
            id="map-hint-btn"
            onClick={handleHint}
            disabled={!!answered || hintLevel >= 2}
            className="btn-arcade-soft px-3 h-11 flex items-center gap-1.5 text-xs font-extrabold text-amber-700 border-amber-200 bg-amber-50 shrink-0 disabled:opacity-45"
          >
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span>{hintLevel === 0 ? 'Indice' : hintLevel === 1 ? 'Zone' : 'Max'}</span>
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
          hintIso={!answered && hintLevel === 2 ? target.iso2 : null}
          hintPulseCoord={!answered && hintLevel === 2 ? target.focusCoord : null}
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
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-rose-50 border-rose-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <FlagCard iso2={target.iso2} countryName={target.name} size="sm" className="mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`font-extrabold text-base flex items-center gap-1.5 ${
                      answered.correct ? 'text-emerald-800' : 'text-rose-800'
                    }`}
                  >
                    {answered.correct ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 shrink-0" /> Bravo !
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 shrink-0" /> C’était {target.name}
                      </>
                    )}
                  </div>
                  {answered.xpEarned > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold animate-float-xp">
                      +{answered.xpEarned} XP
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
                backgroundColor: answered.correct ? '#16A34A' : '#EF4444',
                ['--btn-shadow' as string]: answered.correct ? '#15803D' : '#B91C1C',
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
