import { Check, Pencil, Plus, Smartphone, Trash2, Trophy } from 'lucide-react';
import type { PlayerProfile } from '../types';
import { computeGlobalMastery, getAvatar, getLevelInfo } from '../utils/storage';

interface ProfilesViewProps {
  profiles: PlayerProfile[];
  activeProfileId: string | null;
  onSelectProfile: (id: string) => void;
  onAddProfile: () => void;
  onEditProfile: (profile: PlayerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onOpenInstall?: () => void;
}

export function ProfilesView({
  profiles,
  activeProfileId,
  onSelectProfile,
  onAddProfile,
  onEditProfile,
  onDeleteProfile,
  onOpenInstall,
}: ProfilesViewProps) {
  const sorted = [...profiles].sort((a, b) => b.xp - a.xp);

  return (
    <div className="max-w-3xl mx-auto px-3.5 pt-3 pb-24 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Profils</h2>
          <p className="text-xs font-semibold text-slate-500">
            Change de joueuse en un toucher pour garder vos scores séparés.
          </p>
        </div>

        <button
          type="button"
          id="add-profile-btn"
          onClick={onAddProfile}
          className="px-3.5 h-11 text-white text-xs btn-arcade flex items-center gap-1.5 shrink-0"
          style={{ backgroundColor: '#FF5C8A', ['--btn-shadow' as string]: '#D63665' }}
        >
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>

      {/* Profile cards */}
      <div className="space-y-3">
        {profiles.map((p) => {
          const isActive = p.id === activeProfileId;
          const av = getAvatar(p.avatarId);
          const lvl = getLevelInfo(p.xp);
          const mastery = computeGlobalMastery(p);

          return (
            <div
              key={p.id}
              onClick={() => onSelectProfile(p.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelectProfile(p.id);
              }}
              className={`card-arcade p-4 flex items-center gap-3.5 cursor-pointer transition ${
                isActive ? 'ring-2 ring-offset-2 ring-blue-500' : 'hover:border-slate-300'
              }`}
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border-2"
                style={{ backgroundColor: av.bg, borderColor: p.accentColor }}
              >
                {av.emoji}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold text-slate-900 truncate">{p.name}</span>
                  {isActive && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-extrabold">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <div className="text-xs font-bold text-slate-500 mt-0.5">
                  Niv. {lvl.level} ({lvl.title}) · {p.xp} XP · {mastery}% du monde
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400 mt-1">
                  <span>{p.gamesPlayed} parties</span>
                  <span>Série max {p.bestStreak}</span>
                  <span>{p.unlockedBadges.length} badges</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  aria-label={`Modifier ${p.name}`}
                  onClick={() => onEditProfile(p)}
                  className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Supprimer ${p.name}`}
                    onClick={() => {
                      if (window.confirm(`Supprimer le profil de ${p.name} et sa progression ?`)) {
                        onDeleteProfile(p.id);
                      }
                    }}
                    className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Friendly sibling leaderboard */}
      {profiles.length >= 2 && (
        <div className="card-arcade p-4 space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" /> Classement amical
          </h3>
          {sorted.map((p, idx) => {
            const av = getAvatar(p.avatarId);
            return (
              <div
                key={`rank_${p.id}`}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100"
              >
                <span className="w-6 text-center font-extrabold text-sm text-amber-600">
                  #{idx + 1}
                </span>
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center text-base"
                  style={{ backgroundColor: av.bg }}
                >
                  {av.emoji}
                </span>
                <span className="flex-1 font-bold text-slate-800 truncate">{p.name}</span>
                <span className="font-extrabold text-blue-600 text-sm">{p.xp} XP</span>
              </div>
            );
          })}
        </div>
      )}

      {onOpenInstall && (
        <div className="card-arcade p-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-extrabold text-slate-900">Installer l’app</div>
            <div className="text-xs font-medium text-slate-500">
              Ouvre GeoPop en plein écran sur iPhone sans Safari
            </div>
          </div>
          <button
            type="button"
            id="profiles-install-btn"
            onClick={onOpenInstall}
            className="px-3.5 h-10 rounded-xl bg-blue-600 text-white text-xs font-extrabold shadow-[0_3px_0_#1D4ED8] active:translate-y-[1px] shrink-0"
          >
            Voir
          </button>
        </div>
      )}
    </div>
  );
}
