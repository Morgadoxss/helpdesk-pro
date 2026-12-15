// Componentes de gráfico próprios (SVG/CSS, sem biblioteca externa),
// no estilo visual do Power BI: cards brancos com sombra suave, cores
// categóricas vivas, grade leve, rótulos de valor e tooltip no hover/toque.
// Todos usam viewBox responsivo — sem overflow em telas estreitas — e as
// variáveis --cc-* do tema, então o modo escuro acompanha automaticamente.

import { useId, useState } from 'react'

/** Paleta categórica estilo Power BI. */
export const PBI = {
  blue: '#118DFF',
  navy: '#12239E',
  teal: '#01B8AA',
  orange: '#E66C37',
  purple: '#744EC2',
  pink: '#E044A7',
  yellow: '#D9B300',
  green: '#1AAB40',
  red: '#D64550',
  gray: '#A6A6A6'
} as const

export interface ChartDatum {
  label: string
  value: number
  color: string
}

const pct = (value: number, total: number): string =>
  total === 0
    ? '0%'
    : `${((value / total) * 100).toLocaleString('pt-BR', {
        maximumFractionDigits: 1
      })}%`

/** Teto "redondo" para o eixo Y (1, 2, 5, 10, 20, 50…). */
function niceCeil(value: number): number {
  if (value <= 4) return Math.max(value, 1)
  const magnitude = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (value <= step * magnitude) return step * magnitude
  }
  return 10 * magnitude
}

/** Caminho suave (Catmull-Rom → Bézier) pelos pontos dados. */
function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(i - 1, 0)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(i + 2, points.length - 1)]
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

/** Arco SVG entre dois ângulos (0° = topo, sentido horário). */
function arcPath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polar(cx, cy, r, startAngle)
  const end = polar(cx, cy, r, endAngle)
  const largeArc = endAngle - startAngle > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

// ---------------------------------------------------------------------------
// Card de gráfico
// ---------------------------------------------------------------------------

export function ChartCard({
  title,
  subtitle,
  className = '',
  children
}: {
  title: string
  subtitle?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={`cc-card cc-fade-up min-w-0 p-4 ${className}`}>
      <h3 className="truncate text-sm font-extrabold tracking-[-0.01em]">
        {title}
      </h3>
      {subtitle && (
        <p className="mt-0.5 text-xs font-semibold text-[var(--cc-muted)]">
          {subtitle}
        </p>
      )}
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Tooltip({
  leftPct,
  children
}: {
  leftPct: number
  children: React.ReactNode
}) {
  const clamped = Math.min(Math.max(leftPct, 14), 86)
  return (
    <div
      className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-[#252423] px-2.5 py-1.5 text-xs font-bold leading-snug text-white shadow-lg dark:bg-[#f3f2f1] dark:text-[#252423]"
      style={{ left: `${clamped}%` }}
      role="status"
    >
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sparkline (mini linha/área dos KPI cards)
// ---------------------------------------------------------------------------

export function Sparkline({
  data,
  color,
  formatValue
}: {
  data: (number | null)[]
  color: string
  formatValue?: (value: number) => string
}) {
  const gradientId = useId()
  const points = data
    .map((value, i) => ({ value, i }))
    .filter((p): p is { value: number; i: number } => p.value !== null)
  if (points.length === 0) {
    return <div className="h-9" aria-hidden="true" />
  }
  const max = Math.max(...points.map((p) => p.value), 1)
  const min = Math.min(...points.map((p) => p.value), 0)
  const span = max - min || 1
  const w = 120
  const h = 36
  const coords = points.map((p) => ({
    x: data.length <= 1 ? w / 2 : (p.i / (data.length - 1)) * (w - 6) + 3,
    y: h - 4 - ((p.value - min) / span) * (h - 10)
  }))
  const line = smoothPath(coords)
  const last = coords[coords.length - 1]
  const lastValue = points[points.length - 1].value
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-9 w-full"
      preserveAspectRatio="none"
      role="img"
      aria-label={`Tendência, último valor ${
        formatValue ? formatValue(lastValue) : lastValue
      }`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path
        d={`${line} L ${last.x} ${h} L ${coords[0].x} ${h} Z`}
        fill={`url(#${gradientId})`}
      />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last.x} cy={last.y} r="3" fill={color}>
        <title>{formatValue ? formatValue(lastValue) : lastValue}</title>
      </circle>
    </svg>
  )
}

// ---------------------------------------------------------------------------
// KPI card com variação vs. período anterior e sparkline
// ---------------------------------------------------------------------------

export function KpiCard({
  label,
  value,
  accent,
  delta,
  deltaLabel,
  invertDelta = false,
  sparkline,
  sparklineFormat,
  sublabel
}: {
  label: string
  value: string | number
  accent: string
  /** Variação % vs. período anterior (null = sem base de comparação). */
  delta?: number | null
  deltaLabel?: string
  /** true quando cair é bom (ex.: tempo médio de resolução). */
  invertDelta?: boolean
  sparkline?: (number | null)[]
  sparklineFormat?: (value: number) => string
  sublabel?: string
}) {
  const hasDelta = delta !== undefined && delta !== null
  const flat = hasDelta && Math.abs(delta) < 0.05
  const good = hasDelta && !flat && (invertDelta ? delta < 0 : delta > 0)
  const chipCls = flat
    ? 'bg-[var(--cc-surface2)] text-[var(--cc-muted)]'
    : good
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
      : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
  const arrow = flat ? '●' : delta !== undefined && delta !== null && delta > 0 ? '▲' : '▼'
  return (
    <div className="cc-card cc-fade-up relative flex min-w-0 flex-col overflow-hidden p-3.5">
      <span
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: accent }}
        aria-hidden="true"
      />
      <p className="truncate text-xs font-extrabold uppercase tracking-wide text-[var(--cc-muted)]">
        {label}
      </p>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <p className="text-[28px] font-extrabold leading-none tracking-[-0.02em]">
          {value}
        </p>
        {hasDelta && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] font-extrabold leading-none ${chipCls}`}
            title={deltaLabel}
          >
            {arrow}{' '}
            {Math.abs(delta).toLocaleString('pt-BR', {
              maximumFractionDigits: 1
            })}
            %
          </span>
        )}
      </div>
      <div className="mt-auto pt-2">
        {sparkline ? (
          <Sparkline
            data={sparkline}
            color={accent}
            formatValue={sparklineFormat}
          />
        ) : (
          <div className="flex h-9 items-end">
            {sublabel && (
              <p className="text-xs font-semibold leading-tight text-[var(--cc-muted)]">
                {sublabel}
              </p>
            )}
          </div>
        )}
        {sparkline && (deltaLabel || sublabel) && (
          <p className="mt-1 truncate text-[11px] font-semibold text-[var(--cc-muted)]">
            {sublabel ?? deltaLabel}
          </p>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Rosca (donut) com legenda e percentuais
// ---------------------------------------------------------------------------

export function DonutChart({
  data,
  centerLabel
}: {
  data: ChartDatum[]
  centerLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const size = 190
  const r = 72
  const circumference = 2 * Math.PI * r
  let offset = 0
  const segments = data.map((d) => {
    const fraction = total === 0 ? 0 : d.value / total
    const segment = { ...d, fraction, start: offset }
    offset += fraction
    return segment
  })
  const shown = active !== null ? segments[active] : null

  return (
    <div>
      <div className="relative mx-auto w-full max-w-[210px]">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full -rotate-90"
          role="img"
          aria-label={`${centerLabel}: ${total}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth="30"
            style={{ stroke: 'var(--cc-surface2)' }}
          />
          {segments.map((s, i) =>
            s.value === 0 ? null : (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={active === i ? 38 : 30}
                strokeDasharray={`${Math.max(
                  s.fraction * circumference - 2.5,
                  1
                )} ${circumference}`}
                strokeDashoffset={-s.start * circumference}
                opacity={active === null || active === i ? 1 : 0.35}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onTouchStart={() => setActive(i)}
              >
                <title>
                  {s.label}: {s.value} ({pct(s.value, total)})
                </title>
              </circle>
            )
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <p className="text-3xl font-extrabold leading-none tracking-[-0.02em]">
            {shown ? shown.value : total}
          </p>
          <p className="mt-1 text-[11px] font-bold leading-tight text-[var(--cc-muted)]">
            {shown
              ? `${shown.label} · ${pct(shown.value, total)}`
              : centerLabel}
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-1.5">
        {segments.map((s, i) => (
          <li
            key={s.label}
            className={`flex cursor-default items-center gap-2 rounded-lg px-2 py-1 text-sm transition ${
              active === i ? 'bg-[var(--cc-surface2)]' : ''
            }`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onTouchStart={() => setActive(i)}
            title={`${s.label}: ${s.value} chamados (${pct(s.value, total)})`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
              style={{ background: s.color }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate font-semibold">
              {s.label}
            </span>
            <span className="font-extrabold">{s.value}</span>
            <span className="w-12 text-right text-xs font-bold text-[var(--cc-muted)]">
              {pct(s.value, total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Colunas com eixo, grade e rótulos de valor
// ---------------------------------------------------------------------------

export function ColumnChart({ data }: { data: ChartDatum[] }) {
  const [active, setActive] = useState<number | null>(null)
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const max = niceCeil(Math.max(...data.map((d) => d.value), 1))
  const w = 340
  const h = 250
  const padL = 30
  const padR = 8
  const padT = 24
  const padB = 30
  const plotW = w - padL - padR
  const plotH = h - padT - padB
  const slot = plotW / Math.max(data.length, 1)
  const barW = Math.min(slot * 0.58, 52)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max)

  return (
    <div className="relative">
      {active !== null && (
        <Tooltip leftPct={((padL + slot * (active + 0.5)) / w) * 100}>
          {data[active].label}: {data[active].value} chamados (
          {pct(data[active].value, total)})
        </Tooltip>
      )}
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full"
        role="img"
        aria-label={data.map((d) => `${d.label}: ${d.value}`).join(', ')}
      >
        {ticks.map((tick) => {
          const y = padT + plotH - (tick / max) * plotH
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                strokeWidth="1"
                style={{
                  stroke: tick === 0 ? 'var(--cc-border)' : 'var(--cc-grid)'
                }}
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fontWeight="600"
                style={{ fill: 'var(--cc-muted)' }}
              >
                {Number.isInteger(tick) ? tick : tick.toFixed(1)}
              </text>
            </g>
          )
        })}
        {data.map((d, i) => {
          const barH = (d.value / max) * plotH
          const x = padL + slot * i + (slot - barW) / 2
          const y = padT + plotH - barH
          return (
            <g
              key={d.label}
              className="cursor-pointer"
              opacity={active === null || active === i ? 1 : 0.45}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onTouchStart={() => setActive(i)}
            >
              <rect
                x={padL + slot * i}
                y={padT}
                width={slot}
                height={plotH}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(barH, d.value > 0 ? 3 : 0)}
                rx="5"
                fill={d.color}
                className="cc-bar-grow transition-opacity"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <title>
                  {d.label}: {d.value} chamados ({pct(d.value, total)})
                </title>
              </rect>
              <text
                x={x + barW / 2}
                y={y - 7}
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                style={{ fill: 'var(--cc-text)' }}
              >
                {d.value}
              </text>
              <text
                x={x + barW / 2}
                y={h - 8}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                style={{ fill: 'var(--cc-muted)' }}
              >
                {d.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Linha/área com duas séries (abertos x resolvidos)
// ---------------------------------------------------------------------------

export interface AreaSeries {
  label: string
  color: string
  values: number[]
}

export function AreaLineChart({
  labels,
  series
}: {
  labels: string[]
  series: AreaSeries[]
}) {
  const [active, setActive] = useState<number | null>(null)
  const gradientBase = useId().replace(/[^a-zA-Z0-9]/g, '')
  const w = 680
  const h = 270
  const padL = 34
  const padR = 14
  const padT = 18
  const padB = 32
  const plotW = w - padL - padR
  const plotH = h - padT - padB
  const count = labels.length
  const max = niceCeil(
    Math.max(...series.flatMap((s) => s.values), 1)
  )
  const xAt = (i: number) =>
    count <= 1 ? padL + plotW / 2 : padL + (i / (count - 1)) * plotW
  const yAt = (value: number) => padT + plotH - (value / max) * plotH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max)

  const pickIndex = (clientX: number, target: SVGSVGElement) => {
    const rect = target.getBoundingClientRect()
    const ratio = (clientX - rect.left) / rect.width
    const plotRatio = (ratio * w - padL) / plotW
    const index = Math.round(plotRatio * (count - 1))
    setActive(Math.min(Math.max(index, 0), count - 1))
  }

  return (
    <div>
      <div className="mb-1 flex flex-wrap gap-x-4 gap-y-1">
        {series.map((s) => (
          <span
            key={s.label}
            className="flex items-center gap-1.5 text-xs font-bold text-[var(--cc-muted)]"
          >
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ background: s.color }}
              aria-hidden="true"
            />
            {s.label}
            <span className="font-extrabold text-[var(--cc-text)]">
              {s.values.reduce((sum, v) => sum + v, 0)}
            </span>
          </span>
        ))}
      </div>
      <div className="relative">
        {active !== null && (
          <Tooltip leftPct={(xAt(active) / w) * 100}>
            <span className="block text-[11px] uppercase tracking-wide opacity-70">
              {labels[active]}
            </span>
            {series.map((s) => (
              <span key={s.label} className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-[2px]"
                  style={{ background: s.color }}
                  aria-hidden="true"
                />
                {s.label}: {s.values[active]}
              </span>
            ))}
          </Tooltip>
        )}
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="w-full touch-pan-y"
          role="img"
          aria-label={series
            .map(
              (s) =>
                `${s.label}: ${s.values.reduce((sum, v) => sum + v, 0)} no período`
            )
            .join(', ')}
          onMouseMove={(e) => pickIndex(e.clientX, e.currentTarget)}
          onMouseLeave={() => setActive(null)}
          onTouchStart={(e) =>
            pickIndex(e.touches[0].clientX, e.currentTarget)
          }
          onTouchMove={(e) =>
            pickIndex(e.touches[0].clientX, e.currentTarget)
          }
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient
                key={s.label}
                id={`${gradientBase}-${i}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color} stopOpacity="0.32" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0.02" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((tick) => {
            const y = yAt(tick)
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  x2={w - padR}
                  y1={y}
                  y2={y}
                  strokeWidth="1"
                  style={{
                    stroke:
                      tick === 0 ? 'var(--cc-border)' : 'var(--cc-grid)'
                  }}
                />
                <text
                  x={padL - 6}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  style={{ fill: 'var(--cc-muted)' }}
                >
                  {Number.isInteger(tick) ? tick : tick.toFixed(1)}
                </text>
              </g>
            )
          })}
          {labels.map((label, i) =>
            i % 2 === 0 || i === count - 1 ? (
              <text
                key={`${label}-${i}`}
                x={xAt(i)}
                y={h - 8}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                style={{ fill: 'var(--cc-muted)' }}
              >
                {label}
              </text>
            ) : null
          )}
          {series.map((s, si) => {
            const coords = s.values.map((value, i) => ({
              x: xAt(i),
              y: yAt(value)
            }))
            const line = smoothPath(coords)
            return (
              <g key={s.label}>
                <path
                  d={`${line} L ${xAt(count - 1)} ${yAt(0)} L ${xAt(0)} ${yAt(0)} Z`}
                  fill={`url(#${gradientBase}-${si})`}
                />
                <path
                  d={line}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  pathLength={1000}
                  className="cc-line-draw"
                />
                {coords.map((c, i) => (
                  <circle
                    key={i}
                    cx={c.x}
                    cy={c.y}
                    r={active === i ? 5 : 3}
                    fill={s.color}
                    strokeWidth="2"
                    style={{ stroke: 'var(--cc-surface)' }}
                    className="transition-all duration-150"
                  >
                    <title>
                      {labels[i]} — {s.label}: {s.values[i]}
                    </title>
                  </circle>
                ))}
              </g>
            )
          })}
          {active !== null && (
            <line
              x1={xAt(active)}
              x2={xAt(active)}
              y1={padT}
              y2={padT + plotH}
              strokeWidth="1"
              strokeDasharray="4 3"
              style={{ stroke: 'var(--cc-muted)' }}
              opacity="0.6"
            />
          )}
        </svg>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Barras horizontais ranqueadas
// ---------------------------------------------------------------------------

export function HorizontalBars({ data }: { data: ChartDatum[] }) {
  const [active, setActive] = useState<number | null>(null)
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const max = Math.max(...data.map((d) => d.value), 1)
  const ranked = [...data].sort((a, b) => b.value - a.value)

  return (
    <ul className="space-y-3">
      {ranked.map((d, i) => (
        <li
          key={d.label}
          className={`cursor-default transition-opacity ${
            active === null || active === i ? '' : 'opacity-50'
          }`}
          onMouseEnter={() => setActive(i)}
          onMouseLeave={() => setActive(null)}
          onTouchStart={() => setActive(i)}
          title={`${d.label}: ${d.value} chamados (${pct(d.value, total)} do total)`}
        >
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="min-w-0 truncate font-semibold">{d.label}</span>
            <span className="shrink-0">
              <span className="font-extrabold">{d.value}</span>{' '}
              <span className="text-xs font-bold text-[var(--cc-muted)]">
                {pct(d.value, total)}
              </span>
            </span>
          </div>
          <div
            className="h-3.5 overflow-hidden rounded-full"
            style={{ background: 'var(--cc-surface2)' }}
            role="img"
            aria-label={`${d.label}: ${d.value} chamados, ${pct(d.value, total)}`}
          >
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-out"
              style={{
                width: `${Math.max((d.value / max) * 100, d.value > 0 ? 3 : 0)}%`,
                background: `linear-gradient(90deg, ${d.color}B3, ${d.color})`,
                transitionDelay: `${i * 60}ms`
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Gauge (medidor) de SLA com meta
// ---------------------------------------------------------------------------

export function GaugeChart({
  valuePct,
  targetPct = 90,
  detail
}: {
  valuePct: number | null
  targetPct?: number
  detail: string
}) {
  const w = 340
  const h = 215
  const cx = w / 2
  const cy = 168
  const r = 128
  // Semicírculo: -90° (0%) até +90° (100%) na convenção do arcPath.
  const angleFor = (value: number) => -90 + (Math.min(Math.max(value, 0), 100) / 100) * 180
  const value = valuePct ?? 0
  const color =
    valuePct === null
      ? PBI.gray
      : value >= targetPct
        ? PBI.green
        : value >= 75
          ? PBI.yellow
          : PBI.red
  const needle = polar(cx, cy, r - 34, angleFor(value))
  const targetOuter = polar(cx, cy, r + 14, angleFor(targetPct))
  const targetInner = polar(cx, cy, r - 14, angleFor(targetPct))
  const targetLabel = polar(cx, cy, r + 30, angleFor(targetPct))

  return (
    <div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mx-auto w-full max-w-[360px]"
        role="img"
        aria-label={
          valuePct === null
            ? 'SLA cumprido: sem dados'
            : `SLA cumprido: ${valuePct.toLocaleString('pt-BR')}% (meta ${targetPct}%)`
        }
      >
        <path
          d={arcPath(cx, cy, r, -90, 90)}
          fill="none"
          strokeWidth="26"
          strokeLinecap="round"
          style={{ stroke: 'var(--cc-surface2)' }}
        />
        {valuePct !== null && value > 0 && (
          <path
            d={arcPath(cx, cy, r, -90, angleFor(Math.max(value, 1.5)))}
            fill="none"
            stroke={color}
            strokeWidth="26"
            strokeLinecap="round"
            className="transition-all duration-700"
          >
            <title>
              SLA cumprido: {valuePct.toLocaleString('pt-BR')}% — {detail}
            </title>
          </path>
        )}
        {/* Marcador da meta */}
        <line
          x1={targetInner.x}
          y1={targetInner.y}
          x2={targetOuter.x}
          y2={targetOuter.y}
          strokeWidth="3"
          strokeLinecap="round"
          style={{ stroke: 'var(--cc-text)' }}
        >
          <title>Meta: {targetPct}%</title>
        </line>
        <text
          x={targetLabel.x}
          y={targetLabel.y}
          textAnchor={targetLabel.x > cx ? 'end' : 'middle'}
          fontSize="11"
          fontWeight="800"
          style={{ fill: 'var(--cc-muted)' }}
        >
          Meta {targetPct}%
        </text>
        {/* Ponteiro */}
        {valuePct !== null && (
          <g>
            <line
              x1={cx}
              y1={cy}
              x2={needle.x}
              y2={needle.y}
              strokeWidth="3.5"
              strokeLinecap="round"
              style={{ stroke: 'var(--cc-text)' }}
              opacity="0.75"
            />
            <circle
              cx={cx}
              cy={cy}
              r="7"
              style={{ fill: 'var(--cc-text)' }}
            />
          </g>
        )}
        <text
          x={cx - r}
          y={cy + 26}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          style={{ fill: 'var(--cc-muted)' }}
        >
          0%
        </text>
        <text
          x={cx + r}
          y={cy + 26}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          style={{ fill: 'var(--cc-muted)' }}
        >
          100%
        </text>
      </svg>
      <div className="-mt-24 text-center">
        <p
          className="text-4xl font-extrabold leading-none tracking-[-0.02em]"
          style={{ color }}
        >
          {valuePct === null
            ? '—'
            : `${valuePct.toLocaleString('pt-BR', {
                maximumFractionDigits: 1
              })}%`}
        </p>
        <p className="mt-1.5 text-xs font-bold text-[var(--cc-muted)]">
          {detail}
        </p>
      </div>
    </div>
  )
}
