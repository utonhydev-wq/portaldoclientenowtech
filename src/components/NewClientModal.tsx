import { useState, type FormEvent } from 'react';
import {
  type ClientProfile,
  type NewClientFormData,
  getTodayIsoDate,
} from '../types/solar';
import {
  createClientWithSecondaryAuth,
  translateFirebaseError,
} from '../lib/firebase';
import {
  buildClientDirectWhatsAppUrl,
  buildCredentialsWhatsAppMessage,
  generateSecurePassword,
  maskCPF,
  maskPhoneBR,
} from '../utils/formatters';
import {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyIcon,
  WhatsAppIcon,
} from './Icons';

interface NewClientModalProps {
  onClose: () => void;
  onCreated: (client: ClientProfile) => void;
}

interface CreatedCredentials {
  nome: string;
  email: string;
  senha: string;
  telefone: string;
}

const initialForm = (): NewClientFormData => ({
  email: '',
  senha: generateSecurePassword(10),
  nome: '',
  cpf: '',
  dataNascimento: '',
  telefone: '',
  localInstalacao: '',
  contaContrato: '',
  potenciaKit: '',
  dataFechamento: getTodayIsoDate(),
  observacoesInternas: '',
});

export function NewClientModal({ onClose, onCreated }: NewClientModalProps) {
  const [form, setForm] = useState<NewClientFormData>(initialForm);
  const [showPassword, setShowPassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdInfo, setCreatedInfo] = useState<CreatedCredentials | null>(null);
  const [copied, setCopied] = useState(false);

  const updateField = <K extends keyof NewClientFormData>(
    key: K,
    value: NewClientFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleGeneratePassword = () => {
    updateField('senha', generateSecurePassword(10));
    setShowPassword(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!form.nome.trim()) {
      setError('Informe o nome completo do cliente.');
      return;
    }
    if (!form.email.trim()) {
      setError('Informe o e-mail de acesso do cliente.');
      return;
    }
    if (form.senha.length < 6) {
      setError('A senha precisa ter no mínimo 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createClientWithSecondaryAuth(form);
      onCreated(created);
      setCreatedInfo({
        nome: form.nome.trim(),
        email: form.email.trim().toLowerCase(),
        senha: form.senha,
        telefone: form.telefone.trim(),
      });
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const portalUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://portal.nowtechsolar.com.br';

  const whatsappMessage = createdInfo
    ? buildCredentialsWhatsAppMessage({
        nome: createdInfo.nome,
        email: createdInfo.email,
        senha: createdInfo.senha,
        portalUrl,
      })
    : '';

  const directWhatsAppHref = createdInfo
    ? buildClientDirectWhatsAppUrl(createdInfo.telefone, whatsappMessage)
    : null;

  const handleCopyCredentials = async () => {
    if (!whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy via temporary textarea
      const el = document.createElement('textarea');
      el.value = whatsappMessage;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-client-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1220]/70 p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="motion-fade-up w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="new-client-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {createdInfo ? 'Cliente cadastrado com sucesso' : 'Cadastrar Novo Cliente'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
              {createdInfo
                ? 'A conta foi criada mantendo sua sessão administrativa ativa.'
                : 'Cria o login de acesso no Portal e inicia o acompanhamento das 5 etapas.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mr-2 rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {createdInfo ? (
          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 safe-pb">
            <div className="rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 p-4 flex items-start gap-3">
              <span className="w-8 h-8 rounded-full bg-[#16A34A] text-white inline-flex items-center justify-center shrink-0">
                <CheckIcon className="w-5 h-5" />
              </span>
              <div className="text-sm">
                <p className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  Acesso liberado para {createdInfo.nome}
                </p>
                <p className="mt-0.5 text-[#0F172A] dark:text-[#F1F5F9]">
                  Envie os dados abaixo para o cliente acompanhar o projeto pelo celular ou computador.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] p-4 space-y-2.5 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[#475569] dark:text-[#94A3B8]">Link do Portal</span>
                <span className="font-mono text-xs sm:text-sm font-medium text-[#0E6BA8] dark:text-[#2B95D6] break-all">
                  {portalUrl}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <span className="text-[#475569] dark:text-[#94A3B8]">Login (E-mail)</span>
                <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {createdInfo.email}
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <span className="text-[#475569] dark:text-[#94A3B8]">Senha</span>
                <span className="font-mono font-semibold text-[#F46B1E]">
                  {createdInfo.senha}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Mensagem pronta para WhatsApp
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] p-3.5 text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                {whatsappMessage}
              </pre>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="motion-btn box-border overflow-hidden flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0E6BA8] hover:bg-[#0B5A8E] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {copied ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
                <span>{copied ? 'Mensagem copiada!' : 'Copiar acesso para WhatsApp'}</span>
              </button>

              {directWhatsAppHref && (
                <a
                  href={directWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="motion-btn box-border overflow-hidden flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                  <span>Enviar no WhatsApp</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="motion-btn w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] text-sm font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              Concluir e voltar ao painel
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-sm text-red-700 dark:text-red-300"
                >
                  <AlertIcon className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Credentials Section */}
              <fieldset className="space-y-4">
                <legend className="font-display text-sm font-bold text-[#0E6BA8] dark:text-[#2B95D6] pb-2 border-b border-[#E2E8F0] dark:border-[#1E293B] w-full">
                  Credenciais de acesso ao portal
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="nc-email"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      E-mail de login *
                    </label>
                    <input
                      id="nc-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="cliente@email.com"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="nc-password"
                        className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        Senha inicial *
                      </label>
                      <button
                        type="button"
                        onClick={handleGeneratePassword}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#F46B1E] hover:underline cursor-pointer"
                      >
                        <KeyIcon className="w-3.5 h-3.5" />
                        <span>Gerar senha segura</span>
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="nc-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={form.senha}
                        onChange={(e) => updateField('senha', e.target.value)}
                        className="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[42px] min-w-[42px] text-[#475569] dark:text-[#94A3B8] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOffIcon className="w-4 h-4" />
                        ) : (
                          <EyeIcon className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </fieldset>

              {/* Client Profile Section */}
              <fieldset className="space-y-4">
                <legend className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#1E293B] w-full">
                  Dados cadastrais e projeto solar
                </legend>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="nc-nome"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Nome completo *
                    </label>
                    <input
                      id="nc-nome"
                      type="text"
                      required
                      value={form.nome}
                      onChange={(e) => updateField('nome', e.target.value)}
                      placeholder="Nome completo do cliente"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nc-cpf"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      CPF
                    </label>
                    <input
                      id="nc-cpf"
                      type="text"
                      inputMode="numeric"
                      value={form.cpf}
                      onChange={(e) => updateField('cpf', maskCPF(e.target.value))}
                      placeholder="000.000.000-00"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nc-nasc"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Data de nascimento
                    </label>
                    <input
                      id="nc-nasc"
                      type="date"
                      value={form.dataNascimento}
                      onChange={(e) => updateField('dataNascimento', e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nc-telefone"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Telefone / WhatsApp
                    </label>
                    <input
                      id="nc-telefone"
                      type="tel"
                      inputMode="tel"
                      value={form.telefone}
                      onChange={(e) => updateField('telefone', maskPhoneBR(e.target.value))}
                      placeholder="(81) 99999-9999"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nc-contrato"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Conta Contrato (Neoenergia/Celpe)
                    </label>
                    <input
                      id="nc-contrato"
                      type="text"
                      value={form.contaContrato}
                      onChange={(e) => updateField('contaContrato', e.target.value)}
                      placeholder="Ex: 7012345678"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="nc-endereco"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Endereço / Local da instalação
                    </label>
                    <input
                      id="nc-endereco"
                      type="text"
                      value={form.localInstalacao}
                      onChange={(e) => updateField('localInstalacao', e.target.value)}
                      placeholder="Rua, número, bairro e cidade"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nc-potencia"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Potência / Kit (kWp)
                    </label>
                    <input
                      id="nc-potencia"
                      type="text"
                      value={form.potenciaKit}
                      onChange={(e) => updateField('potenciaKit', e.target.value)}
                      placeholder="Ex: 6,6 kWp (12 módulos 550W)"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nc-fechamento"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Data de fechamento do contrato
                    </label>
                    <input
                      id="nc-fechamento"
                      type="date"
                      value={form.dataFechamento}
                      onChange={(e) => updateField('dataFechamento', e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="nc-obs"
                      className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                    >
                      Observações internas (visíveis apenas para a Central)
                    </label>
                    <textarea
                      id="nc-obs"
                      rows={3}
                      value={form.observacoesInternas}
                      onChange={(e) => updateField('observacoesInternas', e.target.value)}
                      placeholder="Detalhes técnicos do telhado, padrão de entrada ou combinação com o cliente..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                    />
                  </div>
                </div>
              </fieldset>
            </div>

            {/* Footer */}
            <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 shrink-0 safe-pb">
              <button
                type="button"
                onClick={onClose}
                className="motion-btn min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-sm font-medium text-[#475569] dark:text-[#94A3B8] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="motion-btn box-border overflow-hidden min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F46B1E] hover:bg-[#DC5912] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                {submitting ? 'Cadastrando cliente...' : 'Criar acesso e salvar cliente'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
