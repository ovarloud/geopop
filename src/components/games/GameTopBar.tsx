import { ArrowLeft, Flame } from 'lucide-react';
import { CONTINENT_MAP } from '../../data/continents';
import type { RegionFilter } from '../../types';

interface GameTopBarProps {
  currentIndex: number;
  total: number;
  streak: number;
  region: RegionFilter;
  onExit: () => void;
}

export function GameTopBar({ currentIndex, total, streak, region, onExit }: GameTopBarProps) {
  const pct = Math.min(100, Math.round(((currentIndex + 1) / Math.max(1, total)) * 100));
  const contMeta = CONTINENT_MAP[region];

  return (
    <div className="flex items-center gap-2.5 px-3.5 pt-2.5 pb-2">
      <button
        type="button"
        onClick={onExit}
        aria-label="Quitter la partie"
        className="w-10 h-10 rounded-full bg-white border-2 border-slate-200 flex items-center justify-center text-slate-600 shadow-[0_2px_0_#E2EAF6] active:translate-y-[1px] shrink-0"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      <div className="flex-1 min-w-0">
        <div className="h-3.5 bg-slate-200/80 rounded-full overflow-hidden p-[2px]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              backgroundColor: contMeta.color,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mt-0.5 px-0.5">
          <span>
            Question {Math.min(currentIndex + 1, total)} / {total}
          </span>
          <span style={{ color: contMeta.colorDark }}>{contMeta.shortName}</span>
        </div>
      </div>

      <div
        className={`flex items-center gap-1 px-2.5 h-9 rounded-full border-2 font-extrabold text-xs shrink-0 transition ${
          streak >= 2
            ? 'bg-amber-100 border-amber-300 text-amber-700 scale-105'
            : 'bg-white border-slate-200 text-slate-500'
        }`}
      >
        <Flame className={`w-3.5 h-3.5 ${streak >= 2 ? 'fill-amber-500 text-amber-500' : ''}`} />
        <span>x{Math.max(1, Math.min(3, 1 + Math.floor(streak / 3)))}</span>
      </div>
    </div>
  );
}
