import {
  Award,
  Compass,
  Crosshair,
  Crown,
  Flag,
  Flame,
  Globe2,
  Landmark,
  Lock,
  Mountain,
  Rocket,
  Sun,
  Target,
  Waves,
  Zap,
} from 'lucide-react';
import { BADGES } from '../data/badges';
import { CONTINENTS } from '../data/continents';
import type { Country, PlayerProfile } from '../types';
import {
  computeContinentMastery,
  computeGlobalMastery,
  getLevelInfo,
  getMissedCountries,
} from '../utils/storage';
import { FlagCard } from './FlagCard';

interface PassportViewProps {
  profile: PlayerProfile;
  onReviewMissed: (countries: Country[]) => void;
}

const BADGE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Rocket,
  Crown,
  Flame,
  Zap,
  Crosshair,
  Flag,
  Landmark,
  Sun,
  Mountain,
  Compass,
  Waves,
  Globe2,
};

export function PassportView({ profile, onReviewMissed }: PassportViewProps) {
  const contMastery = computeContinentMastery(profile);
  const globalMastery = computeGlobalMastery(profile);
  const lvl = getLevelInfo(profile.xp);
  const missed = getMissedCountries(profile);

  return (
    <div className="max-w-3xl mx-auto px-3.5 pt-3 pb-28 space-y-4">
      {/* Level & Global mastery hero */}
      <div className="card-arcade p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Passeport d’exploratrice
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
              Niveau {lvl.level} · {lvl.title}
            </h2>
          </div>
          <div className="text-right">
            <div className="text-2xl font-extrabold text-blue-600">{globalMastery}%</div>
            <div className="text-[11px] font-bold text-slate-400">du globe</div>
          </div>
        </div>

        <div className="mt-3 h-3.5 rounded-full bg-slate-100 border border-slate-200 overflow-hidden p-[2px]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-teal-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${lvl.progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mt-1.5">
          <span>{profile.xp} XP gagnés</span>
          <span>
            {lvl.isMax ? 'Rang maximal atteint !' : `Prochain rang : ${lvl.nextMinXp} XP`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-4">
          <div className="bg-slate-50 rounded-2xl p-2.5 text-center border border-slate-100">
            <div className="text-lg font-extrabold text-slate-900">{profile.gamesPlayed}</div>
            <div className="text-[11px] font-bold text-slate-500">Parties</div>
          </div>
          <div className="bg-amber-50 rounded-2xl p-2.5 text-center border border-amber-100">
            <div className="text-lg font-extrabold text-amber-700">{profile.bestStreak}</div>
            <div className="text-[11px] font-bold text-amber-600">Meilleure série</div>
          </div>
          <div className="bg-pink-50 rounded-2xl p-2.5 text-center border border-pink-100">
            <div className="text-lg font-extrabold text-pink-700">
              {profile.unlockedBadges.length}/{BADGES.length}
            </div>
            <div className="text-[11px] font-bold text-pink-600">Badges</div>
          </div>
        </div>
      </div>

      {/* Mastery per continent */}
      <div className="card-arcade p-4 space-y-3">
        <h3 className="text-base font-bold text-slate-900">Maîtrise par continent</h3>
        <div className="space-y-3">
          {CONTINENTS.map((cont) => {
            const pct = contMastery[cont.id as keyof typeof contMastery] ?? 0;
            return (
              <div key={cont.id}>
                <div className="flex items-center justify-between text-sm font-bold mb-1">
                  <span className="flex items-center gap-2 text-slate-800">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: cont.color }}
                    />
                    {cont.name}
                  </span>
                  <span style={{ color: cont.colorDark }}>{pct}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden p-[2px]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: cont.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missed countries review list */}
      {missed.length > 0 && (
        <div className="card-arcade p-4 space-y-3 border-amber-200 bg-amber-50/40">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">À réviser ({missed.length})</h3>
              <p className="text-xs text-slate-500 font-medium">
                Ces pays t’ont donné du fil à retordre.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onReviewMissed(missed.slice(0, 10))}
              className="px-3.5 h-10 text-white text-xs btn-arcade flex items-center gap-1.5 shrink-0"
              style={{ backgroundColor: '#FF9F1C', ['--btn-shadow' as string]: '#D97706' }}
            >
              <Target className="w-3.5 h-3.5" /> Réviser
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {missed.slice(0, 12).map((c) => (
              <div
                key={c.iso2}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-amber-200 text-xs font-bold text-slate-700"
              >
                <FlagCard iso2={c.iso2} countryName={c.name} size="xs" />
                <span>{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Badges showcase */}
      <div className="card-arcade p-4 space-y-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" /> Collection de badges
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {BADGES.map((badge) => {
            const unlocked = profile.unlockedBadges.includes(badge.id);
            const Icon = BADGE_ICONS[badge.icon] ?? Award;
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-3 border-2 flex flex-col gap-1.5 transition ${
                  unlocked
                    ? 'bg-white border-slate-200 shadow-sm'
                    : 'bg-slate-50 border-slate-100 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: unlocked ? badge.colorSoft : '#E2E8F0',
                      color: unlocked ? badge.color : '#94A3B8',
                    }}
                  >
                    {unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-slate-800 leading-tight">
                  {badge.title}
                </div>
                <div className="text-[11px] font-medium text-slate-500 leading-snug">
                  {badge.description}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
