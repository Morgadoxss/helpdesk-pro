// Tipos compartilhados entre o front (React) e o servidor (Express).

export type TicketStatus =
  | 'aberto'
  | 'em_atendimento'
  | 'aguardando'
  | 'resolvido'
  | 'fechado'

export type Priority = 'baixa' | 'media' | 'alta' | 'critica'

export type Category =
  | 'hardware'
  | 'software'
  | 'rede'
  | 'acesso'
  | 'impressora'
  | 'outro'

export const STATUS_LABELS: Record<TicketStatus, string> = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  aguardando: 'Aguardando usuário',
  resolvido: 'Resolvido',
  fechado: 'Fechado'
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  critica: 'Crítica'
}

export const CATEGORY_LABELS: Record<Category, string> = {
  hardware: 'Hardware',
  software: 'Software',
  rede: 'Rede',
  acesso: 'Acesso/Senha',
  impressora: 'Impressora',
  outro: 'Outro'
}

// SLA de resolução por prioridade, em horas.
export const SLA_HOURS: Record<Priority, number> = {
  critica: 4,
  alta: 8,
  media: 24,
  baixa: 72
}

export interface TicketEvent {
  id: string
  type: 'criado' | 'comentario' | 'status' | 'atribuicao' | 'solucao'
  author: string
  message: string
  createdAt: string
}

export interface Ticket {
  id: string
  number: number
  title: string
  description: string
  requester: string
  department: string
  category: Category
  priority: Priority
  status: TicketStatus
  assignee: string | null
  solution: string | null
  createdAt: string
  updatedAt: string
  resolvedAt: string | null
  slaPausedMs?: number
  slaPausedAt?: string | null
  events: TicketEvent[]
}

export interface StoreData {
  tickets: Ticket[]
  nextNumber: number
}

// Um dia da série temporal do dashboard (últimos 14 dias).
export interface SerieDia {
  /** Dia no formato yyyy-mm-dd (America/Sao_Paulo). */
  data: string
  /** Chamados criados no dia. */
  abertos: number
  /** Chamados resolvidos no dia. */
  resolvidos: number
  /** Atribuições a técnicos no dia (inícios de atendimento). */
  atendimentos: number
}

// Variação percentual dos últimos 7 dias vs. os 7 dias anteriores.
// null quando não há base de comparação (período anterior zerado).
export interface Variacoes {
  novos: number | null
  resolvidos: number | null
  tempoMedio: number | null
  atendimentos: number | null
}

export interface DashboardStats {
  abertos: number
  emAtendimento: number
  aguardando: number
  resolvidosHoje: number
  tempoMedioResolucaoHoras: number | null
  slaVencendo: number
  slaVencidos: number
  total: number
  // --- Dados dos gráficos (dashboard estilo Power BI) ---
  porStatus: Record<TicketStatus, number>
  porPrioridade: Record<Priority, number>
  porCategoria: Record<Category, number>
  /** Série dos últimos 14 dias (abertos x resolvidos x atendimentos). */
  serie14Dias: SerieDia[]
  /** Tempo médio de resolução (horas) por dia, alinhado à serie14Dias. */
  tempoMedioSerie14Dias: (number | null)[]
  /** % de chamados resolvidos dentro do SLA (null sem resolvidos). */
  slaCumpridoPct: number | null
  /** Quantos resolvidos entraram no cálculo do SLA cumprido. */
  slaAvaliados: number
  /** Quantos resolvidos ficaram dentro do prazo. */
  slaDentroDoPrazo: number
  variacoes: Variacoes
}

export const TECHNICIANS = [
  'Ana Beatriz',
  'Carlos Eduardo',
  'Fernanda Lima',
  'Rafael Santos'
]

export const DEPARTMENTS = [
  'Financeiro',
  'Recursos Humanos',
  'Vendas',
  'Operações',
  'Administrativo',
  'Diretoria'
]

export function slaDeadline(
  ticket: Pick<Ticket, 'createdAt' | 'priority'> &
    Partial<Pick<Ticket, 'status' | 'slaPausedMs' | 'slaPausedAt'>>,
  now: Date = new Date(),
): Date {
  const activePauseMs =
    ticket.status === 'aguardando' && ticket.slaPausedAt
      ? Math.max(0, now.getTime() - new Date(ticket.slaPausedAt).getTime())
      : 0
  const pausedMs = (ticket.slaPausedMs ?? 0) + activePauseMs
  return new Date(
    new Date(ticket.createdAt).getTime() +
      SLA_HOURS[ticket.priority] * 3600_000 +
      pausedMs,
  )
}

export function isOpen(ticket: Pick<Ticket, 'status'>): boolean {
  return (
    ticket.status === 'aberto' ||
    ticket.status === 'em_atendimento' ||
    ticket.status === 'aguardando'
  )
}

const SAO_PAULO_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function formatSaoPauloDate(date: Date): string {
  return SAO_PAULO_DATE_FMT.format(date)
}

export function shiftDateKey(dateKey: string, offsetDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays))
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  if (/[;"\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`
  }
  return safe
}

export function buildCsvDocument(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(sanitizeCsvCell).join(';'),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(';')),
  ]
  return `\ufeff${lines.join('\r\n')}\r\n`
}
