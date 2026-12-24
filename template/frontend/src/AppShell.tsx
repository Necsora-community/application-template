import { useEffect, useRef, useState, type ReactNode } from 'react'

import { appName } from './app'
import { LANGUAGES, useI18n } from './i18n'
import { useTheme } from './theme'

export type Section = { id: string; label: string }

type Props = {
  userName: string
  sections: Section[]
  active: string
  onSelect: (id: string) => void
  /** Absent when the app runs without sign-in. */
  onLogout?: () => void
  children: ReactNode
}

// The frame of the app: top bar (menu and settings) and content area.
export default function AppShell({ userName, sections, active, onSelect, onLogout, children }: Props) {
  const { t, lang, setLang } = useI18n()
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const actionsRef = useRef<HTMLDivElement>(null)

  // The dropdown closes with Esc or a click outside.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Give the focus back to the button that opened the menu.
      actionsRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
      setOpen(false)
    }
    const onDown = (e: MouseEvent) => {
      if (!actionsRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open])

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-name">{appName}</span>
        <nav aria-label={t('nav.label')} className="app-nav">
          {sections.map((s) => (
            <button
              key={s.id}
              className="nav-btn"
              aria-current={s.id === active ? 'page' : undefined}
              onClick={() => onSelect(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="app-actions" ref={actionsRef}>
          <div className="menu-anchor">
            <button
              className="icon-btn"
              aria-label={t('settings.title')}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              <span aria-hidden="true">⚙</span>
            </button>
            {open && (
              <div className="dropdown settings">
                <div className="dropdown-user">
                  <strong>{userName}</strong>
                </div>
                <div className="dropdown-group" role="group" aria-label={t('settings.language')}>
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.id}
                      className="dd-item lang-option"
                      aria-pressed={l.id === lang}
                      onClick={() => setLang(l.id)}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
                <button className="dd-item" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                  {t(theme === 'dark' ? 'settings.theme.light' : 'settings.theme.dark')}
                </button>
                {onLogout && (
                  <button className="dd-item danger" onClick={onLogout}>
                    {t('settings.logout')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="page-title">
          <h1>{sections.find((s) => s.id === active)?.label}</h1>
        </div>
        {children}
      </main>
    </div>
  )
}
