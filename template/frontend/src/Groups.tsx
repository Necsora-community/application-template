import { useCallback, useState, type FormEvent } from 'react'

import { tenantId, unwrap, type Api, type Group } from './api/client'
import { useI18n } from './i18n'
import { useList } from './useList'

// Groups of the application tenant and their members, kept by necsora-identity.
export default function Groups({ api }: { api: Api }) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const load = useCallback(
    () => unwrap(api.identity.GET('/v1/tenants/{tenantId}/groups', { params: { path: { tenantId } } })),
    [api],
  )
  const groups = useList(load)

  async function add(event: FormEvent) {
    event.preventDefault()
    try {
      await unwrap(
        api.identity.POST('/v1/tenants/{tenantId}/groups', {
          params: { path: { tenantId } },
          body: { name: name.trim() },
        }),
      )
      setName('')
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
    groups.reload()
  }

  return (
    <>
      <p className="muted">{t('groups.hint')}</p>
      <form className="fields" onSubmit={add}>
        <label>
          {t('groups.name')}
          <input required value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="submit">{t('form.add')}</button>
      </form>
      {(groups.failed || saveFailed) && (
        <p role="alert" className="error">
          {t(saveFailed ? 'error.save' : 'error.load')}
        </p>
      )}
      {groups.items.length === 0 ? (
        <p className="muted">{t('list.empty')}</p>
      ) : (
        <ul className="list">
          {groups.items.map((group: Group) => (
            <li key={group.id}>
              <div className="group-head">
                <span>
                  <strong>{group.name}</strong>
                  <span className="muted">{group.module}</span>
                </span>
                <button
                  className="ghost"
                  aria-expanded={open === group.id}
                  onClick={() => setOpen(open === group.id ? null : group.id)}
                >
                  {t('groups.members')}
                </button>
              </div>
              {open === group.id && <Members api={api} groupId={group.id} />}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Members({ api, groupId }: { api: Api; groupId: string }) {
  const { t } = useI18n()
  const [saveFailed, setSaveFailed] = useState(false)
  const loadMembers = useCallback(
    () =>
      unwrap(
        api.identity.GET('/v1/tenants/{tenantId}/groups/{group_id}/members', {
          params: { path: { tenantId, group_id: groupId } },
        }),
      ),
    [api, groupId],
  )
  const loadUsers = useCallback(
    () => unwrap(api.identity.GET('/v1/tenants/{tenantId}/users', { params: { path: { tenantId } } })),
    [api],
  )
  const members = useList(loadMembers)
  const users = useList(loadUsers)

  const path = (member: string) => ({ params: { path: { tenantId, group_id: groupId, member_id: member } } })

  async function save(call: () => Promise<{ response: Response }>) {
    try {
      const { response } = await call()
      setSaveFailed(!response.ok)
    } catch {
      setSaveFailed(true)
    }
    members.reload()
  }

  const nameOf = (id: string) => users.items.find((u) => u.id === id)?.displayName ?? id
  const candidates = users.items.filter(
    (u) => u.status === 'active' && !members.items.some((m) => m.memberId === u.id && m.direct),
  )

  return (
    <div className="group-members">
      {(members.failed || users.failed || saveFailed) && (
        <p role="alert" className="error">
          {t(saveFailed ? 'error.save' : 'error.load')}
        </p>
      )}
      <ul className="list">
        {members.items.map((member) => (
          <li key={member.memberId} className="entry">
            <span>
              <strong>{nameOf(member.memberId)}</strong>
              {!member.direct && <span className="muted">{t('groups.inherited')}</span>}
            </span>
            {member.direct && (
              <button
                className="ghost"
                onClick={() =>
                  void save(() =>
                    api.identity.DELETE(
                      '/v1/tenants/{tenantId}/groups/{group_id}/members/{member_id}',
                      path(member.memberId),
                    ),
                  )
                }
              >
                {t('groups.remove')}
              </button>
            )}
          </li>
        ))}
      </ul>
      <label>
        {t('groups.addMember')}
        <select
          value=""
          onChange={(e) => {
            const member = e.target.value
            void save(() =>
              api.identity.PUT('/v1/tenants/{tenantId}/groups/{group_id}/members/{member_id}', path(member)),
            )
          }}
        >
          <option value="">{t('groups.chooseUser')}</option>
          {candidates.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
