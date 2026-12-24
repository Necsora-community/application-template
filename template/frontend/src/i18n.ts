import { createContext, useContext } from 'react'

export type Lang = 'it' | 'en'

// Italian is the starting language and the reference: add a new text here and in `en`.
const it = {
  'nav.label': 'Menu principale',
  'section.items': 'Elementi',
  'settings.title': 'Impostazioni',
  'settings.language': 'Lingua',
  'settings.theme.dark': 'Tema scuro',
  'settings.theme.light': 'Tema chiaro',
  'settings.logout': 'Esci',
  'user.local': 'Sviluppo locale',
  'items.name': 'Nome',
  'items.placeholder': 'Nome del nuovo elemento',
  'items.add': 'Aggiungi',
  'items.empty': 'Nessun elemento.',
  'items.loadError': 'Non riesco a caricare gli elementi.',
  'items.saveError': 'Non riesco a salvare. Riprova.',
}

export type MessageKey = keyof typeof it

const en: Record<MessageKey, string> = {
  'nav.label': 'Main menu',
  'section.items': 'Items',
  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.theme.dark': 'Dark theme',
  'settings.theme.light': 'Light theme',
  'settings.logout': 'Sign out',
  'user.local': 'Local development',
  'items.name': 'Name',
  'items.placeholder': 'Name of the new item',
  'items.add': 'Add',
  'items.empty': 'No items.',
  'items.loadError': 'Cannot load the items.',
  'items.saveError': 'Cannot save. Try again.',
}

export const MESSAGES: Record<Lang, Record<MessageKey, string>> = { it, en }

export const LANGUAGES: { id: Lang; name: string }[] = [
  { id: 'it', name: 'Italiano' },
  { id: 'en', name: 'English' },
]

export type Translate = (key: MessageKey) => string

export type I18n = { lang: Lang; setLang: (lang: Lang) => void; t: Translate }

export const translate = (lang: Lang): Translate => (key) => MESSAGES[lang][key]

export const LangContext = createContext<I18n>({ lang: 'it', setLang: () => undefined, t: translate('it') })

export const useI18n = () => useContext(LangContext)
