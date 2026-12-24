import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import App from './App'
import { itemsPath } from './api/paths'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('lists the items and adds one', async () => {
  const fetch = vi.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(
      Response.json(
        init?.method === 'POST' ? { id: '2', name: 'Second', createdAt: '' } : { items: [{ id: '1', name: 'First' }] },
      ),
    ),
  )
  vi.stubGlobal('fetch', fetch)
  render(<App />)

  expect(await screen.findByText('First')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Second' } })
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  expect(await screen.findByText('Second')).toBeTruthy()
  expect(fetch.mock.calls[0][0]).toBe(`http://localhost/api${itemsPath}`)
})
