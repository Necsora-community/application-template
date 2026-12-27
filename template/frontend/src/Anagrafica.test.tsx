import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import App from './App'

// as in an application generated with necsora-anagrafica
vi.mock('./app', () => ({ appName: 'sample', hasAnagrafica: true }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('registers a company from the menu and shows why it is refused', async () => {
  const posted: Request[] = []
  vi.stubGlobal('fetch', async (request: Request) => {
    const path = new URL(request.url).pathname
    if (request.method === 'POST') {
      posted.push(request.clone())
      return Response.json({ detail: 'not a postal code of Dolo' }, { status: 400 })
    }
    if (path.endsWith('/me/avatar')) return new Response(null, { status: 404 })
    if (path.endsWith('/municipalities'))
      return Response.json({ items: [{ code: '027012', name: 'Dolo', province: 'VE', postalCodes: ['30031'] }] })
    return Response.json({ items: [], nextCursor: null })
  })
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Anagrafica' }))

  const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
  type('Tipo', 'legal_entity')
  type('Ragione sociale', 'Fit Point S.r.l.')
  type('Cerca comune (iniziali)', 'dol')
  await screen.findByRole('option', { name: 'Dolo (VE)' })
  type('Comune', '027012')
  type('Via', 'Via Roma')
  type('Numero civico', '1')
  type('Numero o indirizzo email', 'info@example.com')
  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi' }))

  expect((await screen.findByRole('alert')).textContent).toContain('not a postal code of Dolo')
  expect(posted[0].url).toContain('/api/anagrafica/v1/tenants/demo/parties')
  expect(await posted[0].json()).toMatchObject({
    type: 'legal_entity',
    companyName: 'Fit Point S.r.l.',
    addresses: [{ municipalityCode: '027012', postalCode: '30031' }],
    contacts: [{ type: 'email', value: 'info@example.com' }],
  })
})
