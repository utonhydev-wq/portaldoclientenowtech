import { useCallback, useEffect, useState } from 'react';
import { type User } from 'firebase/auth';
import {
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

    const unsubscribeProfile = subscribeUserProfile(
      authUser.uid,
      (userDoc) => {
        setLoadingProfile(false);
        if (!userDoc) {
          setProfile(null);
          setAuthError(
            'Seu usuário autenticou no Firebase, mas não possui perfil cadastrado em users/{uid}. Solicite à Central NowTech ou consulte o README.md para configurar o administrador.'
          );
          void logoutCurrentUser().catch(() => undefined);
          return;
        }
        setProfile(userDoc);
      },
      (err) => {
        setLoadingProfile(false);
        setProfile(null);
        setAuthError(translateFirebaseError(err));
        void logoutCurrentUser().catch(() => undefined);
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
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1220] px-4">
        <BrandLogo size="lg" centered />
        <p className="mt-5 text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
          Carregando Portal NowTech Solar...
        </p>
      </div>
    );
  }

  if (!authUser || !profile) {
    return (
      <LoginScreen
        isDark={isDark}
        onToggleTheme={toggleTheme}
        externalError={authError}
      />
    );
  }

  if (profile.role === 'admin') {
    return (
      <AdminDashboard
        adminProfile={profile}
        isDark={isDark}
        isOnline={isOnline}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <ClientPortal
      profile={profile}
      isDark={isDark}
      isOnline={isOnline}
      onToggleTheme={toggleTheme}
      onLogout={handleLogout}
    />
  );
}
