import { useState, type FormEvent } from 'react';
import { changeOwnPassword, translateFirebaseError } from '../lib/firebase';
import { AlertIcon, CheckIcon, CloseIcon, EyeIcon, EyeOffIcon } from './Icons';

interface ChangePasswordModalProps {
  onClose: () => void;
}

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!currentPassword) {
      setError('Digite sua senha atual para confirmar sua identidade.');
      return;
    }
    if (newPassword.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('A confirmação da nova senha não confere.');
      return;
    }
    if (currentPassword === newPassword) {
      setError('A nova senha precisa ser diferente da senha atual.');
      return;
    }

    setSubmitting(true);
    try {
      await changeOwnPassword(currentPassword, newPassword);
      setSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="motion-fade-up surface-card w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl px-6 pt-6 sm:px-7 sm:pt-7 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="change-password-title"
              className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Alterar minha senha
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#475569] dark:text-slate-400">
              Troque a senha inicial fornecida pela Central por uma senha pessoal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="mt-5 space-y-4">
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/90 dark:bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"
            >
              <CheckIcon className="w-5 h-5 shrink-0 mt-0.5" />
              <span>Senha atualizada com sucesso. Use a nova senha no próximo acesso.</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="motion-btn w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0E6BA8] to-[#0B5A8E] hover:brightness-110 text-white text-sm font-semibold cursor-pointer"
            >
              Concluir
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-red-200/90 dark:border-red-500/25 bg-red-50/90 dark:bg-red-500/10 p-3.5 text-sm text-red-700 dark:text-red-300"
              >
                <AlertIcon className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="cp-current"
                className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Senha atual
              </label>
              <div className="relative">
                <input
                  id="cp-current"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Digite sua senha atual"
                  className="w-full min-h-[46px] pl-3.5 pr-12 py-2 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.09] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((p) => !p)}
                  aria-label={showCurrent ? 'Ocultar senha atual' : 'Mostrar senha atual'}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200 cursor-pointer"
                >
                  {showCurrent ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="cp-new"
                className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Nova senha (mínimo 6 caracteres)
              </label>
              <div className="relative">
                <input
                  id="cp-new"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Crie uma nova senha"
                  className="w-full min-h-[46px] pl-3.5 pr-12 py-2 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.09] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  aria-label={showNew ? 'Ocultar nova senha' : 'Mostrar nova senha'}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200 cursor-pointer"
                >
                  {showNew ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="cp-confirm"
                className="block text-sm font-medium text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Confirmar nova senha
              </label>
              <input
                id="cp-confirm"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full min-h-[46px] px-3.5 py-2 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.09] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2 mb-2">
              <button
                type="button"
                onClick={onClose}
                className="motion-btn flex-1 min-h-[46px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.09] text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="motion-btn box-border flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-orange-500/20 text-center cursor-pointer"
              >
                {submitting ? 'Salvando...' : 'Salvar nova senha'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
