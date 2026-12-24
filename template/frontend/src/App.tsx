import { ClerkProvider, SignIn, useAuth, useClerk, useUser } from '@clerk/clerk-react'
import { useCallback, useState } from 'react'

import type { TokenSource } from './api/client'
import AppShell from './AppShell'
import { useI18n } from './i18n'
import Items from './Items'
import LangProvider from './LangProvider'
import ThemeProvider from './ThemeProvider'

const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || undefined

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
          <Workspace userName="Local development" token={noToken} />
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
  const token = useCallback(() => getToken(), [getToken])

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

function Workspace({ userName, token, onLogout }: { userName: string; token: TokenSource; onLogout?: () => void }) {
  const { t } = useI18n()
  const sections = [{ id: 'items', label: t('section.items') }]
  const [section, setSection] = useState(sections[0].id)

  return (
    <AppShell userName={userName} sections={sections} active={section} onSelect={setSection} onLogout={onLogout}>
      <Items token={token} />
    </AppShell>
  )
}
