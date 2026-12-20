import { useEffect, useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { deleteAlert, getAlerts, saveAlert, type CityAlert } from '../api'
import { useAuth } from '../auth/AuthContext'
import { errorMessage } from '../errors'
import { useT } from '../i18n/useLanguage'
import { neighborhoods } from '../neighborhoods'
import s from './AlertsPage.module.css'

const levels = { info: 'Information', warning: 'Warning', critical: 'Critical' }
const sections = { active: 'Active', scheduled: 'Scheduled', archive: 'Archive' }

function useAlerts() {
  const [data, setData] = useState<Awaited<ReturnType<typeof getAlerts>>>()
  const [error, setError] = useState('')
  const [version, refresh] = useState(0)
  useEffect(() => {
    let active = true
    let timer: number
    async function load() {
      try {
        const result = await getAlerts()
        if (active) {
          setData(result)
          setError('')
        }
      } catch (err) {
        if (active) setError(errorMessage(err))
      } finally {
        if (active) timer = window.setTimeout(load, 30000)
      }
    }
    void load()
    return () => { active = false; clearTimeout(timer) }
  }, [version])
  return { data, error, reload: () => refresh(v => v + 1) }
}

export function CriticalAlerts() {
  const t = useT()
  const { data, error } = useAlerts()
  const urgent = data?.alerts.filter(a => a.state === 'active' && a.level === 'critical')
  if (error || !urgent?.length) return null
  return <aside className={s.banner} aria-label={t('City alerts')}>
    <Link to="/alerts"><strong>{t('Critical')} · {urgent[0].neighborhood || t('Citywide')}</strong>
      {' — '}{urgent[0].title} · {t('City alerts')} ({urgent.length}) →</Link>
  </aside>
}

function Areas({ all }: { all: string }) {
  return <>
    <option value="">{all}</option>
    {Object.keys(neighborhoods).map(name => <option key={name}>{name}</option>)}
  </>
}

function AlertForm({ item, now, close, saved }: {
  item: CityAlert | null; now: string; close: () => void; saved: (state: CityAlert['state']) => void
}) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [start, setStart] = useState(item?.starts ?? now)
  async function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const read = (name: string) => String(fields.get(name))
    const ends = read('ends')
    if (ends <= start) return setError('End must be after start.')
    setBusy(true)
    try {
      await saveAlert({ ...(item && { id: item.id }), title: read('title'), message: read('message'),
        starts: start, ends, level: read('level') as CityAlert['level'], neighborhood: read('neighborhood') })
      saved(start > now ? 'scheduled' : ends <= now ? 'archive' : 'active')
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }
  return <form className={s.panel} onSubmit={submit}>
    <h2 className="section-title">{t(item ? 'Edit alert' : 'New alert')}</h2>
    <div className={s.grid}>
      <label>{t('Alert level')}<select className="form-input" name="level" defaultValue={item?.level}>
        {Object.entries(levels).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
      </select></label>
      <label>{t('Neighborhood')}<select className="form-input" name="neighborhood" defaultValue={item?.neighborhood}>
        <Areas all={t('Citywide')} />
      </select></label>
    </div>
    <label>{t('Title')}<input className="form-input" name="title" maxLength={100} required defaultValue={item?.title} /></label>
    <label>{t('Alert message')}<textarea className="form-input" name="message" rows={4} maxLength={1200}
      required defaultValue={item?.message} /></label>
    <div className={s.grid}>
      <label>{t('Starts (Sarajevo)')}<input type="datetime-local" name="starts" className="form-input"
        required value={start} onChange={e => setStart(e.target.value)} /></label>
      <label>{t('Ends (Sarajevo)')}<input type="datetime-local" name="ends" className="form-input"
        required min={start} defaultValue={item?.ends} /></label>
    </div>
    {error && <p role="alert" className="error-box">{t(error)}</p>}
    <div className={s.row}>
      <button className="primary" disabled={busy}>{t(item ? 'Save' : 'Publish alert')}</button>
      <button className="secondary" disabled={busy} type="button" onClick={close}>{t('Cancel')}</button>
    </div>
  </form>
}

export default function AlertsPage() {
  const t = useT()
  const admin = useAuth().user?.role === 'admin'
  const { data, error, reload } = useAlerts()
  const [tab, setTab] = useState<CityAlert['state']>('active')
  const [area, setArea] = useState('')
  const [editor, edit] = useState<CityAlert | null | undefined>(undefined)
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState('')
  const list = data?.alerts.filter(a => a.state === tab && (!area || !a.neighborhood || a.neighborhood === area))
  async function remove(item: CityAlert) {
    if (!window.confirm(t('Delete this alert?') + ' ' + item.title)) return
    try {
      await deleteAlert(item.id)
      setFailure('')
      setMessage('Alert deleted')
      reload()
    } catch (err) {
      setFailure(errorMessage(err))
    }
  }
  return <div className={s.page}>
    <header className={s.row}>
      <div><h1 className="page-title">{t('City alerts')}</h1>
        <p>{t('Local notices from city staff · Sarajevo time')}</p></div>
      {admin && editor === undefined && <button className="primary" disabled={!data}
        onClick={() => { edit(null); setMessage('') }}>+ {t('New alert')}</button>}
    </header>
    {admin && data && editor !== undefined && <AlertForm item={editor} now={data.now}
      close={() => edit(undefined)} saved={state => {
        setTab(state); setArea(''); edit(undefined); setMessage('Changes saved'); setFailure(''); reload()
      }} />}
    {message && <p role="status">{t(message)}</p>}
    <div className={s.row}>
      {(Object.keys(sections) as CityAlert['state'][]).filter(key => admin || key !== 'scheduled').map(key =>
        <button key={key} className={tab === key ? 'primary' : 'secondary'} aria-pressed={tab === key}
          onClick={() => setTab(key)}>{t(sections[key])}</button>)}
      <select className="form-input" aria-label={t('Neighborhood')} value={area} onChange={e => setArea(e.target.value)}>
        <Areas all={t('All neighborhoods')} />
      </select>
    </div>
    {(error || failure) && <p role="alert" className="error-box">{t(error || failure)}</p>}
    {!data && !error && <p role="status">{t('Loading…')}</p>}
    {list?.length === 0 && <p className={s.panel}>{t('No alerts in this section.')}</p>}
    {list?.map(item => <article key={item.id} className={s.panel} data-level={item.level}>
      <div className={s.row}><strong>{t(levels[item.level])}</strong>
        <span>{item.neighborhood || t('Citywide')}</span></div>
      <h2 className="section-title">{item.title}</h2>
      <p>{item.message}</p>
      <small>{item.starts.replace('T', ' ')} → {item.ends.replace('T', ' ')}</small>
      {admin && editor === undefined && <div className={s.row}>
        <button className="secondary" onClick={() => {
          edit(item); setMessage(''); window.scrollTo(0, 0)
        }}>{t('Edit')}</button>
        <button className="secondary" onClick={() => remove(item)}>{t('Delete')}</button>
      </div>}
    </article>)}
  </div>
}
