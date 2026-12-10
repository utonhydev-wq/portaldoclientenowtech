import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BrandLogo } from './BrandLogo';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadAppIcon,
  IOSShareIcon,
  MoreVerticalIcon,
  PlusSquareIcon,
  SafariCompassIcon,
} from './Icons';

export function PWAInstallPrompt() {
  const {
    isInstalled,
    isIOS,
    isAndroid,
    isMobile,
    isIOSSafari,
    isInAppBrowser,
    isGuideOpen,
    isBannerDismissed,
    triggerNativeInstall,
    dismissBanner,
    closeGuide,
  } = usePWAInstall();

  const [bannerReady, setBannerReady] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Subtle reveal delay so the bottom-sheet slides in gracefully after first paint
  useEffect(() => {
    if (!isMobile || isInstalled || isBannerDismissed) {
      setBannerReady(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setBannerReady(true);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [isMobile, isInstalled, isBannerDismissed]);

  // Close visual guide on Escape
  useEffect(() => {
    if (!isGuideOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeGuide();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGuideOpen, closeGuide]);

  // Never show anything when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const outcome = await triggerNativeInstall();
    if (outcome === 'dismissed') {
      dismissBanner();
    }
  };

  const handleCopyCurrentUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      // Fallback ignored gracefully if clipboard API is restricted
    }
  };

  const showFloatingBanner =
    isMobile && bannerReady && !isBannerDismissed && !isGuideOpen;

  return (
    <>
      {/* Automatic floating bottom-sheet banner for mobile visitors (Android & iOS) */}
      {showFloatingBanner && (
        <div
          role="region"
          aria-label="Instalar aplicativo NowTech Solar"
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4 pointer-events-none safe-pb"
        >
          <div className="pointer-events-auto motion-fade-up mx-auto w-full max-w-md rounded-3xl backdrop-blur-xl bg-white/92 dark:bg-[#111827]/92 border border-slate-200/85 dark:border-white/[0.1] shadow-[0_18px_50px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_22px_60px_-12px_rgba(0,0,0,0.68)] dark:ring-1 dark:ring-inset dark:ring-white/[0.06] p-4 sm:p-5">
            <div
              aria-hidden="true"
              className="w-9 h-1 rounded-full bg-slate-300/80 dark:bg-white/[0.14] mx-auto mb-3.5"
            />

            <div className="flex items-start gap-3.5">
              <div className="pt-0.5 shrink-0">
                <BrandLogo size="md" iconOnly />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                  Instale o App NowTech Solar
                </h2>
                <p className="mt-1 text-xs sm:text-[13px] text-[#475569] dark:text-slate-400 leading-relaxed">
                  Acompanhe sua energia solar direto da tela inicial com acesso rápido.
                </p>
              </div>

              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Fechar aviso de instalação"
                className="motion-btn inline-flex items-center justify-center min-h-[40px] min-w-[40px] -mt-1.5 -mr-1.5 rounded-xl text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleInstallClick}
                className="motion-btn flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 text-white text-sm font-semibold shadow-lg shadow-orange-500/25 dark:shadow-orange-950/50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                <DownloadAppIcon className="w-4 h-4 shrink-0" />
                <span>Baixar App agora</span>
              </button>

              <button
                type="button"
                onClick={dismissBanner}
                className="motion-btn inline-flex items-center justify-center min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-white/[0.03] text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visual installation guide modal (iOS Safari, iOS non-Safari, Android fallback, Desktop) */}
      {isGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#090E1A]/75 backdrop-blur-xs p-0 sm:p-4"
          onClick={closeGuide}
        >
          <div
            className="motion-fade-up surface-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="sm:hidden w-10 h-1 rounded-full bg-slate-300/80 dark:bg-white/[0.15] mx-auto mb-4"
            />

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandLogo size="md" iconOnly />
                <div>
                  <h2
                    id="pwa-guide-title"
                    className="font-display text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    Instale o App NowTech Solar
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    {isIOS
                      ? 'iPhone / iPad (Safari)'
                      : isAndroid
                        ? 'Android (Instalação rápida)'
                        : 'Acesso rápido pela tela inicial'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeGuide}
                aria-label="Fechar instruções de instalação"
                className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="mt-5 space-y-3">
                {!isIOSSafari && (
                  <div className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border border-amber-500/30 bg-amber-50/90 dark:bg-amber-500/10 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                    <div className="flex items-start gap-2.5">
                      <SafariCompassIcon className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <p className="leading-relaxed">
                        <strong className="font-semibold">
                          Abra este link no Safari para instalar o app no iPhone.
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCurrentUrl}
                      className="motion-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/90 dark:bg-[#111827]/90 border border-amber-500/30 text-[11px] font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {linkCopied ? (
                        <>
                          <CheckIcon className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon className="w-3.5 h-3.5" />
                          <span>Copiar link</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <ol className="space-y-3 text-sm text-[#0F172A] dark:text-slate-100">
                  <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/12 text-[#0E6BA8] dark:text-sky-400 shrink-0">
                      <IOSShareIcon className="w-4 h-4" />
                    </span>
                    <div className="pt-0.5 leading-relaxed">
                      <span className="font-semibold">1.</span> Toque no ícone de{' '}
                      <strong className="font-semibold">Compartilhar</strong> (quadrado com seta para cima) na barra inferior do Safari.
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400 shrink-0">
                      <PlusSquareIcon className="w-4 h-4" />
                    </span>
                    <div className="pt-0.5 leading-relaxed">
                      <span className="font-semibold">2.</span> Role para baixo e toque em{' '}
                      <strong className="font-semibold">&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckIcon className="w-4 h-4" />
                    </span>
                    <div className="pt-0.5 leading-relaxed">
                      <span className="font-semibold">3.</span> Toque em{' '}
                      <strong className="font-semibold">&ldquo;Adicionar&rdquo;</strong> no canto superior direito.
                    </div>
                  </li>
                </ol>
              </div>
            ) : isAndroid ? (
              <div className="mt-5 space-y-3">
                {isInAppBrowser && (
                  <div className="p-3.5 rounded-2xl border border-sky-500/25 bg-sky-50/80 dark:bg-sky-500/10 text-xs sm:text-sm text-[#0E6BA8] dark:text-sky-300 leading-relaxed">
                    Dica: se a opção de instalar não aparecer neste aplicativo, toque nos{' '}
                    <strong className="font-semibold">3 pontinhos (⋮)</strong> e escolha{' '}
                    <strong className="font-semibold">&ldquo;Abrir no Chrome&rdquo;</strong>.
                  </div>
                )}

                <ol className="space-y-3 text-sm text-[#0F172A] dark:text-slate-100">
                  <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/12 text-[#0E6BA8] dark:text-sky-400 shrink-0">
                      <MoreVerticalIcon className="w-4 h-4" />
                    </span>
                    <div className="pt-0.5 leading-relaxed">
                      <span className="font-semibold">1.</span> Toque nos{' '}
                      <strong className="font-semibold">3 pontinhos (⋮)</strong> no canto superior direito do navegador.
                    </div>
                  </li>

                  <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                    <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400 shrink-0">
                      <DownloadAppIcon className="w-4 h-4" />
                    </span>
                    <div className="pt-0.5 leading-relaxed">
                      <span className="font-semibold">2.</span> Toque em{' '}
                      <strong className="font-semibold">&ldquo;Instalar aplicativo&rdquo;</strong> ou{' '}
                      <strong className="font-semibold">&ldquo;Adicionar à tela inicial&rdquo;</strong>.
                    </div>
                  </li>
                </ol>
              </div>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-[#0F172A] dark:text-slate-100">
                <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                  <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-sky-500/12 text-[#0E6BA8] dark:text-sky-400 shrink-0">
                    <DownloadAppIcon className="w-4 h-4" />
                  </span>
                  <div className="pt-0.5 leading-relaxed">
                    <strong className="font-semibold">Chrome / Edge:</strong> clique no ícone de instalação na lateral direita da barra de endereços ou no menu <span className="font-mono font-semibold">⋮</span> →{' '}
                    <strong className="font-semibold">&ldquo;Instalar aplicativo&rdquo;</strong>.
                  </div>
                </li>

                <li className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07]">
                  <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400 shrink-0">
                    <IOSShareIcon className="w-4 h-4" />
                  </span>
                  <div className="pt-0.5 leading-relaxed">
                    <strong className="font-semibold">Safari (Mac):</strong> clique em{' '}
                    <strong className="font-semibold">Compartilhar</strong> →{' '}
                    <strong className="font-semibold">&ldquo;Adicionar ao Dock&rdquo;</strong>.
                  </div>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={closeGuide}
              className="motion-btn mt-5 w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 text-white text-sm font-semibold shadow-lg shadow-orange-500/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
