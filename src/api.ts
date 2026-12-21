import { DashboardStats, Ticket } from '../shared/types'
import { localApi } from './localApi'

let useLocalOnly =
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('.github.io') || window.location.hostname === 'github.io')

async function request<T>(
  url: string,
  fallback: () => Promise<T>,
  init?: RequestInit,
): Promise<T> {
  if (useLocalOnly) return fallback()
  let res: Response
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...init,
    })
  } catch {
    useLocalOnly = true
    return fallback()
  }
  const contentType = res.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    useLocalOnly = true
    return fallback()
  }
  const body = (await res.json().catch(() => null)) as { error?: string } | null
  if (!res.ok) {
    if (res.status === 404 && !body) {
      useLocalOnly = true
      return fallback()
    }
    throw new Error(body?.error || `Erro ${res.status}`)
  }
  return body as T
}

export interface TicketFilters {
  q?: string
  status?: string
  priority?: string
  category?: string
  assignee?: string
}

export function fetchTickets(filters: TicketFilters): Promise<Ticket[]> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }
  const qs = params.toString()
  return request(`/api/tickets${qs ? `?${qs}` : ''}`, () => localApi.fetchTickets(filters))
}

export function fetchStats(): Promise<DashboardStats> {
  return request('/api/stats', () => localApi.fetchStats())
}

export function fetchMeta(): Promise<{
  technicians: string[]
  departments: string[]
}> {
  return request('/api/meta', () => localApi.fetchMeta())
}

export function createTicket(payload: {
  title: string
  description: string
  requester: string
  department: string
  category: string
  priority: string
}): Promise<Ticket> {
  return request('/api/tickets', () => localApi.createTicket(payload), {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function addComment(
  id: string,
  author: string,
  message: string,
): Promise<Ticket> {
  return request(`/api/tickets/${id}/comments`, () => localApi.addComment(id, author, message), {
    method: 'POST',
    body: JSON.stringify({ author, message }),
  })
}

export function updateTicket(
  id: string,
  payload: {
    status?: string
    assignee?: string | null
    priority?: string
    solution?: string
    author?: string
  },
): Promise<Ticket> {
  return request(`/api/tickets/${id}`, () => localApi.updateTicket(id, payload), {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}
