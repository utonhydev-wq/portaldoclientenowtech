import { usePWAInstall } from '../hooks/usePWAInstall';
import { DownloadAppIcon } from './Icons';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary' | 'compact';
  className?: string;
}

export function PWAInstallButton({
  variant = 'secondary',
  className = '',
}: PWAInstallButtonProps) {
  const { isInstalled, triggerNativeInstall } = usePWAInstall();

  // Automatically hide when running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    await triggerNativeInstall();
  };

  const buttonClasses =
    variant === 'primary'
      ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 text-white border border-transparent shadow-md shadow-orange-500/20'
      : variant === 'compact'
        ? 'bg-white/90 dark:bg-[#111827]/90 border border-slate-200/80 dark:border-white/[0.08] text-[#0E6BA8] dark:text-sky-400 hover:border-sky-500/40 dark:hover:border-sky-400/35'
        : 'bg-white/90 dark:bg-[#111827]/90 border border-slate-200/80 dark:border-white/[0.08] text-[#0F172A] dark:text-slate-100 hover:border-slate-300 dark:hover:border-white/[0.16]';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] ${buttonClasses} ${className}`}
    >
      <DownloadAppIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
      <span>Baixar App</span>
    </button>
  );
}

