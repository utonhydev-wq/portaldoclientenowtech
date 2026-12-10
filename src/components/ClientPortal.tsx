import { useEffect, useState } from 'react';
import {
  type ClientProfile,
  type StageId,
  NOWTECH_WHATSAPP_DISPLAY,
  STAGE_DEFINITIONS,
  getCurrentStage,
  getEffectiveProtocol,
  getProjectProgressPercent,
  getStageStatusLabel,
  normalizeStages,
} from '../types/solar';
import { buildSupportWhatsAppUrl, formatDateBR } from '../utils/formatters';
import { AmbientBackdrop } from './AmbientBackdrop';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeToggle } from './ThemeToggle';
import { ChangePasswordModal } from './ChangePasswordModal';
import {
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  KeyIcon,
  LogoutIcon,
  WhatsAppIcon,
} from './Icons';

interface ClientPortalProps {
  profile: ClientProfile;
  isDark: boolean;
  isOnline: boolean;
  onToggleTheme: () => void;
  onLogout: () => Promise<void>;
}

function formatShortDateBR(isoDate: string): string {
  const full = formatDateBR(isoDate);
  // DD/MM/YYYY -> DD/MM
  return full.length >= 5 ? full.slice(0, 5) : full;
}

export function ClientPortal({
  profile,
  isDark,
  isOnline,
  onToggleTheme,
  onLogout,
}: ClientPortalProps) {
  const [showChangePassword, setShowChangePassword] = useState(false);

  const stages = normalizeStages(profile.etapas);
  const currentStage = getCurrentStage(stages);
  const progressPercent = getProjectProgressPercent(stages);
  const completedCount = stages.filter((s) => s.status === 'concluido').length;
  const protocolNumber = getEffectiveProtocol(profile);
  const firstName = profile.nome.trim().split(/\s+/)[0] || profile.nome;
  const whatsappUrl = buildSupportWhatsAppUrl(profile.nome, currentStage.titulo);

  // Only the active ("em_andamento") stage starts expanded by default
  const defaultExpandedId: StageId | null =
    stages.find((s) => s.status === 'em_andamento')?.id ?? currentStage.id;

  const [expandedStages, setExpandedStages] = useState<Partial<Record<StageId, boolean>>>(() =>
    defaultExpandedId ? { [defaultExpandedId]: true } : {}
  );

  // Keep the active stage focused when Firestore updates the client's stage in real time
  useEffect(() => {
    if (defaultExpandedId) {
      setExpandedStages({ [defaultExpandedId]: true });
    }
  }, [defaultExpandedId]);

  const toggleStage = (stageId: StageId) => {
    setExpandedStages((prev) => ({
      ...prev,
      [stageId]: !prev[stageId],
    }));
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#090E1A] text-[#0F172A] dark:text-[#F1F5F9] overflow-x-clip transition-colors duration-200 ease-out">
      <AmbientBackdrop />

      {/* Quiet Chrome Sticky Header (lightweight translucent surface for 60fps iOS scroll) */}
      <header className="sticky top-0 z-30 w-full safe-header-pt bg-white/95 dark:bg-[#0B1120]/95 border-b border-slate-200/70 dark:border-white/[0.06] transition-colors duration-200">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogo size="sm" />
            <div className="hidden md:block min-w-0 pl-3 border-l border-slate-200/80 dark:border-white/[0.08]">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                {profile.nome}
              </p>
              <p className="text-xs text-[#475569] dark:text-slate-400 truncate">
                Portal do Cliente
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sair do portal"
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#111827]/90 text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-white/[0.16] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogoutIcon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {!isOnline && (
        <div
          role="status"
          className="relative z-20 w-full bg-amber-600/95 text-white text-xs sm:text-sm font-medium text-center py-2 px-4"
        >
          Você está sem conexão. Exibindo as informações carregadas anteriormente.
        </div>
      )}

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-[calc(7rem+env(safe-area-inset-bottom))] space-y-8">
        {/* Project Summary Card */}
        <section
          aria-labelledby="project-summary-heading"
          className="motion-fade-up surface-card rounded-3xl p-6 sm:p-8 transition-colors duration-200"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <h1
                id="project-summary-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
              >
                Olá, {firstName}
              </h1>
              <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
                Acompanhe em tempo real todas as etapas da instalação e homologação do seu sistema solar.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowChangePassword(true)}
              className="motion-btn box-border inline-flex items-center justify-center gap-1.5 self-start min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/90 dark:bg-white/[0.03] text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-white/[0.16] shrink-0 cursor-pointer"
            >
              <KeyIcon className="w-4 h-4 shrink-0" />
              <span>Alterar minha senha</span>
            </button>
          </div>

          {/* Progress Bar & Active Stage Highlight */}
          <div className="mt-6 pt-6 border-t border-slate-200/70 dark:border-white/[0.06]">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
                  Etapa atual
                </p>
                <p className="mt-1 font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {currentStage.ordem}. {currentStage.titulo}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`font-display text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight ${
                    progressPercent === 100
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'bg-gradient-to-r from-orange-500 to-orange-600 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent'
                  }`}
                >
                  {progressPercent}%
                </span>
                <p className="text-xs text-[#475569] dark:text-slate-400 tabular-nums mt-0.5">
                  {completedCount} de 5 etapas concluídas
                </p>
              </div>
            </div>

            <div
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progresso geral do projeto solar"
              className="mt-4 h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.07] overflow-hidden"
            >
              <div
                className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
                  progressPercent === 100
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                    : 'bg-gradient-to-r from-emerald-500 via-amber-500 to-orange-500'
                }`}
                style={{
                  transform: `scaleX(${progressPercent / 100})`,
                }}
              />
            </div>
          </div>

          {/* Key Project Facts */}
          <dl className="mt-6 pt-6 border-t border-slate-200/70 dark:border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Local da instalação
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-slate-100 break-words leading-snug">
                {profile.localInstalacao || 'A confirmar com a Central'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Potência / Kit solar
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-slate-100 tabular-nums">
                {profile.potenciaKit || 'Em definição'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Conta contrato (Neoenergia)
              </dt>
              <dd className="mt-1 text-sm font-mono font-medium text-[#0F172A] dark:text-slate-100 tabular-nums">
                {profile.contaContrato || '—'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-slate-400">
                Protocolo de homologação
              </dt>
              <dd className="mt-1 text-sm font-mono font-semibold text-[#0E6BA8] dark:text-sky-400 tabular-nums break-all">
                {protocolNumber || 'Aguardando protocolo'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Dynamic Connected Vertical Accordion Timeline */}
        <section
          aria-labelledby="timeline-heading"
          className="surface-card rounded-3xl p-5 sm:p-7 transition-colors duration-200"
        >
          {/* Timeline Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="timeline-heading"
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
              >
                Linha do Tempo do Projeto
              </h2>
              <p className="mt-0.5 text-sm text-[#475569] dark:text-slate-400">
                Toque em qualquer etapa para ver os detalhes e atualizações.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:justify-end shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tabular-nums border ${
                  progressPercent === 100
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                    : 'bg-orange-500/10 border-orange-500/25 text-orange-700 dark:text-orange-300'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    progressPercent === 100 ? 'bg-emerald-500' : 'bg-orange-500'
                  }`}
                />
                <span>Etapa {currentStage.ordem} de 5</span>
              </span>

              {profile.dataFechamento && (
                <span className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                  Contrato em{' '}
                  <strong className="font-semibold text-[#0F172A] dark:text-slate-200">
                    {formatDateBR(profile.dataFechamento)}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {/* Slim Overall Progress Bar */}
          <div
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Avanço na linha do tempo"
            className="mt-4 h-1.5 sm:h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.07] overflow-hidden"
          >
            <div
              className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
                progressPercent === 100
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                  : 'bg-gradient-to-r from-emerald-500 via-amber-500 to-orange-500'
              }`}
              style={{
                transform: `scaleX(${progressPercent / 100})`,
              }}
            />
          </div>

          {/* Connected Vertical 5-Stage Accordion */}
          <ol className="mt-6">
            {stages.map((stage, index) => {
              const def = STAGE_DEFINITIONS[index];
              const isDone = stage.status === 'concluido';
              const isActive = stage.status === 'em_andamento';
              const isPending = stage.status === 'pendente';
              const isLast = index === stages.length - 1;
              const isExpanded = Boolean(expandedStages[stage.id]);
              const stageProtocol = stage.id === 'homologacao' ? protocolNumber : '';
              const panelId = `stage-panel-${stage.id}`;
              const shortDate = stage.dataAtualizacao
                ? formatShortDateBR(stage.dataAtualizacao)
                : '';

              return (
                <li key={stage.id} className="relative flex gap-3 sm:gap-4">
                  {/* Connected Vertical Rail Column */}
                  <div className="flex flex-col items-center shrink-0 pt-2.5 sm:pt-3">
                    {isDone ? (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/35 flex items-center justify-center shrink-0"
                      >
                        <CheckIcon className="w-4 h-4" />
                      </span>
                    ) : isActive ? (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center shrink-0"
                      >
                        <span className="stage-pulse-ring absolute inset-0 rounded-full bg-orange-500/40 dark:bg-orange-400/35" />
                        <span className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-sm shadow-orange-500/35 flex items-center justify-center">
                          <ClockIcon className="w-4 h-4" />
                        </span>
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100/90 dark:bg-white/[0.04] border border-slate-300/80 dark:border-white/[0.12] flex items-center justify-center shrink-0"
                      >
                        <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                      </span>
                    )}

                    {/* Vertical connector line to next stage */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={
                          isDone
                            ? 'w-0.5 flex-1 min-h-[20px] my-1.5 rounded-full bg-emerald-500/35 dark:bg-emerald-400/30'
                            : isActive
                              ? 'w-0.5 flex-1 min-h-[20px] my-1.5 rounded-full bg-gradient-to-b from-orange-500/50 to-slate-200 dark:from-orange-400/45 dark:to-white/[0.1]'
                              : 'w-0 flex-1 min-h-[20px] my-1.5 border-l-2 border-dashed border-slate-200 dark:border-white/[0.1]'
                        }
                      />
                    )}
                  </div>

                  {/* Stage Card / Accordion Row */}
                  <div className={`flex-1 min-w-0 ${isLast ? 'pb-0' : 'pb-3'}`}>
                    <div
                      className={`relative overflow-hidden rounded-2xl border transition-colors duration-200 ${
                        isActive
                          ? 'bg-white dark:bg-[#141E33] border-orange-500/40 dark:border-orange-400/35 ring-2 ring-orange-500/12 dark:ring-orange-400/15 shadow-[0_8px_28px_-14px_rgba(249,115,22,0.25)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_12px_28px_-16px_rgba(0,0,0,0.55)]'
                          : isDone
                            ? 'bg-slate-50/75 dark:bg-white/[0.025] border-slate-200/80 dark:border-white/[0.07] hover:border-slate-300/90 dark:hover:border-white/[0.14]'
                            : 'bg-slate-50/45 dark:bg-white/[0.015] border-slate-200/65 dark:border-white/[0.05] hover:border-slate-300/80 dark:hover:border-white/[0.12]'
                      }`}
                    >
                      {/* Clickable Accordion Header (min 44px touch target) */}
                      <button
                        type="button"
                        onClick={() => toggleStage(stage.id)}
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        className="w-full min-h-[52px] sm:min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0E6BA8] rounded-2xl"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                              isActive
                                ? 'text-orange-600 dark:text-orange-400'
                                : isDone
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            0{stage.ordem}
                          </span>
                          <h3
                            className={`font-display text-sm sm:text-base font-bold tracking-tight leading-snug ${
                              isActive || isDone
                                ? 'text-[#0F172A] dark:text-[#F1F5F9]'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {def.titulo}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold tabular-nums ${
                              isDone
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                : isActive
                                  ? 'bg-orange-500/12 text-orange-700 dark:text-orange-300'
                                  : 'bg-slate-200/70 dark:bg-white/[0.05] text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            <span>
                              {isDone
                                ? 'Concluída'
                                : isActive
                                  ? getStageStatusLabel(stage.status)
                                  : 'Pendente'}
                            </span>
                            {shortDate && !isActive && (
                              <span className="opacity-80">· {shortDate}</span>
                            )}
                          </span>

                          <ChevronRightIcon
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ease-out ${
                              isActive
                                ? 'text-orange-500 dark:text-orange-400'
                                : isPending
                                  ? 'text-slate-400 dark:text-slate-500'
                                  : 'text-slate-500 dark:text-slate-400'
                            } ${isExpanded ? 'rotate-90' : 'rotate-0'}`}
                          />
                        </div>
                      </button>

                      {/* Smooth Collapsible Body */}
                      <div
                        id={panelId}
                        data-open={isExpanded ? 'true' : 'false'}
                        className="accordion-panel"
                      >
                        <div className="accordion-panel-inner">
                          <div className="px-4 pb-4 pt-1 border-t border-slate-200/60 dark:border-white/[0.06] space-y-3">
                            {stage.dataAtualizacao && (
                              <p className="pt-2 text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                                Última atualização:{' '}
                                <span className="font-mono font-semibold text-[#0F172A] dark:text-slate-200">
                                  {formatDateBR(stage.dataAtualizacao)}
                                </span>
                              </p>
                            )}

                            <p
                              className={`${
                                stage.dataAtualizacao ? '' : 'pt-2'
                              } text-sm text-[#475569] dark:text-slate-300 leading-relaxed`}
                            >
                              {stage.id === 'homologacao' ? (
                                <>
                                  Protocolo do projeto elétrico e documentação junto à distribuidora. Prazo estimado de análise e aprovação:{' '}
                                  <strong className="font-semibold text-[#0F172A] dark:text-slate-100">
                                    até 45 dias
                                  </strong>
                                  .
                                </>
                              ) : stage.id === 'instalacao' ? (
                                <>
                                  Agendamento e execução da instalação física dos módulos e inversor seguindo a{' '}
                                  <strong className="font-semibold text-[#0F172A] dark:text-slate-100">
                                    ordem de fechamento de cada cliente
                                  </strong>
                                  .
                                </>
                              ) : stage.id === 'vistoria_neoenergia' ? (
                                <>
                                  Solicitação de vistoria à distribuidora para inspeção e troca pelo medidor bidirecional. Prazo regulamentar de{' '}
                                  <strong className="font-semibold text-[#0F172A] dark:text-slate-100">
                                    até 5 dias úteis
                                  </strong>{' '}
                                  para ida ao local (baixa tensão).
                                </>
                              ) : (
                                def.descricao
                              )}
                            </p>

                            {stageProtocol && (
                              <div className="text-xs sm:text-sm text-[#0E6BA8] dark:text-sky-400 font-medium">
                                Protocolo registrado:{' '}
                                <span className="font-mono font-semibold tabular-nums break-all">
                                  {stageProtocol}
                                </span>
                              </div>
                            )}

                            {stage.observacao.trim() && (
                              <div className="rounded-xl bg-slate-50/95 dark:bg-[#090E1A]/80 border border-slate-200/80 dark:border-white/[0.07] px-3.5 py-3 text-sm text-[#0F172A] dark:text-slate-200">
                                <span className="block text-xs font-semibold text-[#0E6BA8] dark:text-sky-400 mb-1">
                                  Atualização da Central NowTech
                                </span>
                                <p className="leading-relaxed whitespace-pre-line">
                                  {stage.observacao}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Thin bottom highlight accent bar on active stage */}
                      {isActive && (
                        <div
                          aria-hidden="true"
                          className="h-1 w-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400"
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Direct WhatsApp Support Card */}
        <section
          aria-labelledby="support-heading"
          className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-200"
        >
          <div className="min-w-0">
            <h2
              id="support-heading"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Precisa falar com a Central NowTech?
            </h2>
            <p className="mt-1 text-sm text-[#475569] dark:text-slate-400">
              Nossa equipe responde pelo WhatsApp{' '}
              <span className="font-mono font-medium text-[#0F172A] dark:text-slate-200 tabular-nums">
                {NOWTECH_WHATSAPP_DISPLAY}
              </span>{' '}
              já identificando seu nome e a etapa atual do seu projeto.
            </p>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="motion-btn box-border inline-flex items-center justify-center gap-2.5 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-105 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 text-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
          >
            <WhatsAppIcon className="w-5 h-5 shrink-0" />
            <span>Chamar no WhatsApp</span>
          </a>
        </section>
      </main>

      {/* Discrete Floating WhatsApp Support Button respecting safe-area-inset-bottom */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Atendimento NowTech pelo WhatsApp"
        title="Falar com a NowTech no WhatsApp"
        className="motion-btn fixed right-4 sm:right-6 safe-floating-bottom z-30 inline-flex items-center justify-center gap-2 min-h-[52px] min-w-[52px] px-4 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-105 text-white shadow-lg shadow-emerald-600/30 dark:shadow-emerald-950/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
      >
        <WhatsAppIcon className="w-6 h-6 shrink-0" />
        <span className="hidden sm:inline text-sm font-semibold">
          WhatsApp
        </span>
      </a>

      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </div>
  );
}

