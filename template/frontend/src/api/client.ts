import { itemsPath } from './paths'

// The "items" resource is the example of component-template: replace it with your own API.
export type Item = { id: string; name: string; createdAt: string }

export type TokenSource = () => Promise<string | null>

const baseUrl = import.meta.env.VITE_API_URL || '/api'

async function request<T>(token: TokenSource, path: string, init: RequestInit = {}): Promise<T> {
  const jwt = await token()
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
    },
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return (await response.json()) as T
}

export const listItems = (token: TokenSource) => request<{ items: Item[] }>(token, itemsPath)

export const createItem = (token: TokenSource, name: string) =>
  request<Item>(token, itemsPath, { method: 'POST', body: JSON.stringify({ name }) })
