import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, CheckCircle2, Home, Radar, RotateCcw, Star, Target, XCircle } from 'lucide-react';
import { BADGES } from '../../data/badges';
import type { Country, RoundSummaryData } from '../../types';
import { playBadge, playVictory } from '../../utils/sound';
import { getLevelInfo } from '../../utils/storage';
import { FlagCard } from '../FlagCard';

interface RoundSummaryProps {
  summary: RoundSummaryData;
  onReplay: () => void;
  onReviewMistakes: (countries: Country[]) => void;
  onHome: () => void;
}

export function RoundSummary({
  summary,
  onReplay,
  onReviewMistakes,
  onHome,
}: RoundSummaryProps) {
  const total = summary.results.length;
  const totalScore = summary.results.reduce(
    (acc, r) => acc + (r.scoreEarned ?? (r.correct ? 1 : 0)),
    0
  );
  const hintsUsedCount = summary.results.filter((r) => r.hintUsed).length;
  const ratio = total > 0 ? totalScore / total : 0;
  const scorePercent = Math.round(ratio * 100);
  const isTruePerfect = ratio === 1 && hintsUsedCount === 0;
  const stars = ratio >= 0.9 && hintsUsedCount === 0 ? 3 : ratio >= 0.85 ? 2 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0;

  const prevLvl = getLevelInfo(summary.previousXp);
  const newLvl = getLevelInfo(summary.newXp);
  const leveledUp = newLvl.level > prevLvl.level;

  const formattedScore = Number.isInteger(totalScore)
    ? String(totalScore)
    : totalScore.toFixed(1).replace('.', ',');

  const missedCountries = Array.from(
    new Map(
      summary.results.filter((r) => !r.correct).map((r) => [r.question.country.iso2, r.question.country])
    ).values()
  );

  useEffect(() => {
    if (ratio >= 0.6) {
      playVictory();
      void confetti({
        particleCount: isTruePerfect ? 110 : 65,
        spread: 75,
        origin: { y: 0.62 },
        colors: ['#FF5C8A', '#3B82F6', '#00C2A8', '#FF9F1C', '#22C55E', '#A855F7'],
      });
    }
    if (summary.newlyUnlockedBadges.length > 0) {
      setTimeout(() => playBadge(), 450);
    }
  }, [isTruePerfect, ratio, summary.newlyUnlockedBadges.length]);

  const title = isTruePerfect
    ? 'Score parfait !'
    : ratio >= 0.8
      ? 'Incroyable série !'
      : ratio >= 0.6
        ? 'Super partie !'
        : 'Beau début, continue !';

  return (
    <div className="max-w-xl mx-auto px-4 pt-5 pb-10 space-y-4 animate-pop-in">
      {/* Hero score card */}
      <div className="card-arcade p-5 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          {[0, 1, 2].map((i) => (
            <Star
              key={i}
              className={`w-10 h-10 transition-transform ${
                i < stars
                  ? 'text-amber-400 fill-amber-400 scale-105 drop-shadow-sm'
                  : 'text-slate-200 fill-slate-100'
              }`}
            />
          ))}
        </div>

        <h2 className="text-3xl font-bold text-slate-900">{title}</h2>
        <p className="text-slate-600 font-bold text-sm mt-1">
          {scorePercent} % · {formattedScore} / {total} pts · Meilleure série : {summary.maxStreak}
        </p>

        {hintsUsedCount > 0 && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold">
            <Radar className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            <span>
              {hintsUsedCount} indice{hintsUsedCount > 1 ? 's' : ''} Zone utilisé
              {hintsUsedCount > 1 ? 's' : ''} · Malus −50 % appliqué
            </span>
          </div>
        )}

        {/* XP progress */}
        <div className="mt-4 bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 text-left">
          <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
            <span className="text-slate-700">
              Niveau {newLvl.level} · {newLvl.title}
              {leveledUp && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px]">
                  NIVEAU +1 !
                </span>
              )}
            </span>
            <span className="text-blue-600">+{summary.totalXp} XP</span>
          </div>
          <div className="h-3.5 rounded-full bg-slate-200 overflow-hidden p-[2px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-teal-400 transition-all duration-700"
              style={{ width: `${newLvl.progress}%` }}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            id="summary-replay-btn"
            onClick={onReplay}
            className="w-full h-12 text-white text-sm btn-arcade flex items-center justify-center gap-2"
            style={{ backgroundColor: '#3B82F6', ['--btn-shadow' as string]: '#1D4ED8' }}
          >
            <RotateCcw className="w-4 h-4" /> Rejouer une manche
          </button>

          {missedCountries.length > 0 && (
            <button
              type="button"
              onClick={() => onReviewMistakes(missedCountries)}
              className="w-full h-12 text-white text-sm btn-arcade flex items-center justify-center gap-2"
              style={{ backgroundColor: '#FF9F1C', ['--btn-shadow' as string]: '#D97706' }}
            >
              <Target className="w-4 h-4" /> Réviser mes {missedCountries.length} erreur
              {missedCountries.length > 1 ? 's' : ''}
            </button>
          )}

          <button
            type="button"
            id="summary-home-btn"
            onClick={onHome}
            className="w-full h-11 btn-arcade-soft text-sm font-bold text-slate-700 flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" /> Retour à l’accueil
          </button>
        </div>
      </div>

      {/* Newly unlocked badges */}
      {summary.newlyUnlockedBadges.length > 0 && (
        <div className="card-arcade p-4 space-y-2.5 border-amber-300 bg-amber-50/70">
          <h3 className="text-sm font-extrabold text-amber-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-600" />
            Nouveau{summary.newlyUnlockedBadges.length > 1 ? 'x' : ''} badge
            {summary.newlyUnlockedBadges.length > 1 ? 's' : ''} débloqué
            {summary.newlyUnlockedBadges.length > 1 ? 's' : ''} !
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {summary.newlyUnlockedBadges.map((id) => {
              const b = BADGES.find((item) => item.id === id);
              if (!b) return null;
              return (
                <div
                  key={id}
                  className="bg-white rounded-xl p-2.5 border border-amber-200 flex items-center gap-3"
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: b.colorSoft, color: b.color }}
                  >
                    <Award className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">{b.title}</div>
                    <div className="text-xs text-slate-500">{b.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Question-by-question review */}
      <div className="card-arcade p-4">
        <h3 className="text-sm font-extrabold text-slate-800 mb-2.5">Récapitulatif de la manche</h3>
        <div className="space-y-2">
          {summary.results.map((r, i) => {
            const isHalf = r.correct && !!r.hintUsed;
            return (
              <div
                key={`${r.question.id}_${i}`}
                className={`flex items-center gap-2.5 p-2 rounded-xl border ${
                  isHalf
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-slate-50 border-slate-100'
                }`}
              >
                <FlagCard iso2={r.question.country.iso2} countryName={r.question.country.name} size="xs" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-slate-800 truncate">
                    {r.question.country.name}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 truncate">
                    {r.detail || `Capitale : ${r.question.country.capital.name}`}
                  </div>
                </div>
                {r.correct ? (
                  isHalf ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-extrabold shrink-0">
                      50 %
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-600 text-[11px] font-extrabold shrink-0">
                      100 % <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )
                ) : (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
