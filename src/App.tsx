import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CATEGORY_LABELS,
  Category,
  DashboardStats,
  isOpen,
  PRIORITY_LABELS,
  Priority,
  SLA_HOURS,
  slaDeadline,
  STATUS_LABELS,
  Ticket,
  TicketStatus
} from '../shared/types'
import {
  addComment,
  createTicket,
  fetchMeta,
  fetchStats,
  fetchTickets,
  updateTicket
} from './api'
import {
  AreaLineChart,
  ChartCard,
  ChartDatum,
  ColumnChart,
  DonutChart,
  GaugeChart,
  HorizontalBars,
  KpiCard,
  PBI
} from './charts'

const STATUS_STYLES: Record<TicketStatus, string> = {
  aberto: 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300',
  em_atendimento:
    'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  aguardando:
    'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300',
  resolvido:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  fechado: 'bg-slate-200 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300'
}

const PRIORITY_STYLES: Record<Priority, string> = {
  baixa: 'bg-slate-100 text-slate-600 dark:bg-slate-500/20 dark:text-slate-300',
  media: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  alta: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300',
  critica: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300'
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`
  if (hours < 48) return `${hours.toFixed(hours % 1 === 0 ? 0 : 1)}h`
  return `${(hours / 24).toFixed(1)} dias`
}

// Indicador de SLA: prazo restante, vencendo (menos de 25%) ou vencido.
function SlaBadge({ ticket }: { ticket: Ticket }) {
  if (!isOpen(ticket)) {
    return (
      <span className="text-xs font-semibold text-[var(--cc-muted)]">
        SLA {SLA_HOURS[ticket.priority]}h
      </span>
    )
  }
  const deadline = slaDeadline(ticket).getTime()
  const total = deadline - new Date(ticket.createdAt).getTime()
  const remaining = deadline - Date.now()
  if (remaining < 0) {
    return (
      <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-extrabold text-white">
        SLA vencido há {formatDuration(-remaining / 3600_000)}
      </span>
    )
  }
  const pct = remaining / total
  const urgent = pct < 0.25
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
        urgent
          ? 'bg-amber-500 text-white'
          : 'bg-[var(--cc-surface2)] text-[var(--cc-muted)]'
      }`}
    >
      SLA: {formatDuration(remaining / 3600_000)} restantes
    </span>
  )
}

function Badge({ className, children }: { className: string; children: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${className}`}>
      {children}
    </span>
  )
}

const inputCls =
  'w-full rounded-xl border border-[var(--cc-border)] bg-[var(--cc-surface)] px-3 py-2.5 text-sm font-semibold text-[var(--cc-text)] outline-none focus:border-[var(--cc-accent)] focus:ring-2 focus:ring-[var(--cc-accent)]/30'
const labelCls =
  'mb-1 block text-xs font-extrabold uppercase tracking-wide text-[var(--cc-muted)]'

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  )
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [technicians, setTechnicians] = useState<string[]>([])
  const [departments, setDepartments] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [category, setCategory] = useState('')
  const [assignee, setAssignee] = useState('')

  const [selected, setSelected] = useState<Ticket | null>(null)
  const [showNew, setShowNew] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('helpdesk-pro-theme', theme)
    } catch {
      // sem localStorage, tema vale só na sessão
    }
  }, [theme])

  const reload = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([
        fetchTickets({ q, status, priority, category, assignee }),
        fetchStats()
      ])
      setTickets(list)
      setStats(s)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar chamados')
    } finally {
      setLoading(false)
    }
  }, [q, status, priority, category, assignee])

  useEffect(() => {
    const t = setTimeout(reload, q ? 300 : 0)
    return () => clearTimeout(t)
  }, [reload, q])

  useEffect(() => {
    fetchMeta()
      .then((m) => {
        setTechnicians(m.technicians)
        setDepartments(m.departments)
      })
      .catch(() => {})
  }, [])

  const activeFilters = [status, priority, category, assignee].filter(Boolean).length

  // Dados dos gráficos do dashboard (estilo Power BI), vindos de /api/stats.
  const chartData = useMemo(() => {
    if (!stats) return null
    const statusColors: Record<TicketStatus, string> = {
      aberto: PBI.blue,
      em_atendimento: PBI.orange,
      aguardando: PBI.purple,
      resolvido: PBI.teal,
      fechado: PBI.gray
    }
    const priorityColors: Record<Priority, string> = {
      baixa: PBI.teal,
      media: PBI.blue,
      alta: PBI.orange,
      critica: PBI.red
    }
    const categoryColors: Record<Category, string> = {
      hardware: PBI.blue,
      software: PBI.purple,
      rede: PBI.teal,
      acesso: PBI.orange,
      impressora: PBI.pink,
      outro: PBI.gray
    }
    const porStatus: ChartDatum[] = (
      Object.keys(STATUS_LABELS) as TicketStatus[]
    ).map((s) => ({
      label: STATUS_LABELS[s],
      value: stats.porStatus?.[s] ?? 0,
      color: statusColors[s]
    }))
    const porPrioridade: ChartDatum[] = (
      ['baixa', 'media', 'alta', 'critica'] as Priority[]
    ).map((p) => ({
      label: PRIORITY_LABELS[p],
      value: stats.porPrioridade?.[p] ?? 0,
      color: priorityColors[p]
    }))
    const porCategoria: ChartDatum[] = (
      Object.keys(CATEGORY_LABELS) as Category[]
    ).map((c) => ({
      label: CATEGORY_LABELS[c],
      value: stats.porCategoria?.[c] ?? 0,
      color: categoryColors[c]
    }))
    const serie = stats.serie14Dias ?? []
    return { porStatus, porPrioridade, porCategoria, serie }
  }, [stats])

  const emAberto = stats
    ? stats.abertos + stats.emAtendimento + stats.aguardando
    : 0

  return (
    <div className="min-h-screen bg-[var(--cc-bg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--cc-border)] bg-[var(--cc-surface)] shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#2563EB] text-white sm:h-10 sm:w-10">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 12.5l5 5L20 6.5" />
              </svg>
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold leading-tight tracking-[-0.02em] sm:text-2xl">
                HelpDesk Pro
              </h1>
              <p className="hidden text-xs font-semibold text-[var(--cc-muted)] sm:block">
                Central de chamados de suporte de TI
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cc-surface2)] text-base font-bold text-[var(--cc-muted)] ring-1 ring-[var(--cc-border)]"
            >
              {theme === 'dark' ? '☀' : '☾'}
            </button>
            <button
              onClick={() => setShowNew(true)}
              className="rounded-xl bg-[#2563EB] px-3.5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#1D4ED8] active:scale-[0.98] sm:px-5"
            >
              + Abrir chamado
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 pb-16 pt-4 sm:px-4">
        {/* Dashboard estilo Power BI: KPIs + gráficos */}
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-extrabold tracking-[-0.01em]">
            Visão geral
          </h2>
          {stats && (
            <p className="text-xs font-semibold text-[var(--cc-muted)]">
              {stats.total} chamados no total · tendência dos últimos 14 dias
            </p>
          )}
        </div>

        <section
          aria-label="Indicadores"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        >
          {stats && chartData ? (
            <>
              <KpiCard
                label="Abertos"
                value={stats.abertos}
                accent={PBI.blue}
                delta={stats.variacoes?.novos}
                deltaLabel="Novos chamados: últimos 7 dias vs. 7 dias anteriores"
                sparkline={chartData.serie.map((d) => d.abertos)}
                sparklineFormat={(v) => `${v} novos no dia`}
                sublabel="novos vs. 7d anteriores"
              />
              <KpiCard
                label="Em atendimento"
                value={stats.emAtendimento}
                accent={PBI.orange}
                delta={stats.variacoes?.atendimentos}
                deltaLabel="Atendimentos iniciados: últimos 7 dias vs. 7 dias anteriores"
                sparkline={chartData.serie.map((d) => d.atendimentos)}
                sparklineFormat={(v) => `${v} atendimentos no dia`}
                sublabel="atendimentos vs. 7d anteriores"
              />
              <KpiCard
                label="Aguardando usuário"
                value={stats.aguardando}
                accent={PBI.purple}
                sublabel={
                  emAberto > 0
                    ? `${Math.round((stats.aguardando / emAberto) * 100)}% dos ${emAberto} chamados em aberto`
                    : 'nenhum chamado em aberto'
                }
              />
              <KpiCard
                label="Resolvidos hoje"
                value={stats.resolvidosHoje}
                accent={PBI.teal}
                delta={stats.variacoes?.resolvidos}
                deltaLabel="Resolvidos: últimos 7 dias vs. 7 dias anteriores"
                sparkline={chartData.serie.map((d) => d.resolvidos)}
                sparklineFormat={(v) => `${v} resolvidos no dia`}
                sublabel="resolvidos vs. 7d anteriores"
              />
              <KpiCard
                label="Tempo médio de resolução"
                value={
                  stats.tempoMedioResolucaoHoras === null
                    ? '—'
                    : formatDuration(stats.tempoMedioResolucaoHoras)
                }
                accent={PBI.navy}
                delta={stats.variacoes?.tempoMedio}
                deltaLabel="Tempo médio: últimos 7 dias vs. 7 dias anteriores (menor é melhor)"
                invertDelta
                sparkline={stats.tempoMedioSerie14Dias ?? []}
                sparklineFormat={(v) => `média de ${formatDuration(v)} no dia`}
                sublabel="vs. 7d anteriores · menor é melhor"
              />
              <KpiCard
                label="SLA vencendo / vencidos"
                value={`${stats.slaVencendo} / ${stats.slaVencidos}`}
                accent={stats.slaVencidos > 0 ? PBI.red : PBI.yellow}
                sublabel={
                  stats.slaVencidos > 0
                    ? 'chamados fora do prazo precisam de atenção'
                    : 'nenhum chamado com SLA vencido'
                }
              />
            </>
          ) : (
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="cc-card h-[132px] animate-pulse"
                aria-hidden="true"
              />
            ))
          )}
        </section>

        {stats && chartData && (
          <section
            aria-label="Gráficos"
            className="mt-2.5 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3"
          >
            <ChartCard
              title="Abertos x resolvidos"
              subtitle="Chamados criados e resolvidos por dia · últimos 14 dias"
              className="md:col-span-2"
            >
              <AreaLineChart
                labels={chartData.serie.map((d) => {
                  const [, month, day] = d.data.split('-')
                  return `${day}/${month}`
                })}
                series={[
                  {
                    label: 'Abertos',
                    color: PBI.blue,
                    values: chartData.serie.map((d) => d.abertos)
                  },
                  {
                    label: 'Resolvidos',
                    color: PBI.teal,
                    values: chartData.serie.map((d) => d.resolvidos)
                  }
                ]}
              />
            </ChartCard>
            <ChartCard
              title="Chamados por status"
              subtitle="Distribuição atual da fila"
            >
              <DonutChart
                data={chartData.porStatus}
                centerLabel="chamados no total"
              />
            </ChartCard>
            <ChartCard
              title="Chamados por prioridade"
              subtitle="Volume por nível de urgência"
            >
              <ColumnChart data={chartData.porPrioridade} />
            </ChartCard>
            <ChartCard
              title="Chamados por categoria"
              subtitle="Tipos de problema mais frequentes"
            >
              <HorizontalBars data={chartData.porCategoria} />
            </ChartCard>
            <ChartCard
              title="SLA cumprido"
              subtitle="Resolvidos dentro do prazo da prioridade"
            >
              <GaugeChart
                valuePct={stats.slaCumpridoPct ?? null}
                targetPct={90}
                detail={
                  stats.slaAvaliados > 0
                    ? `${stats.slaDentroDoPrazo} de ${stats.slaAvaliados} resolvidos dentro do prazo`
                    : 'nenhum chamado resolvido ainda'
                }
              />
            </ChartCard>
          </section>
        )}

        {/* Busca e filtros */}
        <section className="cc-card mt-5 p-3.5">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por título, solicitante, departamento ou #número…"
            className={inputCls}
            type="search"
          />
          <div className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <div>
              <label className={labelCls} htmlFor="f-status">Status</label>
              <select id="f-status" value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
                <option value="">Todos</option>
                {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="f-priority">Prioridade</label>
              <select id="f-priority" value={priority} onChange={(e) => setPriority(e.target.value)} className={inputCls}>
                <option value="">Todas</option>
                {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="f-category">Categoria</label>
              <select id="f-category" value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
                <option value="">Todas</option>
                {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="f-assignee">Técnico</label>
              <select id="f-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)} className={inputCls}>
                <option value="">Todos</option>
                <option value="sem-tecnico">Sem técnico</option>
                {technicians.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          {activeFilters > 0 && (
            <button
              onClick={() => {
                setStatus('')
                setPriority('')
                setCategory('')
                setAssignee('')
              }}
              className="mt-3 rounded-lg bg-[var(--cc-surface2)] px-3 py-1.5 text-xs font-extrabold text-[var(--cc-accent)] ring-1 ring-[var(--cc-border)]"
            >
              Limpar filtros ({activeFilters})
            </button>
          )}
        </section>

        {/* Lista */}
        <section aria-label="Chamados" className="mt-5">
          <h2 className="text-base font-extrabold">
            Chamados{' '}
            <span className="font-bold text-[var(--cc-muted)]">({tickets.length})</span>
          </h2>
          {error && (
            <p className="mt-3 rounded-xl bg-red-100 px-4 py-3 text-sm font-bold text-red-800 dark:bg-red-500/20 dark:text-red-300">
              {error}
            </p>
          )}
          {loading ? (
            <p className="mt-6 text-center text-sm font-bold text-[var(--cc-muted)]">
              Carregando chamados…
            </p>
          ) : tickets.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed border-[var(--cc-border)] bg-[var(--cc-surface)] px-4 py-10 text-center text-sm font-bold text-[var(--cc-muted)]">
              Nenhum chamado encontrado com esses filtros.
            </p>
          ) : (
            <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
              {tickets.map((t) => (
                <li key={t.id}>
                  <button
                    onClick={() => setSelected(t)}
                    className="cc-card w-full p-4 text-left transition hover:border-[var(--cc-accent)] active:scale-[0.995]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-extrabold text-[var(--cc-accent)]">
                        #{t.number}
                      </p>
                      <SlaBadge ticket={t} />
                    </div>
                    <p className="mt-1 font-extrabold leading-snug">{t.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm font-medium text-[var(--cc-muted)]">
                      {t.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge className={STATUS_STYLES[t.status]}>
                        {STATUS_LABELS[t.status]}
                      </Badge>
                      <Badge className={PRIORITY_STYLES[t.priority]}>
                        {PRIORITY_LABELS[t.priority]}
                      </Badge>
                      <Badge className="bg-[var(--cc-surface2)] text-[var(--cc-muted)]">
                        {CATEGORY_LABELS[t.category]}
                      </Badge>
                    </div>
                    <p className="mt-3 text-xs font-semibold text-[var(--cc-muted)]">
                      {t.requester} · {t.department} ·{' '}
                      {t.assignee ? `Técnico: ${t.assignee}` : 'Sem técnico'} ·{' '}
                      {formatDateTime(t.createdAt)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="mt-10 text-center text-xs font-semibold text-[var(--cc-muted)]">
          HelpDesk Pro — projeto de portfólio de Guilherme Broggio Sousa (Morgadoxss). SLA por prioridade:
          Crítica 4h · Alta 8h · Média 24h · Baixa 72h. Demonstração — dados de exemplo salvos neste
          navegador.
        </footer>
      </main>

      {selected && (
        <TicketDetail
          ticket={selected}
          technicians={technicians}
          onClose={() => setSelected(null)}
          onChange={(updated) => {
            setSelected(updated)
            reload()
          }}
        />
      )}
      {showNew && (
        <NewTicket
          departments={departments}
          onClose={() => setShowNew(false)}
          onCreated={(created) => {
            setShowNew(false)
            reload()
            setSelected(created)
          }}
        />
      )}
    </div>
  )
}

function Modal({
  title,
  onClose,
  children
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[var(--cc-surface)] p-5 shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold leading-tight">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cc-surface2)] text-base font-extrabold text-[var(--cc-muted)]"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function NewTicket({
  departments,
  onClose,
  onCreated
}: {
  departments: string[]
  onClose: () => void
  onCreated: (t: Ticket) => void
}) {
  const [form, setForm] = useState({
    requester: '',
    department: departments[0] ?? 'Administrativo',
    category: 'outro' as Category,
    priority: 'media' as Priority,
    title: '',
    description: ''
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const created = await createTicket(form)
      onCreated(created)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir chamado')
      setSaving(false)
    }
  }

  return (
    <Modal title="Abrir chamado" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="n-requester">Solicitante</label>
            <input
              id="n-requester"
              required
              value={form.requester}
              onChange={(e) => setForm({ ...form, requester: e.target.value })}
              placeholder="Seu nome"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="n-department">Departamento</label>
            <select
              id="n-department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className={inputCls}
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="n-category">Categoria</label>
            <select
              id="n-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
              className={inputCls}
            >
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="n-priority">Prioridade</label>
            <select
              id="n-priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
              className={inputCls}
            >
              {Object.entries(PRIORITY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l} — SLA {SLA_HOURS[v as Priority]}h
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="n-title">Título</label>
          <input
            id="n-title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Resumo do problema"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls} htmlFor="n-description">Descrição</label>
          <textarea
            id="n-description"
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Descreva o problema, o que já tentou e desde quando acontece…"
            className={inputCls}
          />
        </div>
        {error && (
          <p className="rounded-xl bg-red-100 px-4 py-3 text-sm font-bold text-red-800 dark:bg-red-500/20 dark:text-red-300">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-60"
        >
          {saving ? 'Abrindo…' : 'Abrir chamado'}
        </button>
      </form>
    </Modal>
  )
}

function TicketDetail({
  ticket,
  technicians,
  onClose,
  onChange
}: {
  ticket: Ticket
  technicians: string[]
  onClose: () => void
  onChange: (t: Ticket) => void
}) {
  const [author, setAuthor] = useState(ticket.assignee ?? technicians[0] ?? 'Técnico')
  const [comment, setComment] = useState('')
  const [solution, setSolution] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(fn: () => Promise<Ticket>) {
    setBusy(true)
    setError(null)
    try {
      onChange(await fn())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao atualizar chamado')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={`#${ticket.number} — ${ticket.title}`} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge className={STATUS_STYLES[ticket.status]}>
          {STATUS_LABELS[ticket.status]}
        </Badge>
        <Badge className={PRIORITY_STYLES[ticket.priority]}>
          {PRIORITY_LABELS[ticket.priority]}
        </Badge>
        <Badge className="bg-[var(--cc-surface2)] text-[var(--cc-muted)]">
          {CATEGORY_LABELS[ticket.category]}
        </Badge>
        <SlaBadge ticket={ticket} />
      </div>
      <p className="mt-3 text-sm font-medium leading-relaxed">{ticket.description}</p>
      <p className="mt-2 text-xs font-semibold text-[var(--cc-muted)]">
        Solicitante: {ticket.requester} · {ticket.department} · Aberto em{' '}
        {formatDateTime(ticket.createdAt)}
        {ticket.resolvedAt && ` · Resolvido em ${formatDateTime(ticket.resolvedAt)}`}
      </p>
      {ticket.solution && (
        <div className="mt-3 rounded-2xl bg-emerald-50 p-3.5 dark:bg-emerald-500/10">
          <p className="text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
            Solução registrada
          </p>
          <p className="mt-1 text-sm font-semibold">{ticket.solution}</p>
        </div>
      )}

      {/* Ações do técnico */}
      <div className="mt-5 grid gap-3.5 rounded-2xl border border-[var(--cc-border)] bg-[var(--cc-bg)] p-3.5">
        <div className="grid gap-3.5 sm:grid-cols-3">
          <div>
            <label className={labelCls} htmlFor="d-author">Você é</label>
            <select id="d-author" value={author} onChange={(e) => setAuthor(e.target.value)} className={inputCls}>
              {technicians.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="d-assignee">Técnico responsável</label>
            <select
              id="d-assignee"
              value={ticket.assignee ?? ''}
              disabled={busy}
              onChange={(e) =>
                run(() =>
                  updateTicket(ticket.id, {
                    assignee: e.target.value || null,
                    author
                  })
                )
              }
              className={inputCls}
            >
              <option value="">Sem técnico</option>
              {technicians.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="d-status">Status</label>
            <select
              id="d-status"
              value={ticket.status}
              disabled={busy}
              onChange={(e) =>
                run(() =>
                  updateTicket(ticket.id, {
                    status: e.target.value,
                    solution: solution || undefined,
                    author
                  })
                )
              }
              className={inputCls}
            >
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="d-solution">
            Solução (preencha ao resolver)
          </label>
          <textarea
            id="d-solution"
            rows={2}
            value={solution}
            onChange={(e) => setSolution(e.target.value)}
            placeholder="O que foi feito para resolver o problema…"
            className={inputCls}
          />
          <button
            disabled={busy || !solution.trim()}
            onClick={() =>
              run(async () => {
                const updated = await updateTicket(ticket.id, {
                  status: 'resolvido',
                  solution,
                  author
                })
                setSolution('')
                return updated
              })
            }
            className="mt-2 w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50"
          >
            Resolver com esta solução
          </button>
        </div>
        <div>
          <label className={labelCls} htmlFor="d-comment">Novo comentário</label>
          <textarea
            id="d-comment"
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Atualização do atendimento…"
            className={inputCls}
          />
          <button
            disabled={busy || !comment.trim()}
            onClick={() =>
              run(async () => {
                const updated = await addComment(ticket.id, author, comment)
                setComment('')
                return updated
              })
            }
            className="mt-2 w-full rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#1D4ED8] active:scale-[0.99] disabled:opacity-50"
          >
            Adicionar comentário
          </button>
        </div>
        {error && (
          <p className="rounded-xl bg-red-100 px-4 py-3 text-sm font-bold text-red-800 dark:bg-red-500/20 dark:text-red-300">
            {error}
          </p>
        )}
      </div>

      {/* Timeline */}
      <h3 className="mt-5 text-sm font-extrabold uppercase tracking-wide text-[var(--cc-muted)]">
        Histórico do atendimento
      </h3>
      <ol className="mt-3 space-y-0">
        {ticket.events.map((ev, i) => (
          <li key={ev.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < ticket.events.length - 1 && (
              <span className="absolute left-[7px] top-4 h-full w-0.5 bg-[var(--cc-border)]" />
            )}
            <span
              className={`relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full ring-4 ring-[var(--cc-surface)] ${
                ev.type === 'solucao'
                  ? 'bg-emerald-500'
                  : ev.type === 'criado'
                    ? 'bg-[#2563EB]'
                    : 'bg-slate-300 dark:bg-slate-600'
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--cc-muted)]">
                {ev.author} · {formatDateTime(ev.createdAt)}
              </p>
              <p className="text-sm font-semibold leading-snug">{ev.message}</p>
            </div>
          </li>
        ))}
      </ol>
    </Modal>
  )
}
