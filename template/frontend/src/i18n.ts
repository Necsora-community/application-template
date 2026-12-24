import { createContext, useContext } from 'react'

export type Lang = 'it' | 'en'

// Italian is the starting language and the reference: add a new text here and in `en`.
const it = {
  'nav.label': 'Menu principale',
  'section.items': 'Elementi',
  'section.users': 'Utenti',
  'section.agents': 'Agenti',
  'settings.title': 'Impostazioni',
  'settings.language': 'Lingua',
  'settings.theme.dark': 'Tema scuro',
  'settings.theme.light': 'Tema chiaro',
  'settings.logout': 'Esci',
  'user.local': 'Sviluppo locale',
  'form.add': 'Aggiungi',
  'list.empty': 'Ancora niente.',
  'error.load': 'Non riesco a caricare i dati.',
  'error.save': 'Non riesco a salvare. Controlla i dati e riprova.',
  'items.name': 'Nome',
  'items.placeholder': 'Nome del nuovo elemento',
  'users.name': 'Nome',
  'users.email': 'Email',
  'users.role': 'Ruolo',
  'users.deactivate': 'Disattiva',
  'users.deactivated': 'Disattivato',
  'role.owner': 'Titolare',
  'role.admin': 'Amministratore',
  'role.member': 'Membro',
  'role.viewer': 'Lettore',
  'agents.name': 'Nome',
  'agents.owner': 'Responsabile',
  'agents.chooseOwner': 'Scegli un utente',
  'agents.scopes': 'Permessi (scope)',
  'agents.revoke': 'Revoca',
  'agents.revoked': 'Revocato',
}

export type MessageKey = keyof typeof it

const en: Record<MessageKey, string> = {
  'nav.label': 'Main menu',
  'section.items': 'Items',
  'section.users': 'Users',
  'section.agents': 'Agents',
  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.theme.dark': 'Dark theme',
  'settings.theme.light': 'Light theme',
  'settings.logout': 'Sign out',
  'user.local': 'Local development',
  'form.add': 'Add',
  'list.empty': 'Nothing yet.',
  'error.load': 'Cannot load the data.',
  'error.save': 'Cannot save. Check the data and try again.',
  'items.name': 'Name',
  'items.placeholder': 'Name of the new item',
  'users.name': 'Name',
  'users.email': 'Email',
  'users.role': 'Role',
  'users.deactivate': 'Deactivate',
  'users.deactivated': 'Deactivated',
  'role.owner': 'Owner',
  'role.admin': 'Admin',
  'role.member': 'Member',
  'role.viewer': 'Viewer',
  'agents.name': 'Name',
  'agents.owner': 'Accountable user',
  'agents.chooseOwner': 'Choose a user',
  'agents.scopes': 'Permissions (scopes)',
  'agents.revoke': 'Revoke',
  'agents.revoked': 'Revoked',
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
