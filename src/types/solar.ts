export type UserRole = 'admin' | 'client';

export type StageId =
  | 'vistoria_tecnica'
  | 'homologacao'
  | 'instalacao'
  | 'vistoria_neoenergia'
  | 'geracao_creditos';

export type StageStatus = 'concluido' | 'em_andamento' | 'pendente';

export interface StageDefinition {
  id: StageId;
  ordem: number;
  titulo: string;
  tituloCurto: string;
  descricao: string;
  prazoDestaque?: string;
}

export interface ProjectStage {
  id: StageId;
  ordem: number;
  titulo: string;
  status: StageStatus;
  dataAtualizacao: string;
  observacao: string;
  protocolo?: string;
}

export interface ClientProfile {
  uid: string;
  role: UserRole;
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  email: string;
  localInstalacao: string;
  contaContrato: string;
  potenciaKit: string;
  dataFechamento: string;
  protocoloHomologacao: string;
  observacoesInternas?: string;
  etapaAtual: number;
  etapas: ProjectStage[];
  createdAt?: string;
  updatedAt?: string;
}

export interface NewClientFormData {
  email: string;
  senha: string;
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  localInstalacao: string;
  contaContrato: string;
  potenciaKit: string;
  dataFechamento: string;
  observacoesInternas: string;
}

export const NOWTECH_LOGO_PATH = '/assets/aistudio/logo_do_sistema_b3e038cb.png';
export const NOWTECH_WHATSAPP_NUMBER = '5581996013352';
export const NOWTECH_WHATSAPP_DISPLAY = '(81) 99601-3352';

export const STAGE_DEFINITIONS: readonly StageDefinition[] = [
  {
    id: 'vistoria_tecnica',
    ordem: 1,
    titulo: 'Vistoria Técnica',
    tituloCurto: 'Vistoria Técnica',
    descricao:
      'Levantamento técnico no local, análise do telhado e conferência do padrão de entrada pela equipe NowTech.',
  },
  {
    id: 'homologacao',
    ordem: 2,
    titulo: 'Entrada na Homologação',
    tituloCurto: 'Homologação',
    descricao:
      'Protocolo do projeto elétrico e documentação junto à distribuidora. Prazo estimado de análise e aprovação: até 45 dias.',
    prazoDestaque: 'Prazo estimado: até 45 dias',
  },
  {
    id: 'instalacao',
    ordem: 3,
    titulo: 'Instalação do Sistema',
    tituloCurto: 'Instalação',
    descricao:
      'Agendamento e execução da instalação física dos módulos e inversor seguindo a ordem de fechamento de cada cliente.',
    prazoDestaque: 'Ordem de fechamento do contrato',
  },
  {
    id: 'vistoria_neoenergia',
    ordem: 4,
    titulo: 'Vistoria da Neoenergia (Celpe) e Troca do Medidor',
    tituloCurto: 'Vistoria Neoenergia',
    descricao:
      'Solicitação de vistoria à distribuidora para inspeção e troca pelo medidor bidirecional. Prazo regulamentar de até 5 dias úteis para ida ao local (baixa tensão).',
    prazoDestaque: 'Prazo regulamentar: até 5 dias úteis',
  },
  {
    id: 'geracao_creditos',
    ordem: 5,
    titulo: 'Geração de Créditos Ativa',
    tituloCurto: 'Gerando Créditos',
    descricao:
      'Após a aprovação da vistoria e conexão do medidor bidirecional, o sistema já está operando e gerando créditos de energia.',
  },
] as const;

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialStages(todayDate?: string): ProjectStage[] {
  const dateStr = todayDate || getTodayIsoDate();
  return STAGE_DEFINITIONS.map((def, index) => ({
    id: def.id,
    ordem: def.ordem,
    titulo: def.titulo,
    status: index === 0 ? 'em_andamento' : 'pendente',
    dataAtualizacao: index === 0 ? dateStr : '',
    observacao: '',
    ...(def.id === 'homologacao' ? { protocolo: '' } : {}),
  }));
}

function parseStageStatus(raw: unknown): StageStatus {
  if (raw === 'concluido' || raw === 'concluida') return 'concluido';
  if (raw === 'em_andamento') return 'em_andamento';
  return 'pendente';
}

export function normalizeStages(rawStages?: Partial<ProjectStage>[]): ProjectStage[] {
  const map = new Map<string, Partial<ProjectStage>>();
  if (Array.isArray(rawStages)) {
    for (const s of rawStages) {
      if (s && s.id) {
        map.set(s.id, s);
      }
    }
  }
  return STAGE_DEFINITIONS.map((def) => {
    const existing = map.get(def.id);
    return {
      id: def.id,
      ordem: def.ordem,
      titulo: def.titulo,
      status: parseStageStatus(existing?.status),
      dataAtualizacao: typeof existing?.dataAtualizacao === 'string' ? existing.dataAtualizacao : '',
      observacao: typeof existing?.observacao === 'string' ? existing.observacao : '',
      ...(def.id === 'homologacao'
        ? { protocolo: typeof existing?.protocolo === 'string' ? existing.protocolo : '' }
        : {}),
    };
  });
}

export function getCurrentStage(etapas: ProjectStage[]): ProjectStage {
  const normalized = normalizeStages(etapas);
  const inProgress = normalized.find((s) => s.status === 'em_andamento');
  if (inProgress) return inProgress;

  const lastCompletedIndex = [...normalized]
    .reverse()
    .findIndex((s) => s.status === 'concluido');

  if (lastCompletedIndex !== -1) {
    const actualIdx = normalized.length - 1 - lastCompletedIndex;
    if (actualIdx === normalized.length - 1) {
      return normalized[actualIdx];
    }
    return normalized[actualIdx + 1];
  }

  return normalized[0];
}

export function computeEtapaAtual(etapas: ProjectStage[]): number {
  return getCurrentStage(etapas).ordem;
}

export function getProjectProgressPercent(etapas: ProjectStage[]): number {
  const normalized = normalizeStages(etapas);
  let score = 0;
  for (const etapa of normalized) {
    if (etapa.status === 'concluido') {
      score += 20;
    } else if (etapa.status === 'em_andamento') {
      score += 10;
    }
  }
  return Math.min(100, Math.max(0, score));
}

export function advanceProjectStages(etapas: ProjectStage[]): ProjectStage[] {
  const today = getTodayIsoDate();
  const next = normalizeStages(etapas).map((s) => ({ ...s }));

  const inProgressIdx = next.findIndex((s) => s.status === 'em_andamento');
  if (inProgressIdx !== -1) {
    next[inProgressIdx].status = 'concluido';
    next[inProgressIdx].dataAtualizacao = today;
    if (inProgressIdx + 1 < next.length) {
      next[inProgressIdx + 1].status = 'em_andamento';
      next[inProgressIdx + 1].dataAtualizacao = today;
    }
    return next;
  }

  const firstPendingIdx = next.findIndex((s) => s.status === 'pendente');
  if (firstPendingIdx !== -1) {
    next[firstPendingIdx].status = 'em_andamento';
    next[firstPendingIdx].dataAtualizacao = today;
  }

  return next;
}

export function getStageStatusLabel(status: StageStatus): string {
  switch (status) {
    case 'concluido':
      return 'Concluída';
    case 'em_andamento':
      return 'Em andamento';
    default:
      return 'Pendente';
  }
}

export function getEffectiveProtocol(client: ClientProfile): string {
  const homStage = normalizeStages(client.etapas).find((s) => s.id === 'homologacao');
  return (homStage?.protocolo || client.protocoloHomologacao || '').trim();
}
