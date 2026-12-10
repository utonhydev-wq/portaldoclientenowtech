import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const BANNER_DISMISSED_SESSION_KEY = 'nowtech_pwa_banner_dismissed';

interface PWAStoreState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isIOSSafari: boolean;
  isInAppBrowser: boolean;
  isOnline: boolean;
  isGuideOpen: boolean;
  isBannerDismissed: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMedia = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const androidAppReferrer =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return standaloneMedia || iosStandalone || androidAppReferrer;
}

function detectEnvironment() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isMobile: false,
      isIOSSafari: false,
      isInAppBrowser: false,
    };
  }

  const ua = navigator.userAgent || '';
  const uaLower = ua.toLowerCase();

  const isIOS =
    /iphone|ipad|ipod/.test(uaLower) ||
    (uaLower.includes('mac') && typeof document !== 'undefined' && 'ontouchend' in document);
  const isAndroid = /android/.test(uaLower);
  const isMobile = isIOS || isAndroid;

  const isInAppBrowser =
    /whatsapp|instagram|fban|fbav|fb_iab|line\/|micromessenger|tiktok|snapchat|linkedinapp|\bwv\b/.test(
      uaLower
    );

  // On iOS, Safari has "Safari" without CriOS (Chrome), FxiOS (Firefox), EdgiOS (Edge), OPiOS (Opera), GSA (Google App), or in-app webviews
  const isOtherIOSBrowser = /crios|fxios|edgios|opios|gsa|duckduckgo|brave|focus/.test(uaLower);
  const isIOSSafari = isIOS && /safari/.test(uaLower) && !isOtherIOSBrowser && !isInAppBrowser;

  return {
    isIOS,
    isAndroid,
    isMobile,
    isIOSSafari,
    isInAppBrowser,
  };
}

function readSessionDismissed(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(BANNER_DISMISSED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

const initialEnv = detectEnvironment();

let storeState: PWAStoreState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  ...initialEnv,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isGuideOpen: false,
  isBannerDismissed: readSessionDismissed(),
};

const listeners = new Set<() => void>();
let globalListenersAttached = false;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function updateStore(partial: Partial<PWAStoreState>) {
  storeState = { ...storeState, ...partial };
  emitChange();
}

function attachGlobalListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;

  const syncStandalone = () => {
    const installed = detectStandalone();
    if (installed !== storeState.isInstalled) {
      updateStore({
        isInstalled: installed,
        ...(installed ? { isGuideOpen: false, deferredPrompt: null } : {}),
      });
    }
  };

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    updateStore({ deferredPrompt: event as BeforeInstallPromptEvent });
  });

  window.addEventListener('appinstalled', () => {
    updateStore({
      isInstalled: true,
      deferredPrompt: null,
      isGuideOpen: false,
    });
  });

  window.addEventListener('online', () => updateStore({ isOnline: true }));
  window.addEventListener('offline', () => updateStore({ isOnline: false }));

  const mq = window.matchMedia?.('(display-mode: standalone)');
  mq?.addEventListener?.('change', syncStandalone);

  // Run one immediate sync in case environment settled after module evaluation
  syncStandalone();
}

// Attach right away so early beforeinstallprompt events are never missed
attachGlobalListeners();

export function dismissPWAInstallBanner() {
  // Update React state FIRST so UI closes immediately even if Safari blocks storage
  updateStore({ isBannerDismissed: true, isGuideOpen: false });
  if (typeof document !== 'undefined') {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }
  try {
    sessionStorage.setItem(BANNER_DISMISSED_SESSION_KEY, '1');
  } catch {
    // Ignore storage restrictions in private browsing
  }
}

export function openPWAInstallGuide() {
  updateStore({ isGuideOpen: true });
}

export function closePWAInstallGuide() {
  // Close guide + banner immediately BEFORE any storage access
  updateStore({ isGuideOpen: false, isBannerDismissed: true });
  if (typeof document !== 'undefined') {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }
  try {
    sessionStorage.setItem(BANNER_DISMISSED_SESSION_KEY, '1');
  } catch {
    // Ignore storage restrictions in private browsing
  }
}

export async function triggerSmartPWAInstall(): Promise<'accepted' | 'dismissed' | 'guide'> {
  if (storeState.isInstalled) {
    return 'accepted';
  }

  // On Android / Desktop Chrome & Edge: trigger native install prompt immediately when available
  if (storeState.deferredPrompt && !storeState.isIOS) {
    try {
      await storeState.deferredPrompt.prompt();
      const { outcome } = await storeState.deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        updateStore({
          isInstalled: true,
          deferredPrompt: null,
          isGuideOpen: false,
        });
        return 'accepted';
      }
      // Browser clears single-use prompt after userChoice
      updateStore({ deferredPrompt: null });
      return 'dismissed';
    } catch {
      updateStore({ deferredPrompt: null, isGuideOpen: true });
      return 'guide';
    }
  }

  // iOS Safari, iOS non-Safari, Android in-app browsers (WhatsApp/Instagram), or browsers without prompt support
  updateStore({ isGuideOpen: true });
  return 'guide';
}

export function usePWAInstall() {
  const [state, setState] = useState<PWAStoreState>(storeState);

  useEffect(() => {
    attachGlobalListeners();
    const listener = () => setState(storeState);
    listeners.add(listener);
    // Sync latest snapshot in case state changed before effect ran
    setState(storeState);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const triggerNativeInstall = useCallback(async () => {
    return triggerSmartPWAInstall();
  }, []);

  const dismissBanner = useCallback(() => {
    dismissPWAInstallBanner();
  }, []);

  const openGuide = useCallback(() => {
    openPWAInstallGuide();
  }, []);

  const closeGuide = useCallback(() => {
    closePWAInstallGuide();
  }, []);

  return {
    canPromptNative: Boolean(state.deferredPrompt),
    isInstalled: state.isInstalled,
    isIOS: state.isIOS,
    isAndroid: state.isAndroid,
    isMobile: state.isMobile,
    isIOSSafari: state.isIOSSafari,
    isInAppBrowser: state.isInAppBrowser,
    isOnline: state.isOnline,
    isGuideOpen: state.isGuideOpen,
    isBannerDismissed: state.isBannerDismissed,
    triggerNativeInstall,
    dismissBanner,
    openGuide,
    closeGuide,
  };
}

