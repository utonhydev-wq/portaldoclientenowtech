import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  CheckIcon,
  CloseIcon,
  DownloadAppIcon,
  IOSShareIcon,
  PlusSquareIcon,
} from './Icons';
import { BrandLogo } from './BrandLogo';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary' | 'compact';
  className?: string;
}

export function PWAInstallButton({
  variant = 'secondary',
  className = '',
}: PWAInstallButtonProps) {
  const { canPromptNative, isInstalled, isIOS, triggerNativeInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Automatically hide when running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canPromptNative) {
      const result = await triggerNativeInstall();
      if (result === 'accepted' || result === 'dismissed') {
        return;
      }
    }
    setShowGuideModal(true);
  };

  const buttonClasses =
    variant === 'primary'
      ? 'bg-[#0E6BA8] hover:bg-[#0B5A8E] text-white border border-transparent'
      : variant === 'compact'
        ? 'bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0E6BA8] dark:text-[#2B95D6] hover:border-[#0E6BA8]/50'
        : 'bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0E6BA8]/50';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] ${buttonClasses} ${className}`}
      >
        <DownloadAppIcon className="w-4 h-4 shrink-0" />
        <span>Baixar App</span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1220]/65 p-0 sm:p-4"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="motion-fade-up w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-6 safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandLogo size="md" iconOnly />
                <div>
                  <h2
                    id="pwa-guide-title"
                    className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    Instalar no seu dispositivo
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {isIOS ? 'iPhone / iPad (Safari)' : 'Acesso rápido pela tela inicial'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Fechar instruções"
                className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3.5 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                <li className="flex items-start gap-3.5 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#0E6BA8]/10 text-[#0E6BA8] dark:text-[#2B95D6] shrink-0">
                    <IOSShareIcon className="w-4 h-4" />
                  </span>
                  <div className="pt-0.5 leading-relaxed">
                    <span className="font-semibold">1.</span> Toque no ícone{' '}
                    <strong className="font-semibold">Compartilhar</strong> na barra inferior do Safari.
                  </div>
                </li>

                <li className="flex items-start gap-3.5 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F46B1E]/10 text-[#F46B1E] shrink-0">
                    <PlusSquareIcon className="w-4 h-4" />
                  </span>
                  <div className="pt-0.5 leading-relaxed">
                    <span className="font-semibold">2.</span> Role a lista e selecione{' '}
                    <strong className="font-semibold">&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                  </div>
                </li>

                <li className="flex items-start gap-3.5 p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B]">
                  <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#16A34A]/10 text-[#16A34A] shrink-0">
                    <CheckIcon className="w-4 h-4" />
                  </span>
                  <div className="pt-0.5 leading-relaxed">
                    <span className="font-semibold">3.</span> Toque em{' '}
                    <strong className="font-semibold">&ldquo;Adicionar&rdquo;</strong> no canto superior direito.
                  </div>
                </li>
              </ol>
            ) : (
              <div className="mt-5 space-y-3 text-sm text-[#475569] dark:text-[#94A3B8]">
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  Para instalar o aplicativo da NowTech Solar:
                </p>
                <ol className="space-y-2.5">
                  <li className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]">
                    <strong className="font-semibold">Android (Chrome):</strong> toque no menu{' '}
                    <span className="font-mono font-semibold">⋮</span> no canto superior direito e escolha{' '}
                    <strong className="font-semibold">&ldquo;Instalar aplicativo&rdquo;</strong> ou{' '}
                    <strong className="font-semibold">&ldquo;Adicionar à tela inicial&rdquo;</strong>.
                  </li>
                  <li className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9]">
                    <strong className="font-semibold">Computador (Chrome / Edge):</strong> clique no ícone de instalação na barra de endereços.
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="motion-btn mt-5 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#F46B1E] text-white text-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F46B1E]"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
