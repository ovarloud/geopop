import { Flame, Volume2, VolumeX, ChevronDown } from 'lucide-react';
import type { PlayerProfile } from '../types';
import { getAvatar, getLevelInfo } from '../utils/storage';

interface HeaderProps {
  profile: PlayerProfile | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenProfiles: () => void;
  activeStreak?: number;
}

export function Header({
  profile,
  soundEnabled,
  onToggleSound,
  onOpenProfiles,
  activeStreak = 0,
}: HeaderProps) {
  const avatar = profile ? getAvatar(profile.avatarId) : null;
  const levelInfo = profile ? getLevelInfo(profile.xp) : null;

  return (
    <header className="sticky top-0 z-30 safe-top bg-[#F6F9FF]/88 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-4xl mx-auto px-3.5 pb-2.5 flex items-center justify-between gap-2">
        {/* Profile switcher pill */}
        <button
          type="button"
          id="header-profile-btn"
          onClick={onOpenProfiles}
          className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full bg-white border-2 border-slate-200/90 shadow-[0_2px_0_#E2EAF6] active:translate-y-[1px] transition min-h-[44px]"
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center text-lg shrink-0"
            style={{ backgroundColor: avatar?.bg ?? '#DBEAFE' }}
          >
            {avatar?.emoji ?? '🧭'}
          </span>
          <div className="text-left leading-tight">
            <div className="text-sm font-extrabold text-slate-800 flex items-center gap-1 max-w-[115px] truncate">
              <span className="truncate">{profile?.name ?? 'Joueuse'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <div className="text-[11px] font-bold text-slate-500">
              Niv. {levelInfo?.level ?? 1} · {profile?.xp ?? 0} XP
            </div>
          </div>
        </button>

        {/* Right badges: streak + mute */}
        <div className="flex items-center gap-2">
          {(activeStreak > 0 || (profile?.bestStreak ?? 0) > 0) && (
            <div
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-50 border-2 border-amber-200 text-amber-700 font-extrabold text-xs"
              title="Meilleure série"
            >
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span>{activeStreak > 0 ? activeStreak : profile?.bestStreak ?? 0}</span>
            </div>
          )}

          <button
            type="button"
            id="header-sound-btn"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Couper les sons' : 'Activer les sons'}
            className="w-11 h-11 rounded-full bg-white border-2 border-slate-200/90 shadow-[0_2px_0_#E2EAF6] flex items-center justify-center text-slate-700 active:translate-y-[1px] transition"
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 text-blue-600" />
            ) : (
              <VolumeX className="w-5 h-5 text-slate-400" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
