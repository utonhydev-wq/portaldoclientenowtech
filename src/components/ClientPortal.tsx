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
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 w-full border-b border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogo size="sm" />
            <div className="hidden md:block min-w-0 pl-2 border-l border-[#E2E8F0] dark:border-[#1E293B]">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {profile.nome}
              </p>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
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
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-sm font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#CBD5E1] dark:hover:border-[#334155] whitespace-nowrap shrink-0 cursor-pointer"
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
          className="w-full bg-[#D97706] text-white text-xs sm:text-sm font-medium text-center py-2 px-4"
        >
          Você está sem conexão. Exibindo as informações carregadas anteriormente.
        </div>
      )}

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 space-y-6">
        {/* Project Summary Card */}
        <section
          aria-labelledby="project-summary-heading"
          className="motion-fade-up rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-5 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <h1
                id="project-summary-heading"
                className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
              >
                Olá, {firstName}
              </h1>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
                Acompanhe em tempo real todas as etapas da instalação e homologação do seu sistema solar.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowChangePassword(true)}
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 self-start min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs sm:text-sm font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#0E6BA8]/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyIcon className="w-4 h-4 shrink-0" />
              <span>Alterar minha senha</span>
            </button>
          </div>

          {/* Progress Bar & Active Stage Highlight */}
          <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#1E293B]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Etapa atual
                </p>
                <p className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {currentStage.ordem}. {currentStage.titulo}
                </p>
              </div>
              <div className="text-right">
                <span className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-[#F46B1E]">
                  {progressPercent}%
                </span>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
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
              className="mt-3.5 h-3 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden"
            >
              <div
                className="h-full w-full origin-left rounded-full transition-transform duration-300 ease-out"
                style={{
                  transform: `scaleX(${progressPercent / 100})`,
                  backgroundColor: progressPercent === 100 ? '#16A34A' : '#F46B1E',
                }}
              />
            </div>
          </div>

          {/* Key Project Facts (clean grid without nested card boxes) */}
          <dl className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#1E293B] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Local da instalação
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] break-words">
                {profile.localInstalacao || 'A confirmar com a Central'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Potência / Kit solar
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {profile.potenciaKit || 'Em definição'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Conta contrato (Neoenergia)
              </dt>
              <dd className="mt-1 text-sm font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {profile.contaContrato || '—'}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                Protocolo de homologação
              </dt>
              <dd className="mt-1 text-sm font-mono font-medium text-[#0E6BA8] dark:text-[#2B95D6] tabular-nums break-all">
                {protocolNumber || 'Aguardando protocolo'}
              </dd>
            </div>
          </dl>
        </section>

        {/* 5-Stage Solar Timeline */}
        <section
          aria-labelledby="timeline-heading"
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-5 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 border-b border-[#E2E8F0] dark:border-[#1E293B]">
            <div>
              <h2
                id="timeline-heading"
                className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                Linha do Tempo do Projeto
              </h2>
              <p className="mt-0.5 text-sm text-[#475569] dark:text-[#94A3B8]">
                As 5 etapas oficiais da NowTech Energia Solar até o sistema gerar créditos.
              </p>
            </div>
            {profile.dataFechamento && (
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums shrink-0">
                Contrato fechado em{' '}
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {formatDateBR(profile.dataFechamento)}
                </span>
              </p>
            )}
          </div>

          <ol className="mt-6">
            {stages.map((stage, index) => {
              const def = STAGE_DEFINITIONS[index];
              const isLast = index === stages.length - 1;
              const isDone = stage.status === 'concluido';
              const isActive = stage.status === 'em_andamento';
              const stageProtocol = stage.id === 'homologacao' ? protocolNumber : '';

              return (
                <li key={stage.id} className="relative flex gap-4 sm:gap-5">
                  {/* Vertical connector column */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-display text-sm font-bold tabular-nums border-2 ${
                        isDone
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : isActive
                            ? 'bg-[#F46B1E] border-[#F46B1E] text-white'
                            : 'bg-[#F8FAFC] dark:bg-[#0B1220] border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {isDone ? (
                        <CheckIcon className="w-5 h-5" />
                      ) : isActive ? (
                        <ClockIcon className="w-5 h-5" />
                      ) : (
                        stage.ordem
                      )}
                    </div>
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className={`w-0.5 flex-1 my-1.5 min-h-[28px] ${
                          isDone
                            ? 'bg-[#16A34A]/60'
                            : 'bg-[#E2E8F0] dark:bg-[#1E293B]'
                        }`}
                      />
                    )}
                  </div>

                  {/* Step body */}
                  <div className={`flex-1 min-w-0 ${isLast ? 'pb-1' : 'pb-7'}`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3
                        className={`font-display text-base sm:text-lg font-bold ${
                          isActive
                            ? 'text-[#0F172A] dark:text-[#F1F5F9]'
                            : isDone
                              ? 'text-[#0F172A] dark:text-[#F1F5F9]'
                              : 'text-[#475569] dark:text-[#94A3B8]'
                        }`}
                      >
                        {def.titulo}
                      </h3>

                      {/* Unboxed semantic metadata */}
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <span
                          className={
                            isDone
                              ? 'text-[#16A34A]'
                              : isActive
                                ? 'text-[#D97706] dark:text-[#FBBF24]'
                                : 'text-[#64748B] dark:text-[#94A3B8]'
                          }
                        >
                          {getStageStatusLabel(stage.status)}
                        </span>
                        {stage.dataAtualizacao && (
                          <>
                            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#334155]">
                              ·
                            </span>
                            <span className="font-mono font-normal text-[#475569] dark:text-[#94A3B8] tabular-nums">
                              {formatDateBR(stage.dataAtualizacao)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                      {stage.id === 'homologacao' ? (
                        <>
                          Protocolo do projeto elétrico e documentação junto à distribuidora. Prazo estimado de análise e aprovação:{' '}
                          <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            até 45 dias
                          </strong>
                          .
                        </>
                      ) : stage.id === 'instalacao' ? (
                        <>
                          Agendamento e execução da instalação física dos módulos e inversor seguindo a{' '}
                          <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            ordem de fechamento de cada cliente
                          </strong>
                          .
                        </>
                      ) : stage.id === 'vistoria_neoenergia' ? (
                        <>
                          Solicitação de vistoria à distribuidora para inspeção e troca pelo medidor bidirecional. Prazo regulamentar de{' '}
                          <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            até 5 dias úteis
                          </strong>{' '}
                          para ida ao local (baixa tensão).
                        </>
                      ) : (
                        def.descricao
                      )}
                    </p>

                    {stageProtocol && (
                      <div className="mt-2.5 text-xs sm:text-sm text-[#0E6BA8] dark:text-[#2B95D6] font-medium">
                        Protocolo registrado:{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {stageProtocol}
                        </span>
                      </div>
                    )}

                    {stage.observacao.trim() && (
                      <div className="mt-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#1E293B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                        <span className="block text-xs font-semibold text-[#0E6BA8] dark:text-[#2B95D6] mb-0.5">
                          Atualização da Central NowTech
                        </span>
                        <p className="leading-relaxed whitespace-pre-line">{stage.observacao}</p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Direct WhatsApp Support Card */}
        <section
          aria-labelledby="support-heading"
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <h2
              id="support-heading"
              className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Precisa falar com a Central NowTech?
            </h2>
            <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
              Nossa equipe responde pelo WhatsApp{' '}
              <span className="font-mono font-medium text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {NOWTECH_WHATSAPP_DISPLAY}
              </span>{' '}
              já identificando seu nome e a etapa atual do seu projeto.
            </p>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-2.5 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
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
        className="motion-btn fixed right-4 sm:right-6 safe-floating-bottom z-40 inline-flex items-center justify-center gap-2 min-h-[52px] min-w-[52px] px-4 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-lg shadow-[#16A34A]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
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
