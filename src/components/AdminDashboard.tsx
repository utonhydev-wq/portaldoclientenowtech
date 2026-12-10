import { useEffect, useMemo, useState } from 'react';
import {
  type ClientProfile,
  type StageId,
  STAGE_DEFINITIONS,
  getCurrentStage,
  getEffectiveProtocol,
  getProjectProgressPercent,
  getStageStatusLabel,
} from '../types/solar';
import { subscribeAllClients, translateFirebaseError } from '../lib/firebase';
import { buildClientDirectWhatsAppUrl, formatDateBR, onlyDigits } from '../utils/formatters';
import { AmbientBackdrop } from './AmbientBackdrop';
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { NewClientModal } from './NewClientModal';
import { ClientDetailDrawer } from './ClientDetailDrawer';
import {
  AlertIcon,
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  LogoutIcon,
  PlusIcon,
  SearchIcon,
  UsersEmptyIcon,
  WhatsAppIcon,
} from './Icons';

interface AdminDashboardProps {
  adminProfile: ClientProfile;
  isDark: boolean;
  isOnline: boolean;
  onToggleTheme: () => void;
  onLogout: () => Promise<void>;
}

type StageFilter = 'todos' | StageId;

export function AdminDashboard({
  adminProfile,
  isDark,
  isOnline,
  onToggleTheme,
  onLogout,
}: AdminDashboardProps) {
  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<StageFilter>('todos');
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientProfile | null>(null);
  const [deleteSuccessNotice, setDeleteSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!deleteSuccessNotice) return;
    const timer = window.setTimeout(() => {
      setDeleteSuccessNotice(null);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [deleteSuccessNotice]);

  // Real-time onSnapshot subscription to all client projects
  useEffect(() => {
    setLoading(true);
    setError(null);

    const unsubscribe = subscribeAllClients(
      (list) => {
        setClients(list);
        setLoading(false);
        setSelectedClient((current) => {
          if (!current) return null;
          return list.find((item) => item.uid === current.uid) || null;
        });
      },
      (err) => {
        setError(translateFirebaseError(err));
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const metrics = useMemo(() => {
    let homologacao = 0;
    let instalacao = 0;
    let vistoriaNeoenergia = 0;
    let gerandoCreditos = 0;

    for (const c of clients) {
      const current = getCurrentStage(c.etapas);
      if (current.id === 'homologacao') homologacao++;
      else if (current.id === 'instalacao') instalacao++;
      else if (current.id === 'vistoria_neoenergia') vistoriaNeoenergia++;
      else if (current.id === 'geracao_creditos') gerandoCreditos++;
    }

    return {
      total: clients.length,
      homologacao,
      instalacao,
      vistoriaNeoenergia,
      gerandoCreditos,
    };
  }, [clients]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = onlyDigits(q);

    return clients.filter((client) => {
      if (stageFilter !== 'todos') {
        const active = getCurrentStage(client.etapas);
        if (active.id !== stageFilter) return false;
      }

      if (!q) return true;

      const protocol = getEffectiveProtocol(client).toLowerCase();
      const textMatch =
        client.nome.toLowerCase().includes(q) ||
        client.localInstalacao.toLowerCase().includes(q) ||
        client.email.toLowerCase().includes(q) ||
        client.contaContrato.toLowerCase().includes(q) ||
        protocol.includes(q);

      const cpfDigits = onlyDigits(client.cpf);
      const digitMatch = qDigits.length >= 3 && cpfDigits.includes(qDigits);

      return textMatch || digitMatch;
    });
  }, [clients, searchQuery, stageFilter]);

  const handleClientCreated = (_created: ClientProfile) => {
    // onSnapshot automatically inserts the newly created client in real time
  };

  const handleClientUpdated = (updated: ClientProfile) => {
    setSelectedClient(updated);
  };

  const handleClientDeleted = (_uid: string) => {
    setSelectedClient(null);
    setDeleteSuccessNotice('Cliente e acesso excluídos permanentemente do sistema.');
  };

  const kpiCards: Array<{
    label: string;
    value: number;
    filterValue: StageFilter;
    accentText: string;
    indicatorBg: string;
    activeRing: string;
  }> = [
    {
      label: 'Total de clientes',
      value: metrics.total,
      filterValue: 'todos',
      accentText: 'text-[#0F172A] dark:text-slate-100',
      indicatorBg: 'bg-slate-400 dark:bg-slate-500',
      activeRing: 'ring-2 ring-slate-400/50 dark:ring-white/25',
    },
    {
      label: 'Em Homologação',
      value: metrics.homologacao,
      filterValue: 'homologacao',
      accentText: 'text-[#0E6BA8] dark:text-sky-400',
      indicatorBg: 'bg-[#0E6BA8] dark:bg-sky-400',
      activeRing: 'ring-2 ring-[#0E6BA8]/40 dark:ring-sky-400/40',
    },
    {
      label: 'Em Instalação',
      value: metrics.instalacao,
      filterValue: 'instalacao',
      accentText: 'text-orange-600 dark:text-orange-400',
      indicatorBg: 'bg-orange-500 dark:bg-orange-400',
      activeRing: 'ring-2 ring-orange-500/40 dark:ring-orange-400/40',
    },
    {
      label: 'Vistoria Neoenergia',
      value: metrics.vistoriaNeoenergia,
      filterValue: 'vistoria_neoenergia',
      accentText: 'text-amber-600 dark:text-amber-400',
      indicatorBg: 'bg-amber-500 dark:bg-amber-400',
      activeRing: 'ring-2 ring-amber-500/40 dark:ring-amber-400/40',
    },
    {
      label: 'Gerando Créditos',
      value: metrics.gerandoCreditos,
      filterValue: 'geracao_creditos',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      indicatorBg: 'bg-emerald-500 dark:bg-emerald-400',
      activeRing: 'ring-2 ring-emerald-500/40 dark:ring-emerald-400/40',
    },
  ];

  const filterButtons: Array<{ id: StageFilter; label: string }> = [
    { id: 'todos', label: 'Todos' },
    ...STAGE_DEFINITIONS.map((def) => ({
      id: def.id as StageFilter,
      label: def.tituloCurto,
    })),
  ];

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#090E1A] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200 ease-out">
      <AmbientBackdrop />

      {/* Quiet Chrome Sticky Header (lightweight translucent surface for 60fps iOS scroll) */}
      <header className="sticky top-0 z-30 w-full safe-header-pt bg-white/95 dark:bg-[#0B1120]/95 border-b border-slate-200/70 dark:border-white/[0.06] transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogo size="sm" />
            <div className="hidden md:block min-w-0 pl-3 border-l border-slate-200/80 dark:border-white/[0.08]">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                Central de Atendimento
              </p>
              <p className="text-xs text-[#475569] dark:text-slate-400 truncate">
                {adminProfile.nome}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNewClientModal(true)}
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 text-white text-xs sm:text-sm font-semibold shadow-md shadow-orange-500/20 dark:shadow-orange-950/40 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              <PlusIcon className="w-4 h-4 shrink-0" />
              <span>
                Novo<span className="hidden min-[410px]:inline"> Cliente</span>
              </span>
            </button>
            <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sair da Central"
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
          Sem conexão com a internet. Reconecte para salvar alterações na Central.
        </div>
      )}

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9 pb-[calc(2.5rem+env(safe-area-inset-bottom))] space-y-6 overflow-x-clip">
        {/* Page Heading */}
        <div className="motion-fade-up">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Acompanhamento de Projetos
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400">
            Gerencie clientes, protocolos da Neoenergia (Celpe) e a fila de instalação com sincronização em tempo real.
          </p>
        </div>

        {/* KPI Summary Strip — balanced 2-col mobile (first card spans full width) to 5-col desktop */}
        <section
          aria-label="Resumo operacional"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
        >
          {kpiCards.map((card, idx) => {
            const isSelected = stageFilter === card.filterValue;
            return (
              <button
                key={card.label}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setStageFilter(card.filterValue)}
                className={`surface-card motion-btn relative text-left rounded-2xl p-4 sm:p-5 min-h-[96px] hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] ${
                  idx === 0 ? 'col-span-2 sm:col-span-1' : ''
                } ${isSelected ? card.activeRing : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-[#475569] dark:text-slate-400 leading-snug">
                    {card.label}
                  </p>
                  <span
                    aria-hidden="true"
                    className={`mt-1 w-5 h-1 rounded-full shrink-0 opacity-90 ${card.indicatorBg}`}
                  />
                </div>
                <p
                  className={`mt-3 font-display text-3xl sm:text-[2rem] font-extrabold tracking-tight tabular-nums leading-none ${card.accentText}`}
                >
                  {loading ? '—' : card.value}
                </p>
              </button>
            );
          })}
        </section>

        {/* Search & Stage Filters (mt-3, rounded-full, flex-wrap, 44px touch targets, no horizontal scroll) */}
        <section
          aria-label="Busca e filtros de clientes"
          className="surface-card rounded-2xl p-4 sm:p-5 transition-colors duration-200"
        >
          <div className="relative">
            <SearchIcon className="w-5 h-5 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome do cliente, CPF, endereço ou protocolo..."
              aria-label="Buscar clientes por nome, CPF ou local da instalação"
              className="w-full min-h-[46px] pl-11 pr-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-[#090E1A]/80 border border-slate-200/90 dark:border-white/[0.08] text-[16px] sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors duration-200 ease-out focus:outline-none focus:bg-white dark:focus:bg-[#090E1A] focus:border-orange-500 dark:focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar por etapa do projeto"
            className="mt-3 flex flex-wrap items-center gap-2"
          >
            {filterButtons.map((btn) => {
              const active = stageFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStageFilter(btn.id)}
                  className={`motion-btn box-border min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] ${
                    active
                      ? 'bg-[#0E6BA8] dark:bg-sky-500/20 border-[#0E6BA8] dark:border-sky-400/40 text-white dark:text-sky-300 shadow-xs'
                      : 'bg-slate-50/90 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-[#475569] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-white/[0.15]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Permanent Deletion Confirmation Notice */}
        {deleteSuccessNotice && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-50/90 dark:bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"
          >
            <div className="flex items-start gap-3 min-w-0">
              <CheckIcon className="w-5 h-5 shrink-0 mt-0.5" />
              <span className="font-medium">{deleteSuccessNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setDeleteSuccessNotice(null)}
              aria-label="Fechar aviso"
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-emerald-700/80 dark:text-emerald-300/80 hover:text-emerald-900 dark:hover:text-emerald-100 shrink-0 cursor-pointer"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200/90 dark:border-red-500/25 bg-red-50/90 dark:bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
          >
            <AlertIcon className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Erro ao sincronizar clientes</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Client List Container */}
        <section
          aria-label="Lista de clientes cadastrados"
          className="surface-card rounded-2xl overflow-hidden transition-colors duration-200"
        >
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-slate-100 tabular-nums">
              Clientes ({filteredClients.length})
            </h2>
            <span className="text-xs text-[#475569] dark:text-slate-400">
              Ordenado por data de fechamento
            </span>
          </div>

          {loading ? (
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="px-5 sm:px-6 py-4 animate-pulse flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 rounded-md bg-slate-200/80 dark:bg-white/[0.07]" />
                    <div className="h-3 w-72 max-w-full rounded-md bg-slate-200/60 dark:bg-white/[0.05]" />
                  </div>
                  <div className="h-6 w-24 rounded-md bg-slate-200/80 dark:bg-white/[0.07]" />
                </div>
              ))}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="px-6 py-16 text-center flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-center text-[#0E6BA8] dark:text-sky-400 mb-4">
                <UsersEmptyIcon className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-slate-100">
                {clients.length === 0
                  ? 'Nenhum cliente cadastrado ainda'
                  : 'Nenhum cliente encontrado'}
              </h3>
              <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-sm leading-relaxed">
                {clients.length === 0
                  ? 'Cadastre o primeiro cliente para liberar o acesso ao portal e acompanhar as 5 etapas em tempo real.'
                  : 'Nenhum projeto corresponde à busca ou ao filtro de etapa selecionado.'}
              </p>
              {clients.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setShowNewClientModal(true)}
                  className="motion-btn mt-6 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 text-white text-sm font-semibold shadow-md shadow-orange-500/20 cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4 shrink-0" />
                  <span>Cadastrar primeiro cliente</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStageFilter('todos');
                  }}
                  className="motion-btn mt-5 inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.09] bg-slate-50/90 dark:bg-white/[0.03] text-sm font-medium text-[#0E6BA8] dark:text-sky-400 hover:border-sky-500/40 cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {filteredClients.map((client) => {
                const current = getCurrentStage(client.etapas);
                const progress = getProjectProgressPercent(client.etapas);
                const completedStages = client.etapas.filter((s) => s.status === 'concluido').length;
                const stageBadgeLabel = STAGE_DEFINITIONS[current.ordem - 1].tituloCurto;
                const protocol = getEffectiveProtocol(client);
                const waHref = buildClientDirectWhatsAppUrl(
                  client.telefone,
                  `Olá, ${client.nome.trim().split(/\s+/)[0] || client.nome}! Aqui é da Central NowTech Energia Solar.`
                );

                return (
                  <li key={client.uid}>
                    <div className="px-4 sm:px-6 py-4 hover:bg-slate-50/90 dark:hover:bg-white/[0.025] transition-colors duration-150 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Client identity, stage badge & key metadata */}
                      <button
                        type="button"
                        onClick={() => setSelectedClient(client)}
                        className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] rounded-xl py-0.5"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-base font-bold text-[#0F172A] dark:text-slate-100 leading-snug">
                            {client.nome}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              current.status === 'concluido'
                                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                                : current.status === 'em_andamento'
                                  ? 'bg-orange-500/10 border-orange-500/25 text-orange-700 dark:text-orange-300'
                                  : 'bg-slate-100 dark:bg-white/[0.05] border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full ${
                                current.status === 'concluido'
                                  ? 'bg-emerald-500'
                                  : current.status === 'em_andamento'
                                    ? 'bg-orange-500'
                                    : 'bg-slate-400'
                              }`}
                            />
                            <span>{stageBadgeLabel}</span>
                          </span>
                          {client.potenciaKit && (
                            <span className="text-xs font-semibold text-[#0E6BA8] dark:text-sky-400 tabular-nums">
                              {client.potenciaKit}
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] dark:text-slate-400">
                          <span className="break-words">
                            {client.localInstalacao || 'Endereço pendente'}
                          </span>
                          {client.dataFechamento && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-white/15">·</span>
                              <span className="tabular-nums">
                                Fechamento{' '}
                                <strong className="font-medium text-[#0F172A] dark:text-slate-300">
                                  {formatDateBR(client.dataFechamento)}
                                </strong>
                              </span>
                            </>
                          )}
                          {protocol && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-white/15">·</span>
                              <span className="font-mono tabular-nums text-[#0E6BA8] dark:text-sky-400">
                                Prot. {protocol}
                              </span>
                            </>
                          )}
                          {client.cpf && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-white/15">·</span>
                              <span className="font-mono tabular-nums">CPF {client.cpf}</span>
                            </>
                          )}
                        </div>
                      </button>

                      {/* Mini progress (X/5) + direct actions */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3 sm:gap-4 shrink-0">
                        <div className="w-full sm:w-44">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#475569] dark:text-slate-400">
                              {getStageStatusLabel(current.status)}
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-slate-200">
                              {completedStages}/5
                            </span>
                          </div>
                          <div
                            role="progressbar"
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Progresso de ${client.nome}`}
                            className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.07] overflow-hidden"
                          >
                            <div
                              className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
                                progress === 100
                                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                                  : 'bg-gradient-to-r from-emerald-500 via-amber-500 to-orange-500'
                              }`}
                              style={{
                                transform: `scaleX(${progress / 100})`,
                              }}
                            />
                          </div>
                          {current.dataAtualizacao && (
                            <p className="mt-1 text-[11px] text-[#475569] dark:text-slate-400 tabular-nums">
                              Atualizado em {formatDateBR(current.dataAtualizacao)}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Chamar ${client.nome} no WhatsApp`}
                              title="Chamar no WhatsApp"
                              className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white"
                            >
                              <WhatsAppIcon className="w-5 h-5" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedClient(client)}
                            className="motion-btn box-border inline-flex items-center justify-center gap-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-50/90 dark:bg-white/[0.03] text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-slate-100 hover:border-slate-300 dark:hover:border-white/[0.16] cursor-pointer"
                          >
                            <span>Gerenciar</span>
                            <ChevronRightIcon className="w-4 h-4 shrink-0" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      {showNewClientModal && (
        <NewClientModal
          onClose={() => setShowNewClientModal(false)}
          onCreated={handleClientCreated}
        />
      )}

      {selectedClient && (
        <ClientDetailDrawer
          client={selectedClient}
          onClose={() => setSelectedClient(null)}
          onSaved={handleClientUpdated}
          onDeleted={handleClientDeleted}
        />
      )}
    </div>
  );
}
