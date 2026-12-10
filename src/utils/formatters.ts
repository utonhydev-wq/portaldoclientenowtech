import { NOWTECH_WHATSAPP_NUMBER } from '../types/solar';

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function maskCPF(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function maskPhoneBR(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function formatDateBR(dateStr?: string): string {
  if (!dateStr) return '—';
  const clean = dateStr.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return clean;
}

export function generateSecurePassword(length = 10): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const numbers = '23456789';
  const symbols = '@#$%';
  const all = upper + lower + numbers + symbols;

  const pick = (pool: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return pool[arr[0] % pool.length];
  };

  const chars = [pick(upper), pick(lower), pick(numbers), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function buildSupportWhatsAppUrl(clientName: string, currentStageTitle: string): string {
  const text = `Olá, equipe NowTech Solar! Sou ${clientName} e gostaria de tirar uma dúvida sobre o meu projeto (Etapa atual: ${currentStageTitle}).`;
  return `https://wa.me/${NOWTECH_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function buildClientDirectWhatsAppUrl(phone: string, message?: string): string | null {
  const digits = onlyDigits(phone);
  if (digits.length < 10) return null;
  const fullNumber = digits.startsWith('55') ? digits : `55${digits}`;
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${fullNumber}${query}`;
}

export function buildCredentialsWhatsAppMessage(params: {
  nome: string;
  email: string;
  senha: string;
  portalUrl: string;
}): string {
  const firstName = params.nome.trim().split(/\s+/)[0] || params.nome;
  return [
    `Olá, ${firstName}!`,
    `Seu acesso ao *Portal do Cliente NowTech Energia Solar* já está liberado para você acompanhar cada etapa do seu sistema solar.`,
    '',
    `*Link do Portal:* ${params.portalUrl}`,
    `*Login (E-mail):* ${params.email}`,
    `*Senha de acesso:* ${params.senha}`,
    '',
    `Dica: ao abrir o link no celular, você pode tocar em *"Baixar App"* para salvar o portal na tela inicial.`,
  ].join('\n');
}
