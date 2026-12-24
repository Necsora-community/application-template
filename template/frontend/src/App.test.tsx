import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import App from './App'

const users = [
  { id: 'u1', email: 'ada@example.com', displayName: 'Ada', status: 'active' },
]
const groups = [
  { id: 'g1', name: 'admin', module: 'necsora-identity', predefined: true },
  { id: 'g2', name: 'users', module: 'necsora-identity', predefined: true },
]
const requests: Request[] = []

beforeEach(() => {
  requests.length = 0
  vi.stubGlobal('fetch', async (request: Request) => {
    requests.push(request.clone())
    if (request.method !== 'GET') return Response.json({ id: 'u2' }, { status: 201 })
    const path = new URL(request.url).pathname
    const list = path.endsWith('/groups') ? groups : path.endsWith('/users') ? users : []
    return Response.json({ items: list, nextCursor: null })
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('lists the users and deactivates one', async () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Utenti' }))

  expect(await screen.findByText('ada@example.com')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Disattiva' }))

  await vi.waitFor(() =>
    expect(requests.map((r) => r.url)).toContainEqual(
      expect.stringContaining('/api/identity/v1/tenants/demo/users/u1/deactivation'),
    ),
  )
})

it('adds a user to a group', async () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Gruppi' }))
  fireEvent.click((await screen.findAllByRole('button', { name: 'Membri' }))[0])

  await screen.findByRole('option', { name: 'Ada' })
  fireEvent.change(screen.getByLabelText('Aggiungi utente'), { target: { value: 'u1' } })

  await vi.waitFor(() =>
    expect(requests.filter((r) => r.method === 'PUT').map((r) => r.url)).toContainEqual(
      expect.stringContaining('/api/identity/v1/tenants/demo/groups/g1/members/u1'),
    ),
  )
})

it('installs a module', async () => {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Moduli' }))
  fireEvent.click((await screen.findAllByRole('button', { name: 'Installa' }))[0])

  await vi.waitFor(() =>
    expect(requests.filter((r) => r.method === 'PUT').map((r) => r.url)).toContainEqual(
      expect.stringContaining('/api/modules/v1/tenants/demo/modules/necsora-identity'),
    ),
  )
})
