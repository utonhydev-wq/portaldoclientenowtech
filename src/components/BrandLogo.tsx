import { useState } from 'react';
import { NOWTECH_LOGO_PATH } from '../types/solar';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  centered?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export function BrandLogo({
  size = 'md',
  centered = false,
  iconOnly = false,
  className = '',
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  const iconBoxClasses = {
    sm: 'w-9 h-9 sm:w-10 sm:h-10 p-1 rounded-xl',
    md: 'w-10 h-10 sm:w-11 sm:h-11 p-1 rounded-xl',
    lg: 'w-16 h-16 sm:w-20 sm:h-20 p-1.5 rounded-2xl',
  }[size];

  const textClasses = {
    sm: 'text-[15px] sm:text-base',
    md: 'text-base sm:text-lg',
    lg: 'text-xl sm:text-2xl',
  }[size];

  const iconEl = (
    <span
      className={`inline-flex items-center justify-center shrink-0 bg-white ring-1 ring-[#E2E8F0] dark:ring-white/15 shadow-xs ${iconBoxClasses}`}
    >
      {!failed ? (
        <img
          src={NOWTECH_LOGO_PATH}
          alt="NowTech Solar"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain select-none"
          draggable={false}
        />
      ) : (
        <span className="font-display font-extrabold text-xs text-[#F46B1E]">NT</span>
      )}
    </span>
  );

  if (iconOnly) {
    return <div className={`inline-flex items-center justify-center shrink-0 ${className}`}>{iconEl}</div>;
  }

  return (
    <div
      className={`inline-flex shrink-0 ${
        centered ? 'flex-col items-center justify-center gap-2.5 text-center' : 'items-center gap-2 sm:gap-2.5'
      } ${className}`}
    >
      {iconEl}
      <span
        className={`font-display font-bold tracking-tight leading-none whitespace-nowrap shrink-0 ${textClasses}`}
      >
        <span className="text-[#F46B1E]">Now</span>
        <span className="text-[#0E6BA8] dark:text-[#2B95D6]">Tech</span>
        <span className="text-[#0F172A] dark:text-[#F1F5F9]"> Solar</span>
      </span>
    </div>
  );
}
