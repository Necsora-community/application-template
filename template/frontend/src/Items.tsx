import { useEffect, useState, type FormEvent } from 'react'

import { createItem, listItems, type Item, type TokenSource } from './api/client'
import { useI18n, type MessageKey } from './i18n'

// Example screen: replace it with the screens of your application.
export default function Items({ token }: { token: TokenSource }) {
  const { t } = useI18n()
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [error, setError] = useState<MessageKey | null>(null)

  useEffect(() => {
    let active = true
    listItems(token)
      .then((page) => active && setItems(page.items))
      .catch(() => active && setError('items.loadError'))
    return () => {
      active = false
    }
  }, [token])

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    try {
      const item = await createItem(token, name.trim())
      setItems((current) => [...current, item])
      setName('')
      setError(null)
    } catch {
      setError('items.saveError')
    }
  }

  return (
    <>
      <form className="row" onSubmit={(e) => void add(e)}>
        <input aria-label={t('items.name')} placeholder={t('items.placeholder')} value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
        <button type="submit">{t('items.add')}</button>
      </form>
      {error && (
        <p role="alert" className="error">
          {t(error)}
        </p>
      )}
      {items.length === 0 ? (
        <p className="muted">{t('items.empty')}</p>
      ) : (
        <ul className="list">
          {items.map((item) => (
            <li key={item.id}>{item.name}</li>
          ))}
        </ul>
      )}
    </>
  )
}
