import { useId } from 'react';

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
  const uid = useId();
  const blueGradId = `nowtech-blue-${uid}`;
  const orangeGradId = `nowtech-orange-${uid}`;

  const iconSizeClasses = {
    sm: 'w-8 h-8 sm:w-9 sm:h-9',
    md: 'w-9 h-9 sm:w-10 sm:h-10',
    lg: 'w-16 h-16 sm:w-[72px] sm:h-[72px]',
  }[size];

  const textClasses = {
    sm: 'text-[15px] sm:text-base',
    md: 'text-base sm:text-lg',
    lg: 'text-xl sm:text-2xl',
  }[size];

  const iconEl = (
    <svg
      viewBox="6 8 88 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="NowTech Solar"
      className={`shrink-0 select-none ${iconSizeClasses}`}
    >
      <defs>
        <linearGradient
          id={blueGradId}
          x1="18%"
          y1="8%"
          x2="84%"
          y2="84%"
        >
          <stop offset="0%" stopColor="#6AC7FF" />
          <stop offset="38%" stopColor="#2D91E5" />
          <stop offset="74%" stopColor="#0B55BF" />
          <stop offset="100%" stopColor="#033296" />
        </linearGradient>
        <linearGradient
          id={orangeGradId}
          x1="8%"
          y1="35%"
          x2="92%"
          y2="72%"
        >
          <stop offset="0%" stopColor="#FF5500" />
          <stop offset="52%" stopColor="#FF6508" />
          <stop offset="100%" stopColor="#F25B05" />
        </linearGradient>
      </defs>

      {/* Triângulo azul arredondado */}
      <path
        d="M 20.5 16.93 A 7.6 7.6 0 0 1 31.88 10.36 L 88.87 43.41 A 7.6 7.6 0 0 1 88.87 56.59 L 31.88 89.64 A 7.6 7.6 0 0 1 20.5 83.07 Z"
        fill={`url(#${blueGradId})`}
      />

      {/* Faixa curva laranja envolvente */}
      <path
        d="M 20.5 33.4 C 11.8 33.4 7.0 38.4 7.0 45.0 C 7.0 52.5 12.5 56.8 20.5 60.2 C 33.5 65.5 43.0 72.5 40.2 84.82 L 79.5 62.02 C 80.5 53.5 73.5 49.4 63.0 49.6 C 48.0 49.9 33.0 53.4 20.5 51.0 C 14.5 49.6 12.4 46.8 12.4 43.5 C 12.4 39.4 15.5 37.0 20.5 36.8 Z"
        fill={`url(#${orangeGradId})`}
      />
    </svg>
  );

  if (iconOnly) {
    return (
      <div className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        {iconEl}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex shrink-0 ${
        centered
          ? 'flex-col items-center justify-center gap-3 text-center'
          : 'items-center gap-2 sm:gap-2.5'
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

