import { ClerkProvider, SignIn, useAuth, useClerk, useUser } from '@clerk/react'
import { useCallback, useMemo, useState } from 'react'

import Agents from './Agents'
import { createApi, type TokenSource } from './api/client'
import AppShell from './AppShell'
import { useI18n } from './i18n'
import Groups from './Groups'
import Items from './Items'
import LangProvider from './LangProvider'
import Modules from './Modules'
import ThemeProvider from './ThemeProvider'
import Users from './Users'

const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || undefined

// Name of the Clerk JWT template that adds the claims the components need (see the README)
const clerkTemplate = import.meta.env.VITE_CLERK_JWT_TEMPLATE || undefined

const noToken: TokenSource = () => Promise.resolve(null)

export default function App() {
  return (
    <LangProvider>
      <ThemeProvider>
        {clerkKey ? (
          <ClerkProvider publishableKey={clerkKey}>
            <ClerkSession />
          </ClerkProvider>
        ) : (
          <Workspace token={noToken} />
        )}
      </ThemeProvider>
    </LangProvider>
  )
}

// With Clerk, every call to the backend carries the Clerk token as a Bearer token.
function ClerkSession() {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const { signOut } = useClerk()
  const { user } = useUser()
  const token = useCallback(() => getToken({ template: clerkTemplate }), [getToken])

  if (!isLoaded) return <main className="shell">…</main>
  if (!isSignedIn) {
    return (
      <main className="shell narrow">
        <SignIn routing="hash" />
      </main>
    )
  }
  return (
    <Workspace
      userName={user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? ''}
      token={token}
      onLogout={() => void signOut()}
    />
  )
}

function Workspace({ userName, token, onLogout }: { userName?: string; token: TokenSource; onLogout?: () => void }) {
  const { t } = useI18n()
  const api = useMemo(() => createApi(token), [token])
  const sections = [
    { id: 'items', label: t('section.items') },
    { id: 'users', label: t('section.users') },
    { id: 'groups', label: t('section.groups') },
    { id: 'agents', label: t('section.agents') },
    { id: 'modules', label: t('section.modules') },
  ]
  const [section, setSection] = useState('items')

  return (
    <AppShell
      userName={userName ?? t('user.local')}
      sections={sections}
      active={section}
      onSelect={setSection}
      onLogout={onLogout}
    >
      {section === 'users' ? (
        <Users api={api} />
      ) : section === 'groups' ? (
        <Groups api={api} />
      ) : section === 'agents' ? (
        <Agents api={api} />
      ) : section === 'modules' ? (
        <Modules api={api} />
      ) : (
        <Items api={api} />
      )}
    </AppShell>
  )
}
