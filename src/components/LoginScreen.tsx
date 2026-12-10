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
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Header */}
      <header className="w-full border-b border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Brand overview column (desktop) */}
          <section className="hidden lg:flex lg:col-span-6 flex-col justify-center pr-4">
            <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] leading-tight [text-wrap:balance]">
              Acompanhe cada etapa do seu sistema de energia solar com transparência.
            </h1>
            <p className="mt-4 text-base text-[#475569] dark:text-[#94A3B8] leading-relaxed max-w-lg">
              Da vistoria técnica inicial até a geração ativa de créditos junto à Neoenergia (Celpe), todas as atualizações do seu projeto reunidas em um só lugar.
            </p>

            <ol className="mt-8 space-y-3 border-t border-[#E2E8F0] dark:border-[#1E293B] pt-6">
              {STAGE_DEFINITIONS.map((stage) => (
                <li key={stage.id} className="flex items-baseline gap-3.5 text-sm">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#0E6BA8] dark:text-[#2B95D6] w-5 shrink-0">
                    0{stage.ordem}
                  </span>
                  <div>
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {stage.titulo}
                    </span>
                    {stage.prazoDestaque && (
                      <span className="text-[#475569] dark:text-[#94A3B8]">
                        {' '}
                        · {stage.prazoDestaque}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Authentication card */}
          <section className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">
            <div className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-6 sm:p-8">
              <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                <BrandLogo size="lg" className="lg:hidden mb-5" />
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  {mode === 'login' ? 'Acessar Portal' : 'Recuperar Senha'}
                </h2>
                <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A3B8]">
                  {mode === 'login'
                    ? 'Entre com o e-mail e a senha fornecidos pela NowTech Energia Solar.'
                    : 'Informe seu e-mail cadastrado para receber as instruções de redefinição.'}
                </p>
              </div>

              {!isFirebaseConfigured && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-3 rounded-xl border border-[#D97706]/35 bg-[#D97706]/10 p-3.5 text-xs sm:text-sm text-[#92400E] dark:text-[#FCD34D]"
                >
                  <AlertIcon className="w-5 h-5 shrink-0 mt-0.5 text-[#D97706]" />
                  <div className="leading-relaxed">
                    <strong className="font-semibold block">Firebase ainda não configurado</strong>
                    Adicione as variáveis <span className="font-mono">VITE_FIREBASE_*</span> na Vercel ou no arquivo <span className="font-mono">.env</span> conforme o <span className="font-mono">README.md</span>.
                  </div>
                </div>
              )}

              {displayedError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-sm text-red-700 dark:text-red-300"
                >
                  <AlertIcon className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{displayedError}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="mt-5 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 p-3.5 text-sm text-[#15803D] dark:text-[#4ADE80]"
                >
                  {successMessage}
                </div>
              )}

              {mode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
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
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8] dark:focus:border-[#2B95D6] focus:ring-2 focus:ring-[#0E6BA8]/20"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="login-password"
                        className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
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
                        className="text-xs font-medium text-[#0E6BA8] dark:text-[#2B95D6] hover:underline py-1 cursor-pointer"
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
                        className="w-full min-h-[46px] pl-3.5 pr-12 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8] dark:focus:border-[#2B95D6] focus:ring-2 focus:ring-[#0E6BA8]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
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
                    className="motion-btn box-border overflow-hidden w-full min-h-[48px] mt-2 px-5 py-3 rounded-xl bg-[#F46B1E] hover:bg-[#DC5912] disabled:opacity-60 text-white font-semibold text-base sm:text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F46B1E]"
                  >
                    {submitting ? 'Entrando...' : 'Entrar no Portal'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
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
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8] dark:focus:border-[#2B95D6] focus:ring-2 focus:ring-[#0E6BA8]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="motion-btn box-border overflow-hidden w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0E6BA8] hover:bg-[#0B5A8E] disabled:opacity-60 text-white font-semibold text-base sm:text-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8]"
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
                    className="motion-btn w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                  >
                    Voltar para o login
                  </button>
                </form>
              )}

              <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Dúvidas com seu acesso?
                </span>
                <a
                  href={supportHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#16A34A] hover:underline min-h-[36px]"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>Central NowTech · {NOWTECH_WHATSAPP_DISPLAY}</span>
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full py-4 px-4 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
        NowTech Energia Solar · Portal do Cliente e Central de Acompanhamento
      </footer>
    </div>
  );
}
