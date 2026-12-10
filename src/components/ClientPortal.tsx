import { useState } from 'react';
import {
  type ClientProfile,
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

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#090E1A] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200 ease-out">
      <AmbientBackdrop />

      {/* Quiet Chrome Sticky Glass Header */}
      <header className="sticky top-0 z-30 w-full backdrop-blur-md bg-white/80 dark:bg-[#0B1120]/80 border-b border-slate-200/70 dark:border-white/[0.06] transition-colors duration-200">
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
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#111827]/90 text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-white/[0.16] whitespace-nowrap shrink-0 cursor-pointer"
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

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9 pb-28 space-y-8">
        {/* Project Summary Card */}
        <section
          aria-labelledby="project-summary-heading"
          className="motion-fade-up surface-card rounded-3xl p-6 sm:p-8 transition-all duration-200"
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
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 self-start min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/90 dark:bg-white/[0.03] text-xs sm:text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:border-slate-300 dark:hover:border-white/[0.16] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyIcon className="w-4 h-4 shrink-0" />
              <span>Alterar minha senha</span>
            </button>
          </div>

          {/* Progress Bar & Active Stage Highlight */}
          <div className="mt-6 pt-6 border-t border-slate-200/70 dark:border-white/[0.06]">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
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
                    : 'bg-gradient-to-r from-orange-500 via-[#F97316] to-amber-500'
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

        {/* 5-Stage Soft Elevated Timeline Cards */}
        <section aria-labelledby="timeline-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 px-1">
            <div>
              <h2
                id="timeline-heading"
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
              >
                Linha do Tempo do Projeto
              </h2>
              <p className="mt-0.5 text-sm text-[#475569] dark:text-slate-400">
                As 5 etapas oficiais da NowTech Energia Solar até o sistema gerar créditos.
              </p>
            </div>
            {profile.dataFechamento && (
              <p className="text-xs text-[#475569] dark:text-slate-400 tabular-nums shrink-0">
                Contrato fechado em{' '}
                <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                  {formatDateBR(profile.dataFechamento)}
                </span>
              </p>
            )}
          </div>

          <ol className="space-y-3.5">
            {stages.map((stage, index) => {
              const def = STAGE_DEFINITIONS[index];
              const isDone = stage.status === 'concluido';
              const isActive = stage.status === 'em_andamento';
              const stageProtocol = stage.id === 'homologacao' ? protocolNumber : '';

              const cardStyle = isActive
                ? 'bg-white dark:bg-[#111827] border border-orange-500/35 dark:border-orange-400/30 ring-2 ring-orange-500/12 dark:ring-orange-400/15 shadow-[0_8px_28px_-14px_rgba(249,115,22,0.28)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06),0_12px_32px_-16px_rgba(0,0,0,0.6)]'
                : isDone
                  ? 'surface-card'
                  : 'bg-white/75 dark:bg-[#111827]/65 border border-slate-200/75 dark:border-white/[0.06] dark:ring-1 dark:ring-inset dark:ring-white/[0.02]';

              return (
                <li
                  key={stage.id}
                  className={`rounded-2xl p-5 sm:p-6 transition-all duration-200 ease-out ${cardStyle}`}
                >
                  <div className="flex items-start gap-4">
                    {/* Step Marker */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-bold tabular-nums shrink-0 transition-all duration-200 ${
                        isDone
                          ? 'bg-emerald-500/12 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/25'
                          : isActive
                            ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/25'
                            : 'bg-slate-100/90 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 ring-1 ring-slate-200/80 dark:ring-white/[0.07]'
                      }`}
                    >
                      {isDone ? (
                        <CheckIcon className="w-5 h-5" />
                      ) : isActive ? (
                        <ClockIcon className="w-5 h-5" />
                      ) : (
                        <span>0{stage.ordem}</span>
                      )}
                    </div>

                    {/* Step Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <h3
                          className={`font-display text-base sm:text-lg font-bold tracking-tight ${
                            isActive || isDone
                              ? 'text-[#0F172A] dark:text-[#F1F5F9]'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {def.titulo}
                        </h3>

                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <span
                            className={
                              isDone
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isActive
                                  ? 'text-orange-600 dark:text-amber-400'
                                  : 'text-slate-500 dark:text-slate-500'
                            }
                          >
                            {getStageStatusLabel(stage.status)}
                          </span>
                          {stage.dataAtualizacao && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-white/15">
                                ·
                              </span>
                              <span className="font-mono font-normal text-[#475569] dark:text-slate-400 tabular-nums">
                                {formatDateBR(stage.dataAtualizacao)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 leading-relaxed">
                        {stage.id === 'homologacao' ? (
                          <>
                            Protocolo do projeto elétrico e documentação junto à distribuidora. Prazo estimado de análise e aprovação:{' '}
                            <strong className="font-semibold text-[#0F172A] dark:text-slate-200">
                              até 45 dias
                            </strong>
                            .
                          </>
                        ) : stage.id === 'instalacao' ? (
                          <>
                            Agendamento e execução da instalação física dos módulos e inversor seguindo a{' '}
                            <strong className="font-semibold text-[#0F172A] dark:text-slate-200">
                              ordem de fechamento de cada cliente
                            </strong>
                            .
                          </>
                        ) : stage.id === 'vistoria_neoenergia' ? (
                          <>
                            Solicitação de vistoria à distribuidora para inspeção e troca pelo medidor bidirecional. Prazo regulamentar de{' '}
                            <strong className="font-semibold text-[#0F172A] dark:text-slate-200">
                              até 5 dias úteis
                            </strong>{' '}
                            para ida ao local (baixa tensão).
                          </>
                        ) : (
                          def.descricao
                        )}
                      </p>

                      {stageProtocol && (
                        <div className="mt-3 text-xs sm:text-sm text-[#0E6BA8] dark:text-sky-400 font-medium">
                          Protocolo registrado:{' '}
                          <span className="font-mono font-semibold tabular-nums">
                            {stageProtocol}
                          </span>
                        </div>
                      )}

                      {stage.observacao.trim() && (
                        <div className="mt-3.5 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/70 border border-slate-200/80 dark:border-white/[0.07] px-4 py-3 text-sm text-[#0F172A] dark:text-slate-200">
                          <span className="block text-xs font-semibold text-[#0E6BA8] dark:text-sky-400 mb-1">
                            Atualização da Central NowTech
                          </span>
                          <p className="leading-relaxed whitespace-pre-line">{stage.observacao}</p>
                        </div>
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
          className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200"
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
            className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-2.5 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-105 text-white text-sm font-semibold shadow-md shadow-emerald-600/20 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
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
        className="motion-btn fixed right-4 sm:right-6 safe-floating-bottom z-40 inline-flex items-center justify-center gap-2 min-h-[52px] min-w-[52px] px-4 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:brightness-105 text-white shadow-lg shadow-emerald-600/30 dark:shadow-emerald-950/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
      >
        <WhatsAppIcon className="w-6 h-6 shrink-0" />
        <span className="hidden sm:inline text-sm font-semibold whitespace-nowrap">
          WhatsApp
        </span>
      </a>

      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </div>
  );
}
