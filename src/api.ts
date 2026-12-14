import { DashboardStats, Ticket } from '../shared/types'

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error || `Erro ${res.status}`)
  }
  return res.json() as Promise<T>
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
  return request(`/api/tickets${qs ? `?${qs}` : ''}`)
}

export function fetchStats(): Promise<DashboardStats> {
  return request('/api/stats')
}

export function fetchMeta(): Promise<{
  technicians: string[]
  departments: string[]
}> {
  return request('/api/meta')
}

export function createTicket(payload: {
  title: string
  description: string
  requester: string
  department: string
  category: string
  priority: string
}): Promise<Ticket> {
  return request('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

export function addComment(
  id: string,
  author: string,
  message: string
): Promise<Ticket> {
  return request(`/api/tickets/${id}/comments`, {
    method: 'POST',
    body: JSON.stringify({ author, message })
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
  }
): Promise<Ticket> {
  return request(`/api/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  })
}
