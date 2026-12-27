import { useCallback, useState, type FormEvent } from 'react'

import { tenantId, type Api } from './api/client'
import type { components } from './api/anagrafica'
import { useI18n } from './i18n'
import { useList } from './useList'

type Schemas = components['schemas']
type Party = Schemas['PartySummary']
type AddressIn = Schemas['AddressIn']
type ContactIn = Schemas['ContactIn']
type Answer = { data?: unknown; error?: unknown; response: Response }

const emptyAddress: AddressIn = { countryCode: 'IT', street: '', streetNumber: '', municipalityCode: null, postalCode: '' }
const emptyContact: ContactIn = { type: 'email', value: '' }

/** What necsora-anagrafica says is wrong (Problem Details), to see its checks at work. */
function reason(error: unknown, response: Response) {
  const problem = (error ?? {}) as { detail?: unknown; errors?: unknown }
  const detail = problem.errors ?? problem.detail
  return `HTTP ${response.status}${detail ? ` – ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`
}

/** Runs a call and keeps why it failed. Answers whether it worked. */
function useSave(done: () => void) {
  const [problem, setProblem] = useState('')
  const save = useCallback(
    async (call: () => Promise<Answer>) => {
      try {
        const { error, response } = await call()
        setProblem(response.ok ? '' : reason(error, response))
        if (response.ok) done()
        return response.ok
      } catch (failure) {
        setProblem(String(failure))
        return false
      }
    },
    [done],
  )
  return { problem, save }
}

async function items<T>(call: Promise<{ data?: { items: T[] }; response: Response }>) {
  const { data, response } = await call
  if (!data) throw new Error(`HTTP ${response.status}`)
  return data
}

// A screen to try necsora-anagrafica: the people and companies of the application tenant.
export default function Anagrafica({ api }: { api: Api }) {
  const { t } = useI18n()
  const [search, setSearch] = useState('')
  const [deleted, setDeleted] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [erasing, setErasing] = useState<string | null>(null)
  const load = useCallback(
    () =>
      items(
        api.anagrafica.GET('/v1/tenants/{tenantId}/parties', {
          params: { path: { tenantId }, query: { q: search.trim() || undefined, includeDeleted: deleted } },
        }),
      ),
    [api, search, deleted],
  )
  const parties = useList(load)
  const { problem, save } = useSave(parties.reload)
  const path = (party: Party) => ({ params: { path: { tenantId, party_id: party.id } } })

  return (
    <>
      <NewParty api={api} onCreated={parties.reload} />
      <div className="fields">
        <label>
          {t('registry.search')}
          <input value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label className="check">
          <input type="checkbox" checked={deleted} onChange={(e) => setDeleted(e.target.checked)} />{' '}
          {t('registry.deleted')}
        </label>
      </div>
      {(parties.failed || problem) && (
        <p role="alert" className="error">
          {problem || t('error.load')}
        </p>
      )}
      {parties.items.length === 0 ? (
        <p className="muted">{t('list.empty')}</p>
      ) : (
        <ul className="list">
          {parties.items.map((party) => (
            <li key={party.id}>
              <div className="group-head">
                <span>
                  <strong>{party.displayName}</strong>
                  <span className="muted">
                    {t(party.type === 'natural_person' ? 'registry.person' : 'registry.company')}
                    {party.taxCode ? ` · ${party.taxCode}` : ''}
                    {party.deletedAt ? ` · ${t('registry.isDeleted')}` : ''}
                  </span>
                </span>
                <span className="entry-actions">
                  {party.deletedAt ? (
                    <button
                      className="ghost"
                      onClick={() =>
                        void save(() => api.anagrafica.POST('/v1/tenants/{tenantId}/parties/{party_id}/restoration', path(party)))
                      }
                    >
                      {t('registry.restore')}
                    </button>
                  ) : (
                    <>
                      <button className="ghost" aria-expanded={open === party.id} onClick={() => setOpen(open === party.id ? null : party.id)}>
                        {t('registry.open')}
                      </button>
                      <button
                        className="ghost"
                        onClick={() => void save(() => api.anagrafica.DELETE('/v1/tenants/{tenantId}/parties/{party_id}', path(party)))}
                      >
                        {t('registry.delete')}
                      </button>
                    </>
                  )}
                  {/* two clicks: erasure cannot be undone */}
                  <button
                    className="ghost"
                    onClick={() => {
                      if (erasing !== party.id) return setErasing(party.id)
                      setErasing(null)
                      void save(() => api.anagrafica.POST('/v1/tenants/{tenantId}/parties/{party_id}/erasure', path(party)))
                    }}
                  >
                    {t(erasing === party.id ? 'registry.eraseConfirm' : 'registry.erase')}
                  </button>
                </span>
              </div>
              {open === party.id && !party.deletedAt && <Details api={api} partyId={party.id} />}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function NewParty({ api, onCreated }: { api: Api; onCreated: () => void }) {
  const { t } = useI18n()
  const [type, setType] = useState<Schemas['PartyType']>('natural_person')
  const [names, setNames] = useState({ firstName: '', lastName: '', companyName: '', taxCode: '', vatNumber: '' })
  const [address, setAddress] = useState(emptyAddress)
  const [contact, setContact] = useState(emptyContact)
  // empties the municipality search too
  const [round, setRound] = useState(0)
  const { problem, save } = useSave(onCreated)
  const person = type === 'natural_person'
  const fields = person
    ? (['firstName', 'lastName', 'taxCode', 'vatNumber'] as const)
    : (['companyName', 'taxCode', 'vatNumber'] as const)

  async function add(event: FormEvent) {
    event.preventDefault()
    const data = Object.fromEntries(fields.map((f) => [f, names[f].trim() || null]))
    const saved = await save(() =>
      api.anagrafica.POST('/v1/tenants/{tenantId}/parties', {
        params: { path: { tenantId } },
        body: { ...data, type, addresses: [address], contacts: [contact] },
      }),
    )
    if (!saved) return
    setNames({ firstName: '', lastName: '', companyName: '', taxCode: '', vatNumber: '' })
    setAddress(emptyAddress)
    setContact(emptyContact)
    setRound((r) => r + 1)
  }

  return (
    <form onSubmit={add} aria-label={t('registry.new')}>
      <h2>{t('registry.new')}</h2>
      <div className="fields">
        <label>
          {t('registry.type')}
          <select value={type} onChange={(e) => setType(e.target.value as Schemas['PartyType'])}>
            <option value="natural_person">{t('registry.person')}</option>
            <option value="legal_entity">{t('registry.company')}</option>
          </select>
        </label>
        {fields.map((field) => (
          <label key={field}>
            {t(`registry.${field}`)}
            <input
              required={field !== 'taxCode' && field !== 'vatNumber'}
              value={names[field]}
              onChange={(e) => setNames({ ...names, [field]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <AddressFields key={round} api={api} value={address} onChange={setAddress} />
      <div className="fields">
        <ContactFields value={contact} onChange={setContact} />
        <button type="submit">{t('form.add')}</button>
      </div>
      {problem && (
        <p role="alert" className="error">
          {problem}
        </p>
      )}
    </form>
  )
}

type AddressFieldsProps = {
  api: Api
  value: AddressIn
  onChange: (a: AddressIn) => void
  /** Name of the municipality already chosen. */
  municipalityName?: string
}

function AddressFields({ api, value, onChange, municipalityName = '' }: AddressFieldsProps) {
  const { t, lang } = useI18n()
  const [search, setSearch] = useState(municipalityName)
  const italian = value.countryCode === 'IT'
  const loadCountries = useCallback(() => items(api.anagrafica.GET('/v1/countries')), [api])
  const countries = useList(loadCountries)
  const loadMunicipalities = useCallback(
    async () =>
      search.trim()
        ? items(api.anagrafica.GET('/v1/municipalities', { params: { query: { q: search.trim() } } }))
        : { items: [] },
    [api, search],
  )
  const municipalities = useList(loadMunicipalities)
  const municipality = municipalities.items.find((m) => m.code === value.municipalityCode)
  const set = (change: Partial<AddressIn>) => onChange({ ...value, ...change })

  return (
    <div className="fields">
      <label>
        {t('registry.country')}
        <select
          value={value.countryCode}
          onChange={(e) => set({ countryCode: e.target.value, municipalityCode: null, city: null, postalCode: '' })}
        >
          {countries.items.length === 0 && <option value="IT">IT</option>}
          {countries.items.map((c) => (
            <option key={c.code} value={c.code}>
              {lang === 'it' ? c.descriptionIt : c.descriptionEn}
            </option>
          ))}
        </select>
      </label>
      {italian ? (
        <>
          <label>
            {t('registry.municipalitySearch')}
            <input value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <label>
            {t('registry.municipality')}
            <select
              required
              value={value.municipalityCode ?? ''}
              onChange={(e) => {
                const chosen = municipalities.items.find((m) => m.code === e.target.value)
                set({ municipalityCode: e.target.value || null, postalCode: chosen?.postalCodes[0] ?? '' })
              }}
            >
              <option value="">{t('registry.choose')}</option>
              {value.municipalityCode && !municipality && (
                <option value={value.municipalityCode}>{value.municipalityCode}</option>
              )}
              {municipalities.items.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name} ({m.province})
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <label>
          {t('registry.city')}
          <input required value={value.city ?? ''} onChange={(e) => set({ city: e.target.value })} />
        </label>
      )}
      {/* free text, with suggestions: a wrong code shows the check of the component */}
      <label>
        {t('registry.postalCode')}
        <input required list="postal-codes" value={value.postalCode} onChange={(e) => set({ postalCode: e.target.value })} />
      </label>
      <datalist id="postal-codes">
        {municipality?.postalCodes.map((code) => <option key={code} value={code} />)}
      </datalist>
      <label>
        {t('registry.street')}
        <input required value={value.street} onChange={(e) => set({ street: e.target.value })} />
      </label>
      <label>
        {t('registry.streetNumber')}
        <input required value={value.streetNumber} onChange={(e) => set({ streetNumber: e.target.value })} />
      </label>
      <label>
        {t('registry.notes')}
        <input value={value.notes ?? ''} onChange={(e) => set({ notes: e.target.value || null })} />
      </label>
    </div>
  )
}

function ContactFields({ value, onChange }: { value: ContactIn; onChange: (c: ContactIn) => void }) {
  const { t } = useI18n()
  return (
    <>
      <label>
        {t('registry.contact')}
        <select value={value.type} onChange={(e) => onChange({ ...value, type: e.target.value as ContactIn['type'] })}>
          <option value="email">{t('registry.email')}</option>
          <option value="phone">{t('registry.phone')}</option>
        </select>
      </label>
      <label>
        {t('registry.value')}
        <input required value={value.value} onChange={(e) => onChange({ ...value, value: e.target.value })} />
      </label>
    </>
  )
}

// Addresses and contacts of a party: add, change (the old version stays in the history) and end.
function Details({ api, partyId }: { api: Api; partyId: string }) {
  const { t } = useI18n()
  const [history, setHistory] = useState(false)
  // the id being changed, or '' for a new one
  const [address, setAddress] = useState<{ id: string; value: AddressIn; city?: string }>({ id: '', value: emptyAddress })
  const [contact, setContact] = useState<{ id: string; value: ContactIn }>({ id: '', value: emptyContact })
  const path = { tenantId, party_id: partyId }
  const loadAddresses = useCallback(
    () =>
      items(
        api.anagrafica.GET('/v1/tenants/{tenantId}/parties/{party_id}/addresses', {
          params: { path: { tenantId, party_id: partyId }, query: { history } },
        }),
      ),
    [api, partyId, history],
  )
  const loadContacts = useCallback(
    () =>
      items(
        api.anagrafica.GET('/v1/tenants/{tenantId}/parties/{party_id}/contacts', {
          params: { path: { tenantId, party_id: partyId }, query: { history } },
        }),
      ),
    [api, partyId, history],
  )
  const addresses = useList(loadAddresses)
  const contacts = useList(loadContacts)
  const { reload: reloadAddresses } = addresses
  const { reload: reloadContacts } = contacts
  const reload = useCallback(() => {
    reloadAddresses()
    reloadContacts()
  }, [reloadAddresses, reloadContacts])
  const { problem, save } = useSave(reload)

  const period = (from: string, to: string | null) =>
    `${t('registry.since')} ${from}${to ? ` ${t('registry.until')} ${to}` : ''}`

  async function saveAddress(event: FormEvent) {
    event.preventDefault()
    const body = address.value
    const saved = await save(() =>
      address.id
        ? api.anagrafica.PUT('/v1/tenants/{tenantId}/parties/{party_id}/addresses/{address_id}', {
            params: { path: { ...path, address_id: address.id } },
            body,
          })
        : api.anagrafica.POST('/v1/tenants/{tenantId}/parties/{party_id}/addresses', { params: { path }, body }),
    )
    if (saved) setAddress({ id: '', value: emptyAddress })
  }

  async function saveContact(event: FormEvent) {
    event.preventDefault()
    const body = contact.value
    const saved = await save(() =>
      contact.id
        ? api.anagrafica.PUT('/v1/tenants/{tenantId}/parties/{party_id}/contacts/{contact_id}', {
            params: { path: { ...path, contact_id: contact.id } },
            body,
          })
        : api.anagrafica.POST('/v1/tenants/{tenantId}/parties/{party_id}/contacts', { params: { path }, body }),
    )
    if (saved) setContact({ id: '', value: emptyContact })
  }

  return (
    <div className="group-members">
      <label>
        <input type="checkbox" checked={history} onChange={(e) => setHistory(e.target.checked)} /> {t('registry.history')}
      </label>
      {(addresses.failed || contacts.failed || problem) && (
        <p role="alert" className="error">
          {problem || t('error.load')}
        </p>
      )}
      <h3>{t('registry.addresses')}</h3>
      <ul className="list">
        {addresses.items.map((a) => (
          <li key={a.id} className="entry">
            <span>
              <strong>
                {a.street} {a.streetNumber}, {a.postalCode} {a.city} {a.province ?? ''} {a.countryCode}
              </strong>
              <span className="muted">
                {period(a.validFrom, a.validTo)}
                {a.notes ? ` · ${a.notes}` : ''}
              </span>
            </span>
            {!a.validTo && (
              <span className="entry-actions">
                <button
                  className="ghost"
                  onClick={() =>
                    setAddress({
                      id: a.id,
                      city: a.countryCode === 'IT' ? a.city : '',
                      value: {
                        countryCode: a.countryCode,
                        street: a.street,
                        streetNumber: a.streetNumber,
                        municipalityCode: a.municipalityCode,
                        city: a.countryCode === 'IT' ? null : a.city,
                        postalCode: a.postalCode,
                        notes: a.notes,
                      },
                    })
                  }
                >
                  {t('registry.change')}
                </button>
                <button
                  className="ghost"
                  onClick={() =>
                    void save(() =>
                      api.anagrafica.DELETE('/v1/tenants/{tenantId}/parties/{party_id}/addresses/{address_id}', {
                        params: { path: { ...path, address_id: a.id } },
                      }),
                    )
                  }
                >
                  {t('registry.end')}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={saveAddress}>
        <AddressFields
          key={address.id}
          api={api}
          value={address.value}
          municipalityName={address.city}
          onChange={(value) => setAddress({ ...address, value })}
        />
        <button type="submit">{t(address.id ? 'registry.save' : 'form.add')}</button>
      </form>
      <h3>{t('registry.contacts')}</h3>
      <ul className="list">
        {contacts.items.map((c) => (
          <li key={c.id} className="entry">
            <span>
              <strong>{c.value}</strong>
              <span className="muted">{period(c.validFrom, c.validTo)}</span>
            </span>
            {!c.validTo && (
              <span className="entry-actions">
                <button
                  className="ghost"
                  onClick={() => setContact({ id: c.id, value: { type: c.type as ContactIn['type'], value: c.value } })}
                >
                  {t('registry.change')}
                </button>
                <button
                  className="ghost"
                  onClick={() =>
                    void save(() =>
                      api.anagrafica.DELETE('/v1/tenants/{tenantId}/parties/{party_id}/contacts/{contact_id}', {
                        params: { path: { ...path, contact_id: c.id } },
                      }),
                    )
                  }
                >
                  {t('registry.end')}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <form className="fields" onSubmit={saveContact}>
        <ContactFields value={contact.value} onChange={(value) => setContact({ ...contact, value })} />
        <button type="submit">{t(contact.id ? 'registry.save' : 'form.add')}</button>
      </form>
    </div>
  )
}
