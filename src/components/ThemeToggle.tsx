import { MoonIcon, SunIcon } from './Icons';

interface ThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
  className?: string;
}

export function ThemeToggle({ isDark, onToggle, className = '' }: ThemeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      title={isDark ? 'Modo claro' : 'Modo escuro'}
      className={`motion-btn box-border overflow-hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#111827]/90 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-white/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] shrink-0 cursor-pointer ${className}`}
    >
      {isDark ? (
        <SunIcon className="w-5 h-5 text-amber-400" />
      ) : (
        <MoonIcon className="w-5 h-5 text-[#0E6BA8]" />
      )}
    </button>
  );
}
