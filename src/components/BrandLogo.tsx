import { useState } from 'react';
import { NOWTECH_LOGO_PATH } from '../types/solar';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  const sizeClasses = {
    sm: 'h-9 sm:h-10 px-2 py-1',
    md: 'h-11 sm:h-12 px-2.5 py-1.5',
    lg: 'h-16 sm:h-20 px-4 py-2',
  }[size];

  const imgClasses = {
    sm: 'h-6 sm:h-8 w-auto max-w-[116px] sm:max-w-[164px]',
    md: 'h-8 sm:h-9 w-auto max-w-[144px] sm:max-w-[188px]',
    lg: 'h-12 sm:h-16 w-auto max-w-[240px] sm:max-w-[280px]',
  }[size];

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 rounded-xl bg-white ring-1 ring-slate-200/80 dark:ring-white/15 ${sizeClasses} ${className}`}
    >
      {!failed ? (
        <img
          src={NOWTECH_LOGO_PATH}
          alt="NowTech Energia Solar"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${imgClasses} object-contain select-none`}
          draggable={false}
        />
      ) : (
        <span className="font-display font-bold tracking-tight text-base whitespace-nowrap">
          <span className="text-[#F46B1E]">Now</span>
          <span className="text-[#0E6BA8]">TECH</span>
        </span>
      )}
    </div>
  );
}
