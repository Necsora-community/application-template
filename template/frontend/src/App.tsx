import { ClerkProvider, SignIn, useAuth, useClerk, useUser } from '@clerk/react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import Account from './Account'
import Agents from './Agents'
import { createApi, tenantId, type TokenSource } from './api/client'
import AppShell, { ACCOUNT_SECTION, HOME_SECTION } from './AppShell'
import Credentials from './Credentials'
import { useI18n } from './i18n'
import Groups from './Groups'
import LangProvider from './LangProvider'
import Modules from './Modules'
import Profiles from './Profiles'
import ThemeProvider from './ThemeProvider'
import { useAvatar } from './useAvatar'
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
  const registered = useRegistration(token, Boolean(isSignedIn))

  if (!isLoaded) return <main className="shell">…</main>
  if (!isSignedIn) {
    return (
      <main className="shell narrow">
        <SignIn routing="hash" />
      </main>
    )
  }
  if (!registered) return <main className="shell">…</main>
  return (
    <Workspace
      userName={user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? ''}
      token={token}
      onLogout={() => void signOut()}
      credentials={<Credentials />}
    />
  )
}

// Whoever signs in becomes a user of necsora-identity (or is linked to the one with their email).
// The app opens even if this fails, for example when the token carries no verified email.
function useRegistration(token: TokenSource, signedIn: boolean) {
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!signedIn) return
    let active = true
    createApi(token)
      .identity.PUT('/v1/tenants/{tenantId}/me', { params: { path: { tenantId } } })
      .catch(() => undefined)
      .finally(() => active && setDone(true))
    return () => {
      active = false
      setDone(false)
    }
  }, [token, signedIn])

  return done
}

type WorkspaceProps = { userName?: string; token: TokenSource; onLogout?: () => void; credentials?: ReactNode }

function Workspace({ userName, token, onLogout, credentials }: WorkspaceProps) {
  const { t } = useI18n()
  const api = useMemo(() => createApi(token), [token])
  const admin = [
    { id: 'users', label: t('section.users') },
    { id: 'agents', label: t('section.agents') },
    { id: 'groups', label: t('section.groups') },
    { id: 'profiles', label: t('section.profiles') },
    { id: 'modules', label: t('section.modules') },
  ]
  const menu = [{ id: 'admin', label: t('menu.admin'), items: admin }]
  const [section, setSection] = useState(HOME_SECTION)
  const avatar = useAvatar(api)
  const name = userName ?? t('user.local')
  const titles: Record<string, string> = { [HOME_SECTION]: t('section.home'), [ACCOUNT_SECTION]: t('settings.profile') }
  const title = titles[section] ?? admin.find((s) => s.id === section)?.label

  return (
    <AppShell
      userName={name}
      menu={menu}
      active={section}
      title={title ?? ''}
      photo={avatar.url}
      onSelect={setSection}
      onLogout={onLogout}
    >
      {section === 'groups' ? (
        <Groups api={api} />
      ) : section === 'profiles' ? (
        <Profiles api={api} />
      ) : section === 'agents' ? (
        <Agents api={api} />
      ) : section === 'modules' ? (
        <Modules api={api} />
      ) : section === ACCOUNT_SECTION ? (
        <Account userName={name} avatar={avatar} credentials={credentials} />
      ) : section === 'users' ? (
        <Users api={api} />
      ) : null}
    </AppShell>
  )
}
