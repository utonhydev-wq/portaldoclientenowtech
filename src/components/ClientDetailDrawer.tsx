import { useEffect, useState } from 'react';
import {
  type ClientProfile,
  type ProjectStage,
  type StageStatus,
  STAGE_DEFINITIONS,
  advanceProjectStages,
  computeEtapaAtual,
  getCurrentStage,
  getEffectiveProtocol,
  getProjectProgressPercent,
  getTodayIsoDate,
  normalizeStages,
} from '../types/solar';
import {
  deleteClientRecord,
  fetchClientInternalNotes,
  requestPasswordReset,
  translateFirebaseError,
  updateClientRecord,
} from '../lib/firebase';
import {
  buildClientDirectWhatsAppUrl,
  formatDateBR,
  maskCPF,
  maskPhoneBR,
} from '../utils/formatters';
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  KeyIcon,
  WhatsAppIcon,
} from './Icons';

interface ClientDetailDrawerProps {
  client: ClientProfile;
  onClose: () => void;
  onSaved: (updated: ClientProfile) => void;
  onDeleted: (uid: string) => void;
}

export function ClientDetailDrawer({
  client,
  onClose,
  onSaved,
  onDeleted,
}: ClientDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<'etapas' | 'cadastro'>('etapas');
  const [nome, setNome] = useState(client.nome);
  const [cpf, setCpf] = useState(client.cpf);
  const [dataNascimento, setDataNascimento] = useState(client.dataNascimento);
  const [telefone, setTelefone] = useState(client.telefone);
  const [localInstalacao, setLocalInstalacao] = useState(client.localInstalacao);
  const [contaContrato, setContaContrato] = useState(client.contaContrato);
  const [potenciaKit, setPotenciaKit] = useState(client.potenciaKit);
  const [dataFechamento, setDataFechamento] = useState(client.dataFechamento);
  const [protocoloHomologacao, setProtocoloHomologacao] = useState(
    getEffectiveProtocol(client)
  );
  const [observacoesInternas, setObservacoesInternas] = useState(
    client.observacoesInternas || ''
  );
  const [etapas, setEtapas] = useState<ProjectStage[]>(() => normalizeStages(client.etapas));

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchClientInternalNotes(client.uid).then((note) => {
      if (active && note) {
        setObservacoesInternas(note);
      }
    });
    return () => {
      active = false;
    };
  }, [client.uid]);

  const progress = getProjectProgressPercent(etapas);
  const currentStage = getCurrentStage(etapas);
  const allCompleted = etapas.every((s) => s.status === 'concluido');

  const clientWhatsAppHref = buildClientDirectWhatsAppUrl(
    telefone,
    `Olá, ${nome.trim().split(/\s+/)[0] || nome}! Aqui é da Central NowTech Energia Solar entrando em contato sobre o seu projeto (Etapa atual: ${currentStage.titulo}).`
  );

  const updateStage = (
    index: number,
    patch: Partial<Pick<ProjectStage, 'status' | 'dataAtualizacao' | 'observacao'>>
  ) => {
    setEtapas((prev) =>
      prev.map((stage, i) => {
        if (i !== index) return stage;
        const nextStage = { ...stage, ...patch };
        if (
          patch.status &&
          patch.status !== 'pendente' &&
          !nextStage.dataAtualizacao
        ) {
          nextStage.dataAtualizacao = getTodayIsoDate();
        }
        return nextStage;
      })
    );
    setFeedback(null);
  };

  const handleQuickAdvance = () => {
    setEtapas((prev) => advanceProjectStages(prev));
    setFeedback('Etapa avançada no rascunho. Clique em "Salvar alterações" para atualizar o cliente em tempo real.');
  };

  const handleSave = async () => {
    setError(null);
    setFeedback(null);

    if (!nome.trim()) {
      setError('O nome do cliente não pode ficar vazio.');
      setActiveTab('cadastro');
      return;
    }

    setSaving(true);
    try {
      await updateClientRecord(client.uid, {
        nome,
        cpf,
        dataNascimento,
        telefone,
        localInstalacao,
        contaContrato,
        potenciaKit,
        dataFechamento,
        protocoloHomologacao,
        observacoesInternas,
        etapas,
      });

      const updatedEtapas = etapas.map((s) =>
        s.id === 'homologacao' ? { ...s, protocolo: protocoloHomologacao.trim() } : s
      );

      const updatedProfile: ClientProfile = {
        ...client,
        nome: nome.trim(),
        cpf: cpf.trim(),
        dataNascimento: dataNascimento.trim(),
        telefone: telefone.trim(),
        localInstalacao: localInstalacao.trim(),
        contaContrato: contaContrato.trim(),
        potenciaKit: potenciaKit.trim(),
        dataFechamento: dataFechamento.trim(),
        protocoloHomologacao: protocoloHomologacao.trim(),
        observacoesInternas: observacoesInternas.trim(),
        etapaAtual: computeEtapaAtual(updatedEtapas),
        etapas: updatedEtapas,
        updatedAt: new Date().toISOString(),
      };

      onSaved(updatedProfile);
      setFeedback('Alterações salvas e sincronizadas em tempo real no Portal do Cliente.');
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSendPasswordReset = async () => {
    if (!client.email) return;
    setSendingReset(true);
    setError(null);
    setFeedback(null);
    try {
      await requestPasswordReset(client.email);
      setFeedback(`Link de redefinição de senha enviado para ${client.email}.`);
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSendingReset(false);
    }
  };

  const handleDeleteClient = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteClientRecord(client.uid);
      onDeleted(client.uid);
    } catch (err) {
      setError(translateFirebaseError(err));
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-detail-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1220]/70"
      onClick={onClose}
    >
      <div
        className="motion-fade-up w-full max-w-2xl h-[100dvh] flex flex-col bg-white dark:bg-[#111C2E] border-l border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="client-detail-title"
              className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate"
            >
              {nome || client.nome}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] truncate">
              {client.email}
              {potenciaKit ? ` · ${potenciaKit}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {clientWhatsAppHref && (
              <a
                href={clientWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chamar cliente no WhatsApp"
                title="Chamar cliente no WhatsApp"
                className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel do cliente"
              className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress & Tabs Bar */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm">
              <span className="text-[#475569] dark:text-[#94A3B8]">Etapa atual: </span>
              <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {currentStage.ordem}. {currentStage.titulo}
              </strong>
            </div>
            <span className="font-mono text-sm font-bold tabular-nums text-[#F46B1E]">
              {progress}%
            </span>
          </div>

          <div className="h-2 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
            <div
              className="h-full w-full origin-left rounded-full transition-transform duration-200 ease-out"
              style={{
                transform: `scaleX(${progress / 100})`,
                backgroundColor: progress === 100 ? '#16A34A' : '#F46B1E',
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="inline-flex rounded-xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('etapas')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'etapas'
                    ? 'bg-[#0E6BA8] text-white'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                Etapas (5)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cadastro')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'cadastro'
                    ? 'bg-[#0E6BA8] text-white'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                Dados Cadastrais
              </button>
            </div>

            {activeTab === 'etapas' && !allCompleted && (
              <button
                type="button"
                onClick={handleQuickAdvance}
                className="motion-btn box-border overflow-hidden inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F46B1E]/10 hover:bg-[#F46B1E]/20 text-[#D4550E] dark:text-[#FB923C] text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                <span>Avançar etapa</span>
                <ArrowRightIcon className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-sm text-red-700 dark:text-red-300"
            >
              <AlertIcon className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {feedback && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 p-3.5 text-sm text-[#15803D] dark:text-[#4ADE80]"
            >
              <CheckIcon className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{feedback}</span>
            </div>
          )}

          {activeTab === 'etapas' ? (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {etapas.map((stage, index) => {
                const def = STAGE_DEFINITIONS[index];
                const isDone = stage.status === 'concluido';
                const isActive = stage.status === 'em_andamento';

                return (
                  <div
                    key={stage.id}
                    className={`${index === 0 ? 'pb-5' : 'py-5'} space-y-3`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-display text-xs font-bold tabular-nums shrink-0 ${
                            isDone
                              ? 'bg-[#16A34A] text-white'
                              : isActive
                                ? 'bg-[#F46B1E] text-white'
                                : 'bg-[#E2E8F0] dark:bg-[#1E293B] text-[#475569] dark:text-[#94A3B8]'
                          }`}
                        >
                          {isDone ? <CheckIcon className="w-4 h-4" /> : stage.ordem}
                        </span>
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {def.titulo}
                        </h3>
                      </div>

                      {def.prazoDestaque && (
                        <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                          {def.prazoDestaque}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor={`stage-status-${stage.id}`}
                          className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1"
                        >
                          Status da etapa
                        </label>
                        <select
                          id={`stage-status-${stage.id}`}
                          value={stage.status}
                          onChange={(e) =>
                            updateStage(index, {
                              status: e.target.value as StageStatus,
                            })
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                        >
                          <option value="pendente">Pendente</option>
                          <option value="em_andamento">Em andamento</option>
                          <option value="concluido">Concluída</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`stage-date-${stage.id}`}
                          className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1"
                        >
                          Data de atualização
                        </label>
                        <input
                          id={`stage-date-${stage.id}`}
                          type="date"
                          value={stage.dataAtualizacao}
                          onChange={(e) =>
                            updateStage(index, { dataAtualizacao: e.target.value })
                          }
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                        />
                      </div>
                    </div>

                    {stage.id === 'homologacao' && (
                      <div>
                        <label
                          htmlFor="stage-protocolo"
                          className="block text-xs font-medium text-[#0E6BA8] dark:text-[#2B95D6] mb-1"
                        >
                          Número de protocolo da homologação (visível no resumo do cliente)
                        </label>
                        <input
                          id="stage-protocolo"
                          type="text"
                          value={protocoloHomologacao}
                          onChange={(e) => setProtocoloHomologacao(e.target.value)}
                          placeholder="Ex: NEO-2026-0048912"
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor={`stage-obs-${stage.id}`}
                        className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1"
                      >
                        Observação visível para o cliente
                      </label>
                      <textarea
                        id={`stage-obs-${stage.id}`}
                        rows={2}
                        value={stage.observacao}
                        onChange={(e) =>
                          updateStage(index, { observacao: e.target.value })
                        }
                        placeholder="Ex: Documentação protocolada junto à Neoenergia, instalação agendada para quinta-feira..."
                        className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="ed-nome"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Nome completo
                  </label>
                  <input
                    id="ed-nome"
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-cpf"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    CPF
                  </label>
                  <input
                    id="ed-cpf"
                    type="text"
                    inputMode="numeric"
                    value={cpf}
                    onChange={(e) => setCpf(maskCPF(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-nasc"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Data de nascimento
                  </label>
                  <input
                    id="ed-nasc"
                    type="date"
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-tel"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Telefone / WhatsApp
                  </label>
                  <input
                    id="ed-tel"
                    type="tel"
                    inputMode="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(maskPhoneBR(e.target.value))}
                    placeholder="(81) 99999-9999"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-contrato"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Conta Contrato (Neoenergia/Celpe)
                  </label>
                  <input
                    id="ed-contrato"
                    type="text"
                    value={contaContrato}
                    onChange={(e) => setContaContrato(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] font-mono text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="ed-endereco"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Endereço / Local da instalação
                  </label>
                  <input
                    id="ed-endereco"
                    type="text"
                    value={localInstalacao}
                    onChange={(e) => setLocalInstalacao(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-potencia"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Potência / Kit (kWp)
                  </label>
                  <input
                    id="ed-potencia"
                    type="text"
                    value={potenciaKit}
                    onChange={(e) => setPotenciaKit(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ed-fechamento"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Data de fechamento do contrato
                  </label>
                  <input
                    id="ed-fechamento"
                    type="date"
                    value={dataFechamento}
                    onChange={(e) => setDataFechamento(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="ed-obs-interna"
                    className="block text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    Observações internas (somente Central)
                  </label>
                  <textarea
                    id="ed-obs-interna"
                    rows={3}
                    value={observacoesInternas}
                    onChange={(e) => setObservacoesInternas(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0E6BA8]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  <p>
                    E-mail de acesso:{' '}
                    <span className="font-mono text-[#0F172A] dark:text-[#F1F5F9]">
                      {client.email}
                    </span>
                  </p>
                  {client.createdAt && (
                    <p className="mt-0.5 tabular-nums">
                      Cadastrado em {formatDateBR(client.createdAt)}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleSendPasswordReset}
                  disabled={sendingReset}
                  className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-2 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0E6BA8] whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <KeyIcon className="w-4 h-4 shrink-0" />
                  <span>{sendingReset ? 'Enviando...' : 'Enviar redefinição de senha'}</span>
                </button>
              </div>

              {/* Confirmed Delete Record */}
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline py-2 cursor-pointer"
                  >
                    Remover cadastro deste cliente do Firestore
                  </button>
                ) : (
                  <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-red-700 dark:text-red-300">
                      Confirmar exclusão definitiva dos dados de <strong>{client.nome}</strong>?
                    </p>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-xs font-medium text-[#475569] dark:text-[#94A3B8] cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteClient}
                        disabled={deleting}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                      >
                        {deleting ? 'Removendo...' : 'Confirmar exclusão'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Save Bar */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0 safe-pb">
          <button
            type="button"
            onClick={onClose}
            className="motion-btn min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-sm font-medium text-[#475569] dark:text-[#94A3B8] cursor-pointer"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="motion-btn box-border overflow-hidden min-h-[46px] px-6 py-2.5 rounded-xl bg-[#F46B1E] hover:bg-[#DC5912] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            {saving ? 'Salvando alterações...' : 'Salvar alterações'}
          </button>
        </div>
      </div>
    </div>
  );
}
