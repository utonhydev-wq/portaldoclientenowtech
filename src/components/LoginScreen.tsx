import { useState, type FormEvent } from 'react';
import {
  isFirebaseConfigured,
  loginWithEmail,
  requestPasswordReset,
  translateFirebaseError,
} from '../lib/firebase';
import {
  NOWTECH_WHATSAPP_DISPLAY,
  NOWTECH_WHATSAPP_NUMBER,
  STAGE_DEFINITIONS,
} from '../types/solar';
import { AmbientBackdrop } from './AmbientBackdrop';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from './ThemeToggle';
import { AlertIcon, EyeIcon, EyeOffIcon, WhatsAppIcon } from './Icons';

interface LoginScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  externalError?: string | null;
}

export function LoginScreen({
  isDark,
  onToggleTheme,
  externalError,
}: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const displayedError = errorMessage || externalError;

  const handleLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Informe seu e-mail e sua senha para continuar.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setErrorMessage(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim()) {
      setErrorMessage('Digite o e-mail cadastrado para receber o link de redefinição.');
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSuccessMessage(
        'Enviamos um link de redefinição de senha para o seu e-mail. Verifique também a caixa de spam.'
      );
    } catch (err) {
      setErrorMessage(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const supportHref = `https://wa.me/${NOWTECH_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    'Olá, equipe NowTech Solar! Preciso de ajuda para acessar o Portal do Cliente.'
  )}`;

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#090E1A] text-[#0F172A] dark:text-[#F1F5F9] overflow-x-clip transition-colors duration-200 ease-out">
      <AmbientBackdrop />

      {/* Quiet Chrome Sticky Header (lightweight translucent surface for 60fps iOS scroll) */}
      <header className="sticky top-0 z-30 w-full safe-header-pt bg-white/95 dark:bg-[#0B1120]/95 border-b border-slate-200/70 dark:border-white/[0.06] transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-2.5">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Brand overview column (desktop) */}
          <section className="hidden lg:flex lg:col-span-6 flex-col justify-center pr-2 motion-fade-up">
            <h1 className="font-display text-4xl xl:text-[2.75rem] font-extrabold tracking-[-0.025em] text-[#0F172A] dark:text-[#F1F5F9] leading-[1.12] [text-wrap:balance]">
              Acompanhe cada etapa do seu sistema de energia solar com{' '}
              <span className="bg-gradient-to-r from-[#F46B1E] via-orange-500 to-[#2B95D6] dark:from-orange-400 dark:via-[#F97316] dark:to-sky-400 bg-clip-text text-transparent">
                transparência.
              </span>
            </h1>

            <p className="mt-5 text-[15px] xl:text-base text-[#475569] dark:text-slate-400 leading-relaxed max-w-lg">
              Da vistoria técnica inicial até a geração ativa de créditos junto à Neoenergia (Celpe), todas as atualizações do seu projeto reunidas em um só lugar.
            </p>

            {/* Connected vertical 01-05 timeline */}
            <ol className="mt-10 space-y-0">
              {STAGE_DEFINITIONS.map((stage, index) => {
                const isLast = index === STAGE_DEFINITIONS.length - 1;
                return (
                  <li key={stage.id} className="relative flex gap-4">
                    <div className="flex flex-col items-center shrink-0">
                      <span className="w-8 h-8 rounded-xl inline-flex items-center justify-center font-mono text-xs font-semibold tabular-nums bg-white dark:bg-[#111827] text-[#0E6BA8] dark:text-sky-400 border border-slate-200/80 dark:border-white/[0.08] shadow-xs dark:ring-1 dark:ring-inset dark:ring-white/[0.04]">
                        0{stage.ordem}
                      </span>
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="w-px flex-1 min-h-[24px] my-1.5 bg-gradient-to-b from-slate-300/90 to-slate-200/50 dark:from-white/[0.14] dark:to-white/[0.04]"
                        />
                      )}
                    </div>

                    <div className={`${isLast ? 'pb-0' : 'pb-5'} pt-1 min-w-0`}>
                      <p className="font-display text-sm font-semibold text-[#0F172A] dark:text-slate-100 leading-snug">
                        {stage.titulo}
                      </p>
                      {stage.prazoDestaque && (
                        <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
                          {stage.prazoDestaque}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Authentication card */}
          <section className="lg:col-span-6 w-full max-w-[440px] mx-auto lg:ml-auto lg:mr-0 motion-fade-up">
            <div className="surface-card rounded-3xl p-6 sm:p-9 transition-colors duration-200">
              <div className="flex flex-col items-center text-center">
                <BrandLogo size="lg" centered className="mb-6" />
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  {mode === 'login' ? 'Acessar Portal' : 'Recuperar Senha'}
                </h2>
                <p className="mt-2 text-sm text-[#475569] dark:text-slate-400 leading-relaxed max-w-xs">
                  {mode === 'login'
                    ? 'Entre com o e-mail e a senha fornecidos pela NowTech Energia Solar.'
                    : 'Informe seu e-mail cadastrado para receber as instruções de redefinição.'}
                </p>
              </div>

              {!isFirebaseConfigured && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-300"
                >
                  <AlertIcon className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
                  <div className="leading-relaxed">
                    <strong className="font-semibold block">Firebase ainda não configurado</strong>
                    Adicione as variáveis <span className="font-mono">VITE_FIREBASE_*</span> na Vercel ou no arquivo <span className="font-mono">.env</span> conforme o <span className="font-mono">README.md</span>.
                  </div>
                </div>
              )}

              {displayedError && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200/90 dark:border-red-500/25 bg-red-50/90 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
                >
                  <AlertIcon className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{displayedError}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-50/90 dark:bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"
                >
                  {successMessage}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="mt-7 space-y-5" noValidate>
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      E-mail de acesso
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seuemail@exemplo.com"
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.09] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 ease-out focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-medium text-[#0F172A] dark:text-slate-200"
                      >
                        Senha
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setErrorMessage(null);
                          setSuccessMessage(null);
                        }}
                        className="inline-flex items-center min-h-[44px] px-1 text-xs font-medium text-[#0E6BA8] dark:text-sky-400 hover:text-[#0B5A8E] dark:hover:text-sky-300 transition-colors duration-200 cursor-pointer"
                      >
                        Esqueci minha senha
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Digite sua senha"
                        className="w-full min-h-[48px] pl-4 pr-12 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.09] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 ease-out focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200 transition-colors duration-200 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOffIcon className="w-5 h-5" />
                        ) : (
                          <EyeIcon className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="motion-btn box-border w-full min-h-[50px] mt-1 px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 disabled:opacity-60 text-white font-semibold text-base sm:text-sm shadow-lg shadow-orange-500/25 dark:shadow-orange-950/50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                  >
                    {submitting ? 'Entrando...' : 'Entrar no Portal'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetSubmit} className="mt-7 space-y-5" noValidate>
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
                    >
                      E-mail cadastrado
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seuemail@exemplo.com"
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.09] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 ease-out focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="motion-btn box-border w-full min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#0E6BA8] to-[#0B5A8E] hover:brightness-110 disabled:opacity-60 text-white font-semibold text-base sm:text-sm shadow-lg shadow-sky-600/20 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8]"
                  >
                    {submitting ? 'Enviando link...' : 'Enviar link de recuperação'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMessage(null);
                      setSuccessMessage(null);
                    }}
                    className="motion-btn w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-[#475569] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-white/[0.04] cursor-pointer"
                  >
                    Voltar para o login
                  </button>
                </form>
              )}

              {/* Discreet aligned WhatsApp support block */}
              <div className="mt-7 pt-5 border-t border-slate-200/70 dark:border-white/[0.06]">
                <a
                  href={supportHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="motion-btn group flex items-center justify-between gap-3 min-h-[56px] rounded-2xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] hover:border-emerald-500/35 dark:hover:border-emerald-400/30 px-4 py-3"
                >
                  <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-[#475569] dark:text-slate-400">
                      Dúvidas com seu acesso?
                    </span>
                    <span className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mt-0.5 tabular-nums">
                      Central NowTech · {NOWTECH_WHATSAPP_DISPLAY}
                    </span>
                  </div>
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors duration-200 shrink-0">
                    <WhatsAppIcon className="w-4 h-4" />
                  </span>
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="relative z-10 w-full pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] px-4 text-center text-xs text-slate-500 dark:text-slate-500">
        NowTech Energia Solar · Portal do Cliente e Central de Acompanhamento
      </footer>
    </div>
  );
}

