import express from 'express'
import fs from 'fs'
import path from 'path'
import {
  Category,
  DashboardStats,
  DEPARTMENTS,
  isOpen,
  Priority,
  SerieDia,
  slaDeadline,
  STATUS_LABELS,
  StoreData,
  TECHNICIANS,
  Ticket,
  TicketStatus,
  Variacoes
} from '../shared/types'
import { seedStore } from './seed'

const app = express()
const PORT = Number(process.env.PORT || 3000)

app.use(express.json({ limit: '1mb' }))

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'store.json')

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

function loadStore(): StoreData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as StoreData
      if (Array.isArray(parsed.tickets)) return parsed
    }
  } catch {
    // arquivo corrompido: volta para o seed
  }
  const seeded = seedStore()
  saveStore(seeded)
  return seeded
}

function saveStore(data: StoreData): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2))
  } catch {
    // sem disco gravável, segue só em memória
  }
}

const store = loadStore()

const STATUSES: TicketStatus[] = [
  'aberto',
  'em_atendimento',
  'aguardando',
  'resolvido',
  'fechado'
]
const PRIORITIES: Priority[] = ['baixa', 'media', 'alta', 'critica']
const CATEGORIES: Category[] = [
  'hardware',
  'software',
  'rede',
  'acesso',
  'impressora',
  'outro'
]

function findTicket(id: string): Ticket | undefined {
  return store.tickets.find((t) => t.id === id || String(t.number) === id)
}

function addEvent(
  ticket: Ticket,
  type: Ticket['events'][number]['type'],
  author: string,
  message: string
): void {
  const now = new Date().toISOString()
  ticket.events.push({ id: uid(), type, author, message, createdAt: now })
  ticket.updatedAt = now
}

// ---------- API ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, tickets: store.tickets.length })
})

app.get('/api/meta', (_req, res) => {
  res.json({ technicians: TECHNICIANS, departments: DEPARTMENTS })
})

app.get('/api/stats', (_req, res) => {
  const now = new Date()
  // Limites de dia no fuso da empresa (America/Sao_Paulo), mesmo com o
  // servidor em UTC: "resolvidos hoje" e a série de 14 dias seguem o
  // calendário brasileiro.
  const spWallNow = new Date(
    now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' })
  )
  const tzOffsetMs =
    Math.round((spWallNow.getTime() - now.getTime()) / 60000) * 60000
  const startOfTodayWall = new Date(spWallNow)
  startOfTodayWall.setHours(0, 0, 0, 0)
  const startOfToday = new Date(startOfTodayWall.getTime() - tzOffsetMs)

  const resolved = store.tickets.filter((t) => t.resolvedAt)
  const avgHours =
    resolved.length > 0
      ? resolved.reduce(
          (sum, t) =>
            sum +
            (new Date(t.resolvedAt!).getTime() -
              new Date(t.createdAt).getTime()) /
              3600_000,
          0
        ) / resolved.length
      : null

  // SLA "vencendo": chamados abertos com menos de 25% do prazo restante.
  let slaVencendo = 0
  let slaVencidos = 0
  for (const t of store.tickets) {
    if (!isOpen(t)) continue
    const deadline = slaDeadline(t).getTime()
    const total = deadline - new Date(t.createdAt).getTime()
    const remaining = deadline - now.getTime()
    if (remaining < 0) slaVencidos += 1
    else if (remaining / total < 0.25) slaVencendo += 1
  }

  // --- Dados dos gráficos do dashboard (estilo Power BI) ---
  const porStatus = Object.fromEntries(
    STATUSES.map((s) => [
      s,
      store.tickets.filter((t) => t.status === s).length
    ])
  ) as Record<TicketStatus, number>
  const porPrioridade = Object.fromEntries(
    PRIORITIES.map((p) => [
      p,
      store.tickets.filter((t) => t.priority === p).length
    ])
  ) as Record<Priority, number>
  const porCategoria = Object.fromEntries(
    CATEGORIES.map((c) => [
      c,
      store.tickets.filter((t) => t.category === c).length
    ])
  ) as Record<Category, number>

  // Série dos últimos 14 dias: criados x resolvidos x atendimentos/dia.
  const dayWall = (offset: number): Date => {
    const d = new Date(startOfTodayWall)
    d.setDate(d.getDate() + offset)
    return d
  }
  const dayStart = (offset: number): Date =>
    new Date(dayWall(offset).getTime() - tzOffsetMs)
  const dayLabel = (offset: number): string => {
    const d = dayWall(offset)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }
  const inDay = (iso: string, start: Date, end: Date): boolean => {
    const t = new Date(iso).getTime()
    return t >= start.getTime() && t < end.getTime()
  }
  const serie14Dias: SerieDia[] = []
  const tempoMedioSerie14Dias: (number | null)[] = []
  for (let i = 13; i >= 0; i -= 1) {
    const start = dayStart(-i)
    const end = dayStart(-i + 1)
    const resolvidosNoDia = resolved.filter((t) =>
      inDay(t.resolvedAt!, start, end)
    )
    serie14Dias.push({
      data: dayLabel(-i),
      abertos: store.tickets.filter((t) => inDay(t.createdAt, start, end))
        .length,
      resolvidos: resolvidosNoDia.length,
      atendimentos: store.tickets.reduce(
        (sum, t) =>
          sum +
          t.events.filter(
            (ev) =>
              ev.type === 'atribuicao' && inDay(ev.createdAt, start, end)
          ).length,
        0
      )
    })
    tempoMedioSerie14Dias.push(
      resolvidosNoDia.length === 0
        ? null
        : Math.round(
            (resolvidosNoDia.reduce(
              (sum, t) =>
                sum +
                (new Date(t.resolvedAt!).getTime() -
                  new Date(t.createdAt).getTime()) /
                  3600_000,
              0
            ) /
              resolvidosNoDia.length) *
              10
          ) / 10
    )
  }

  // SLA cumprido: resolvidos dentro do prazo da prioridade.
  const slaDentroDoPrazo = resolved.filter(
    (t) => new Date(t.resolvedAt!).getTime() <= slaDeadline(t).getTime()
  ).length
  const slaCumpridoPct =
    resolved.length === 0
      ? null
      : Math.round((slaDentroDoPrazo / resolved.length) * 1000) / 10

  // Variações: últimos 7 dias vs. os 7 dias anteriores.
  const inicioAtual = dayStart(-6).getTime()
  const inicioAnterior = dayStart(-13).getTime()
  const noPeriodo = (iso: string, atual: boolean): boolean => {
    const t = new Date(iso).getTime()
    return atual
      ? t >= inicioAtual
      : t >= inicioAnterior && t < inicioAtual
  }
  const pctChange = (atual: number, anterior: number): number | null =>
    anterior === 0
      ? null
      : Math.round(((atual - anterior) / anterior) * 1000) / 10
  const countIn = (
    pick: (t: Ticket) => string | null,
    atual: boolean
  ): number =>
    store.tickets.filter((t) => {
      const iso = pick(t)
      return iso !== null && noPeriodo(iso, atual)
    }).length
  const atendimentosIn = (atual: boolean): number =>
    store.tickets.reduce(
      (sum, t) =>
        sum +
        t.events.filter(
          (ev) => ev.type === 'atribuicao' && noPeriodo(ev.createdAt, atual)
        ).length,
      0
    )
  const tempoMedioIn = (atual: boolean): number | null => {
    const list = resolved.filter((t) => noPeriodo(t.resolvedAt!, atual))
    if (list.length === 0) return null
    return (
      list.reduce(
        (sum, t) =>
          sum +
          (new Date(t.resolvedAt!).getTime() -
            new Date(t.createdAt).getTime()) /
            3600_000,
        0
      ) / list.length
    )
  }
  const tempoAtual = tempoMedioIn(true)
  const tempoAnterior = tempoMedioIn(false)
  const variacoes: Variacoes = {
    novos: pctChange(
      countIn((t) => t.createdAt, true),
      countIn((t) => t.createdAt, false)
    ),
    resolvidos: pctChange(
      countIn((t) => t.resolvedAt, true),
      countIn((t) => t.resolvedAt, false)
    ),
    tempoMedio:
      tempoAtual === null || tempoAnterior === null
        ? null
        : pctChange(tempoAtual, tempoAnterior),
    atendimentos: pctChange(atendimentosIn(true), atendimentosIn(false))
  }

  const stats: DashboardStats = {
    abertos: porStatus.aberto,
    emAtendimento: porStatus.em_atendimento,
    aguardando: porStatus.aguardando,
    resolvidosHoje: resolved.filter(
      (t) => new Date(t.resolvedAt!).getTime() >= startOfToday.getTime()
    ).length,
    tempoMedioResolucaoHoras:
      avgHours === null ? null : Math.round(avgHours * 10) / 10,
    slaVencendo,
    slaVencidos,
    total: store.tickets.length,
    porStatus,
    porPrioridade,
    porCategoria,
    serie14Dias,
    tempoMedioSerie14Dias,
    slaCumpridoPct,
    slaAvaliados: resolved.length,
    slaDentroDoPrazo,
    variacoes
  }
  res.json(stats)
})

app.get('/api/tickets', (req, res) => {
  const { q, status, priority, category, assignee } = req.query as Record<
    string,
    string | undefined
  >
  let list = [...store.tickets]
  if (status) list = list.filter((t) => t.status === status)
  if (priority) list = list.filter((t) => t.priority === priority)
  if (category) list = list.filter((t) => t.category === category)
  if (assignee === 'sem-tecnico') list = list.filter((t) => !t.assignee)
  else if (assignee) list = list.filter((t) => t.assignee === assignee)
  if (q) {
    const needle = q
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    list = list.filter((t) =>
      [t.title, t.description, t.requester, t.department, `#${t.number}`]
        .join(' ')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(needle)
    )
  }
  // Mais recentes primeiro; críticos e altos sobem dentro do mesmo dia.
  const weight: Record<Priority, number> = {
    critica: 0,
    alta: 1,
    media: 2,
    baixa: 3
  }
  list.sort(
    (a, b) =>
      Number(isOpen(b)) - Number(isOpen(a)) ||
      weight[a.priority] - weight[b.priority] ||
      b.createdAt.localeCompare(a.createdAt)
  )
  res.json(list)
})

app.get('/api/tickets/:id', (req, res) => {
  const ticket = findTicket(req.params.id)
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' })
  res.json(ticket)
})

app.post('/api/tickets', (req, res) => {
  const { title, description, requester, department, category, priority } =
    req.body ?? {}
  if (!title?.trim() || !description?.trim() || !requester?.trim()) {
    return res
      .status(400)
      .json({ error: 'Título, descrição e solicitante são obrigatórios' })
  }
  const ticket: Ticket = {
    id: uid(),
    number: store.nextNumber,
    title: String(title).trim(),
    description: String(description).trim(),
    requester: String(requester).trim(),
    department: DEPARTMENTS.includes(department) ? department : 'Administrativo',
    category: CATEGORIES.includes(category) ? category : 'outro',
    priority: PRIORITIES.includes(priority) ? priority : 'media',
    status: 'aberto',
    assignee: null,
    solution: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    resolvedAt: null,
    events: []
  }
  store.nextNumber += 1
  addEvent(ticket, 'criado', ticket.requester, 'Chamado aberto.')
  store.tickets.push(ticket)
  saveStore(store)
  res.status(201).json(ticket)
})

app.post('/api/tickets/:id/comments', (req, res) => {
  const ticket = findTicket(req.params.id)
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' })
  const { author, message } = req.body ?? {}
  if (!message?.trim()) {
    return res.status(400).json({ error: 'Comentário vazio' })
  }
  addEvent(
    ticket,
    'comentario',
    String(author || 'Técnico').trim(),
    String(message).trim()
  )
  saveStore(store)
  res.json(ticket)
})

app.patch('/api/tickets/:id', (req, res) => {
  const ticket = findTicket(req.params.id)
  if (!ticket) return res.status(404).json({ error: 'Chamado não encontrado' })
  const { status, assignee, priority, solution, author } = req.body ?? {}
  const who = String(author || 'Técnico').trim()

  if (assignee !== undefined && assignee !== ticket.assignee) {
    ticket.assignee = assignee ? String(assignee) : null
    addEvent(
      ticket,
      'atribuicao',
      who,
      ticket.assignee
        ? `Chamado atribuído a ${ticket.assignee}.`
        : 'Chamado ficou sem técnico responsável.'
    )
    if (ticket.assignee && ticket.status === 'aberto') {
      ticket.status = 'em_atendimento'
    }
  }

  if (priority !== undefined && PRIORITIES.includes(priority)) {
    ticket.priority = priority
  }

  if (status !== undefined && STATUSES.includes(status) && status !== ticket.status) {
    ticket.status = status
    if (status === 'resolvido' || status === 'fechado') {
      ticket.resolvedAt = ticket.resolvedAt ?? new Date().toISOString()
      if (solution?.trim()) {
        ticket.solution = String(solution).trim()
        addEvent(ticket, 'solucao', who, ticket.solution)
      }
    } else {
      // Reabertura limpa a resolução anterior.
      ticket.resolvedAt = null
      ticket.solution = null
    }
    addEvent(
      ticket,
      'status',
      who,
      `Status alterado para "${STATUS_LABELS[status as TicketStatus]}".`
    )
  } else if (solution?.trim() && ticket.status === 'resolvido') {
    ticket.solution = String(solution).trim()
    addEvent(ticket, 'solucao', who, ticket.solution)
  }

  ticket.updatedAt = new Date().toISOString()
  saveStore(store)
  res.json(ticket)
})

// Serve o front compilado (produção).
const distDir = path.join(__dirname, '..', '..', 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
} else {
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      message: 'HelpDesk Pro — API no ar. Faça o build do frontend para ver o site.'
    })
  })
}

app.listen(PORT, () => {
  console.log(`HelpDesk Pro rodando na porta ${PORT}`)
})
