import { useCallback, useEffect, useState } from 'react';
import { signOut, type User } from 'firebase/auth';
import {
  auth,
  logoutCurrentUser,
  subscribeAuthState,
  subscribeUserProfile,
  translateFirebaseError,
} from './lib/firebase';

import { type ClientProfile } from './types/solar';
import { useTheme } from './hooks/useTheme';
import { usePWAInstall } from './hooks/usePWAInstall';
import { LoginScreen } from './components/LoginScreen';
import { ClientPortal } from './components/ClientPortal';
import { AdminDashboard } from './components/AdminDashboard';
import { BrandLogo } from './components/BrandLogo';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';

const INACTIVE_ACCESS_MESSAGE =
  'Este acesso foi desativado ou não possui cadastro ativo. Entre em contato com a Central NowTech.';

function formatCleanLoginError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'permission-denied') {
    return INACTIVE_ACCESS_MESSAGE;
  }

  const translated = translateFirebaseError(err);
  if (/users\/\{uid\}|firebase|firestore|readme\.md/i.test(translated)) {
    return INACTIVE_ACCESS_MESSAGE;
  }

  return translated;
}

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const { isOnline } = usePWAInstall();

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribeAuth = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setLoadingProfile(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Real-time onSnapshot subscription to users/{uid}
  useEffect(() => {
    if (!authUser) return;

    setLoadingProfile(true);
    setAuthError(null);

    const forceSignOut = async () => {
      try {
        if (auth) {
          await signOut(auth);
        } else {
          await logoutCurrentUser();
        }
      } catch {
        // Ignore sign-out errors during cleanup
      }
    };

    const unsubscribeProfile = subscribeUserProfile(
      authUser.uid,
      (userDoc) => {
        setLoadingProfile(false);
        if (!userDoc) {
          setProfile(null);
          setAuthError(INACTIVE_ACCESS_MESSAGE);
          void forceSignOut();
          return;
        }
        setProfile(userDoc);
      },
      (err) => {
        setLoadingProfile(false);
        setProfile(null);
        setAuthError(formatCleanLoginError(err));
        void forceSignOut();
      }
    );

    return () => unsubscribeProfile();
  }, [authUser]);

  const handleLogout = useCallback(async () => {
    setAuthError(null);
    await logoutCurrentUser();
    setProfile(null);
  }, []);

  if (!authReady || loadingProfile) {
    return (
      <div className="relative min-h-[100dvh] flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#090E1A] px-4">
        <AmbientBackdrop />
        <div className="relative z-10 flex flex-col items-center">
          <BrandLogo size="lg" centered />
          <p className="mt-5 text-sm font-medium text-[#475569] dark:text-slate-400">
            Carregando Portal NowTech Solar...
          </p>
        </div>
      </div>
    );
  }

  if (!authUser || !profile) {
    return (
      <>
        <LoginScreen
          isDark={isDark}
          onToggleTheme={toggleTheme}
          externalError={authError}
        />
        <PWAInstallPrompt />
      </>
    );
  }

  if (profile.role === 'admin') {
    return (
      <>
        <AdminDashboard
          adminProfile={profile}
          isDark={isDark}
          isOnline={isOnline}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
        />
        <PWAInstallPrompt />
      </>
    );
  }

  return (
    <>
      <ClientPortal
        profile={profile}
        isDark={isDark}
        isOnline={isOnline}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
      />
      <PWAInstallPrompt />
    </>
  );
}

