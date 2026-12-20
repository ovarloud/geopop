import * as Flags from 'country-flag-icons/react/3x2';
import type { ComponentType, SVGProps } from 'react';

type FlagSvg = ComponentType<SVGProps<SVGSVGElement> & { title?: string }>;

const FLAG_MAP = Flags as unknown as Record<string, FlagSvg | undefined>;

interface FlagCardProps {
  iso2: string;
  countryName?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<FlagCardProps['size']>, string> = {
  xs: 'w-7 h-[19px] rounded-[4px] border',
  sm: 'w-11 h-[30px] rounded-[6px] border',
  md: 'w-20 h-[54px] rounded-[10px] border-2',
  lg: 'w-full aspect-[3/2] rounded-[14px] border-2',
  xl: 'w-full max-w-[300px] aspect-[3/2] rounded-[18px] border-2',
};

export function FlagCard({ iso2, countryName, className = '', size = 'md' }: FlagCardProps) {
  const FlagComponent = FLAG_MAP[iso2.toUpperCase()];

  if (!FlagComponent) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 text-slate-500 font-bold text-xs ${SIZE_CLASSES[size]} ${className}`}
      >
        {iso2}
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden bg-white border-slate-200/90 shadow-sm shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <FlagComponent
        aria-label={countryName ? `Drapeau : ${countryName}` : `Drapeau ${iso2}`}
        className="w-full h-full object-cover block"
      />
    </div>
  );
}
