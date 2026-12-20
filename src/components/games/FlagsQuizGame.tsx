import { useState } from 'react';
import { ArrowRight, CheckCircle2, Flag, XCircle } from 'lucide-react';
import type { Country, QuestionResult, QuizQuestion, RegionFilter } from '../../types';
import { playCorrect, playTap, playWrong } from '../../utils/sound';
import { FlagCard } from '../FlagCard';
import { GameTopBar } from './GameTopBar';

interface FlagsQuizGameProps {
  questions: QuizQuestion[];
  region: RegionFilter;
  onFinish: (results: QuestionResult[], maxStreak: number) => void;
  onExit: () => void;
}

const OPTION_COLORS = ['#3B82F6', '#FF5C8A', '#00C2A8', '#FF9F1C'];

export function FlagsQuizGame({ questions, region, onFinish, onExit }: FlagsQuizGameProps) {
  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [answered, setAnswered] = useState<{
    correct: boolean;
    pickedIso: string;
    xpEarned: number;
  } | null>(null);

  const current = questions[index];
  if (!current) return null;

  const target = current.country;
  const isReverse = current.subKind === 'country_to_flag';
  const options = current.options ?? [];

  const handlePick = (picked: Country) => {
    if (answered) return;
    const isCorrect = picked.iso2 === target.iso2;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const mult = isCorrect ? Math.min(3, 1 + Math.floor(streak / 3)) : 1;
    const xpEarned = isCorrect ? 20 * mult : 0;

    if (isCorrect) playCorrect(nextStreak);
    else playWrong();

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
        detail: `${target.name} · Capitale : ${target.capital.name}`,
      },
    ]);
  };

  const handleNext = () => {
    playTap();
    if (index + 1 >= questions.length) {
      onFinish(results, maxStreak);
      return;
    }
    setIndex(index + 1);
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

      <div className="px-3.5 pb-4 flex-1 flex flex-col gap-3.5">
        {isReverse ? (
          /* Reverse: Country name -> Choose the right flag */
          <>
            <div className="card-arcade px-4 py-5 text-center">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-pink-600 mb-1">
                <Flag className="w-3.5 h-3.5" /> Quel est le bon drapeau ?
              </div>
              <h2 className="text-3xl font-bold text-slate-900">{target.name}</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {options.map((opt) => {
                const isRight = opt.iso2 === target.iso2;
                const isPicked = answered?.pickedIso === opt.iso2;

                let border = '#E1E9F6';
                let bg = '#FFFFFF';
                let shadow = '#DCE5F2';
                if (answered) {
                  if (isRight) {
                    border = '#22C55E';
                    bg = '#DCFCE7';
                    shadow = '#16A34A';
                  } else if (isPicked) {
                    border = '#EF4444';
                    bg = '#FEE2E2';
                    shadow = '#DC2626';
                  }
                }

                return (
                  <button
                    key={opt.iso2}
                    type="button"
                    disabled={!!answered}
                    onClick={() => handlePick(opt)}
                    className={`p-2.5 rounded-[1.25rem] border-2 transition active:translate-y-[2px] flex flex-col items-center gap-2 ${
                      answered && isPicked && !isRight ? 'animate-shake' : ''
                    }`}
                    style={{
                      backgroundColor: bg,
                      borderColor: border,
                      boxShadow: `0 4px 0 ${shadow}`,
                    }}
                  >
                    <FlagCard iso2={opt.iso2} countryName="Drapeau mystère" size="lg" />
                    {answered && (
                      <span className="text-xs font-extrabold text-slate-700 truncate max-w-full">
                        {opt.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          /* Classic: Big crisp SVG flag -> Guess the country */
          <>
            <div className="card-arcade p-4 sm:p-5 flex flex-col items-center">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-pink-600 mb-3">
                À quel pays appartient ce drapeau ?
              </div>
              <div className="flag-frame w-full max-w-[300px] aspect-[3/2]">
                <FlagCard iso2={target.iso2} countryName="Drapeau à deviner" size="xl" className="!border-0 !rounded-none !shadow-none !max-w-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {options.map((opt, idx) => {
                const isRight = opt.iso2 === target.iso2;
                const isPicked = answered?.pickedIso === opt.iso2;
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
                    onClick={() => handlePick(opt)}
                    className={`min-h-[58px] px-4 py-2.5 rounded-2xl border-2 flex items-center gap-3 text-left font-bold text-slate-800 transition active:translate-y-[2px] ${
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
                        backgroundColor:
                          answered && isRight ? '#16A34A' : OPTION_COLORS[idx % 4],
                      }}
                    >
                      {['A', 'B', 'C', 'D'][idx]}
                    </span>
                    <span className="text-base leading-snug">{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Answer feedback card */}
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
                  <>
                    <CheckCircle2 className="w-5 h-5 shrink-0" /> Parfait !
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 shrink-0" /> C’était {target.name}
                  </>
                )}
              </div>
              {answered.xpEarned > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold">
                  +{answered.xpEarned} XP
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-700 mt-0.5">
              Capitale : {target.capital.name}
            </p>
            <p className="text-xs text-slate-600 mt-1 leading-snug">{target.fact}</p>

            <button
              type="button"
              id="flags-next-btn"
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
