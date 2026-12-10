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
import { BrandLogo } from './BrandLogo';
import { ThemeToggle } from './ThemeToggle';
import { NewClientModal } from './NewClientModal';
import { ClientDetailDrawer } from './ClientDetailDrawer';
import {
  AlertIcon,
  ChevronRightIcon,
  LogoutIcon,
  PlusIcon,
  SearchIcon,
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
  };

  const kpiCards: Array<{
    label: string;
    value: number;
    filterValue: StageFilter;
    accentClass: string;
  }> = [
    {
      label: 'Total de clientes',
      value: metrics.total,
      filterValue: 'todos',
      accentClass: 'text-[#0F172A] dark:text-[#F1F5F9]',
    },
    {
      label: 'Em Homologação',
      value: metrics.homologacao,
      filterValue: 'homologacao',
      accentClass: 'text-[#0E6BA8] dark:text-[#2B95D6]',
    },
    {
      label: 'Em Instalação',
      value: metrics.instalacao,
      filterValue: 'instalacao',
      accentClass: 'text-[#F46B1E]',
    },
    {
      label: 'Vistoria Neoenergia',
      value: metrics.vistoriaNeoenergia,
      filterValue: 'vistoria_neoenergia',
      accentClass: 'text-[#D97706] dark:text-[#FBBF24]',
    },
    {
      label: 'Gerando Créditos',
      value: metrics.gerandoCreditos,
      filterValue: 'geracao_creditos',
      accentClass: 'text-[#16A34A]',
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
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 w-full border-b border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogo size="sm" />
            <div className="hidden md:block min-w-0 pl-2 border-l border-[#E2E8F0] dark:border-[#1E293B]">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                Central de Atendimento
              </p>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                {adminProfile.nome}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowNewClientModal(true)}
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-[#F46B1E] hover:bg-[#DC5912] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F46B1E]"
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
              className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#1E293B] bg-white dark:bg-[#111C2E] text-sm font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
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
          Sem conexão com a internet. Reconecte para salvar alterações na Central.
        </div>
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Page Heading */}
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Acompanhamento de Projetos
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            Gerencie clientes, protocolos da Neoenergia (Celpe) e a fila de instalação com sincronização em tempo real.
          </p>
        </div>

        {/* KPI Summary Strip */}
        <section
          aria-label="Resumo operacional"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
        >
          {kpiCards.map((card) => {
            const isSelected = stageFilter === card.filterValue;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => setStageFilter(card.filterValue)}
                className={`motion-btn text-left rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#111C2E] border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] ${
                  isSelected
                    ? 'border-[#0E6BA8] dark:border-[#2B95D6] ring-1 ring-[#0E6BA8]/25'
                    : 'border-[#E2E8F0] dark:border-[#1E293B] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                }`}
              >
                <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  {card.label}
                </p>
                <p
                  className={`mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums ${card.accentClass}`}
                >
                  {loading ? '—' : card.value}
                </p>
              </button>
            );
          })}
        </section>

        {/* Search & Stage Filters (mt-3, rounded-full, flex-wrap, no horizontal scroll) */}
        <section
          aria-label="Busca e filtros de clientes"
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] p-4 sm:p-5"
        >
          <div className="relative">
            <SearchIcon className="w-5 h-5 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nome do cliente, CPF, endereço ou protocolo..."
              aria-label="Buscar clientes por nome, CPF ou local da instalação"
              className="w-full min-h-[46px] pl-11 pr-4 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#CBD5E1] dark:border-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E6BA8] dark:focus:border-[#2B95D6] focus:ring-2 focus:ring-[#0E6BA8]/20"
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
                  onClick={() => setStageFilter(btn.id)}
                  className={`motion-btn box-border overflow-hidden min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] ${
                    active
                      ? 'bg-[#0E6BA8] border-[#0E6BA8] text-white'
                      : 'bg-[#F8FAFC] dark:bg-[#0B1220] border-[#E2E8F0] dark:border-[#1E293B] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#CBD5E1] dark:hover:border-[#334155]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300"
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
          className="rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[#1E293B] overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-center justify-between gap-3">
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Clientes ({filteredClients.length})
            </h2>
            <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Ordenado por data de fechamento
            </span>
          </div>

          {loading ? (
            <div className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="px-4 sm:px-6 py-4 animate-pulse flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 rounded bg-[#E2E8F0] dark:bg-[#1E293B]" />
                    <div className="h-3 w-72 max-w-full rounded bg-[#E2E8F0] dark:bg-[#1E293B]" />
                  </div>
                  <div className="h-6 w-20 rounded bg-[#E2E8F0] dark:bg-[#1E293B]" />
                </div>
              ))}
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {clients.length === 0
                  ? 'Nenhum cliente cadastrado ainda'
                  : 'Nenhum cliente encontrado para este filtro'}
              </p>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                {clients.length === 0
                  ? 'Cadastre o primeiro cliente para liberar o acesso ao Portal do Cliente e iniciar o acompanhamento das 5 etapas.'
                  : 'Tente limpar a busca ou selecionar outra etapa acima.'}
              </p>
              {clients.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setShowNewClientModal(true)}
                  className="motion-btn mt-5 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F46B1E] hover:bg-[#DC5912] text-white text-sm font-semibold cursor-pointer"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Cadastrar primeiro cliente</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStageFilter('todos');
                  }}
                  className="motion-btn mt-4 inline-flex items-center min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] text-sm font-medium text-[#0E6BA8] dark:text-[#2B95D6] cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {filteredClients.map((client) => {
                const current = getCurrentStage(client.etapas);
                const progress = getProjectProgressPercent(client.etapas);
                const protocol = getEffectiveProtocol(client);
                const waHref = buildClientDirectWhatsAppUrl(
                  client.telefone,
                  `Olá, ${client.nome.trim().split(/\s+/)[0] || client.nome}! Aqui é da Central NowTech Energia Solar.`
                );

                return (
                  <li key={client.uid}>
                    <div className="px-4 sm:px-6 py-4 hover:bg-[#F8FAFC] dark:hover:bg-[#0B1220]/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Main clickable area */}
                      <button
                        type="button"
                        onClick={() => setSelectedClient(client)}
                        className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E6BA8] rounded-lg"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {client.nome}
                          </span>
                          {client.potenciaKit && (
                            <span className="text-xs font-medium text-[#0E6BA8] dark:text-[#2B95D6] tabular-nums">
                              {client.potenciaKit}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                          <span>{client.localInstalacao || 'Endereço pendente'}</span>
                          {client.cpf && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">CPF {client.cpf}</span>
                            </>
                          )}
                          {client.dataFechamento && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                Fechamento {formatDateBR(client.dataFechamento)}
                              </span>
                            </>
                          )}
                          {protocol && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">Prot. {protocol}</span>
                            </>
                          )}
                        </div>
                      </button>

                      {/* Stage status, progress, and quick actions */}
                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-3 sm:gap-4 shrink-0">
                        <div className="min-w-[165px]">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-semibold ${
                                current.status === 'concluido'
                                  ? 'text-[#16A34A]'
                                  : current.status === 'em_andamento'
                                    ? 'text-[#D97706] dark:text-[#FBBF24]'
                                    : 'text-[#64748B] dark:text-[#94A3B8]'
                              }`}
                            >
                              {current.ordem}. {STAGE_DEFINITIONS[current.ordem - 1].tituloCurto}
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                              {progress}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                            <div
                              className="h-full w-full origin-left rounded-full"
                              style={{
                                transform: `scaleX(${progress / 100})`,
                                backgroundColor: progress === 100 ? '#16A34A' : '#F46B1E',
                              }}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            {getStageStatusLabel(current.status)}
                            {current.dataAtualizacao ? ` · ${formatDateBR(current.dataAtualizacao)}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Chamar ${client.nome} no WhatsApp`}
                              title="Chamar no WhatsApp"
                              className="motion-btn inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A] hover:bg-[#16A34A] hover:text-white"
                            >
                              <WhatsAppIcon className="w-5 h-5" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedClient(client)}
                            className="motion-btn box-border overflow-hidden inline-flex items-center justify-center gap-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0E6BA8] whitespace-nowrap cursor-pointer"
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
