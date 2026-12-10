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
      className={`motion-btn box-border overflow-hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#CBD5E1] dark:hover:border-[#334155] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] shrink-0 cursor-pointer ${className}`}
    >
      {isDark ? <SunIcon className="w-5 h-5 text-[#F46B1E]" /> : <MoonIcon className="w-5 h-5 text-[#0E6BA8]" />}
    </button>
  );
}
