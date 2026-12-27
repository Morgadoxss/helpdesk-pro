import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCsvDocument,
  formatSaoPauloDate,
  sanitizeCsvCell,
  shiftDateKey,
  slaDeadline,
} from '../dist-server/shared/types.js'

test('slaDeadline estende o prazo pelo tempo acumulado e pausa ativa em aguardando', () => {
  const base = {
    createdAt: '2026-12-20T12:00:00.000Z',
    priority: 'critica', // 4h
    status: 'em_atendimento',
    slaPausedMs: 0,
    slaPausedAt: null,
  }
  const baseDeadline = slaDeadline(base, new Date('2026-12-20T14:00:00.000Z'))
  assert.equal(baseDeadline.toISOString(), '2026-12-20T16:00:00.000Z')

  const paused = {
    ...base,
    status: 'aguardando',
    slaPausedMs: 3600_000, // 1h já acumulada antes
    slaPausedAt: '2026-12-20T14:00:00.000Z',
  }
  const pausedDeadline = slaDeadline(paused, new Date('2026-12-20T16:00:00.000Z'))
  // 4h base + 1h anterior + 2h pausadas agora = 7h
  assert.equal(pausedDeadline.toISOString(), '2026-12-20T19:00:00.000Z')
})

test('formatSaoPauloDate e shiftDateKey usam fuso America/Sao_Paulo de forma determinística', () => {
  // 2026-12-27T01:30:00Z ainda é 2026-12-26 22:30 em São Paulo (UTC-3)
  assert.equal(formatSaoPauloDate(new Date('2026-12-27T01:30:00.000Z')), '2026-12-26')
  assert.equal(shiftDateKey('2026-12-26', -6), '2026-12-20')
})

test('CSV neutraliza fórmulas e inclui BOM UTF-8', () => {
  assert.equal(sanitizeCsvCell('=1+1'), "'=1+1")
  assert.equal(sanitizeCsvCell('@HYPERLINK'), "'@HYPERLINK")
  const csv = buildCsvDocument(['ID', 'Título'], [['1001', '=CMD()']])
  assert.ok(csv.startsWith('\ufeff'))
  assert.match(csv, /'=CMD\(\)/)
})
