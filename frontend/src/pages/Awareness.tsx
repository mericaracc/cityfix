import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useLanguage } from '../i18n/useLanguage'
import useWeather from '../useWeather'
import { lessons, type Lesson } from './awarenessContent'
import Art from './AwarenessArt'
import s from './Awareness.module.css'

function Article({ card, index, close }: { card: Lesson; index: number; close: () => void }) {
  const { language, t } = useLanguage()
  const bs = language === 'bs'
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  // Closing the native dialog first restores focus to the control that opened it.
  return <dialog ref={dialog} className={s.dialog} aria-labelledby="article-title" onClose={close}>
    <header>
      <h2 id="article-title">{card.title}</h2>
      <button className="secondary" onClick={() => dialog.current?.close()}>{t('Close')} <span aria-hidden="true">×</span></button>
    </header>
    <div className={s.scroll} tabIndex={0} role="region" aria-label={card.title}>
      <Art index={index} label={card.alt} />
      <div className={s.article}>
        <p>{card.body}</p>
        {card.url && <a className="text-link" target="_blank" rel="noreferrer" href={card.url}>{card.source} ↗</a>}
        <Link className="primary" to={'/report?category=' + card.category}>{t('Report a problem')}</Link>
        {card.topic === 'community' && <Link className="text-link" to="/community#events">{bs ? 'Pridruži se akciji' : 'Join an event'} →</Link>}
      </div>
    </div>
  </dialog>
}

function localDay() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Sarajevo' })
}

export default function Awareness() {
  const { language, t } = useLanguage()
  const bs = language === 'bs'
  const weather = useWeather()
  const cards = lessons(bs)
  const topics: Record<string, string> = {
    all: t('All'), access: t('Accessibility'), environment: bs ? 'Okoliš' : 'Environment',
    roads: bs ? 'Sigurnost u saobraćaju' : 'Road safety', winter: bs ? 'Zimi' : 'Winter safety',
    community: t('Community'), spaces: bs ? 'Javni prostori' : 'Public spaces',
  }
  const [topic, setTopic] = useState('all')
  const [active, setActive] = useState<number | null>(null)

  // The daily tip changes at Sarajevo midnight, independent of the viewer's time zone.
  const [date, setDate] = useState(localDay)
  useEffect(() => {
    const timer = setInterval(() => setDate(localDay()), 60000)
    return () => clearInterval(timer)
  }, [])
  const dayIndex = Math.floor(Date.parse(date) / 86400000) % cards.length
  const localTip = weather?.icyRisk ? 5 : weather?.current.snowfall ? 10 : weather?.current.precipitation ? 9 : null
  const daily = dayIndex === localTip ? (dayIndex + 1) % cards.length : dayIndex
  const tip = cards[daily]
  const readMore = bs ? 'Saznaj više' : 'Read more'
  return <section className={s.wrap}>
    <header>
      <strong className={s.tag}>Sarajevo / {bs ? 'Svijest' : 'Awareness'}</strong>
      <h1>{bs ? 'Grad za sve' : 'A city for everyone'}</h1>
      <p>{bs ? 'Otkrij kako tvoji izbori utiču na ljude koji dijele grad s tobom.' : 'See how small choices shape everyday life on Sarajevo’s streets.'}</p>
    </header>
    <div className={s.tips}>
      <section className={s.daily}>
        <strong className={s.tag}>{bs ? 'Jeste li znali?' : 'Did you know?'}</strong>
        <p>{tip.body}</p>
        <button className="text-link" onClick={() => setActive(daily)}>{tip.title} →</button>
      </section>
      {localTip !== null && <section className={s.weather}>
        <strong className={s.tag}>{bs ? 'Vrijeme u Sarajevu' : 'Sarajevo weather'} · {weather?.current.temperature}°C</strong>
        <p>{localTip === 5 ? (bs ? 'Moguća poledica' : 'Ice is possible') :
          localTip === 10 ? (bs ? 'Pada snijeg' : 'Snowfall reported') : (bs ? 'Padavine u gradu' : 'Precipitation reported')}</p>
        <button className="text-link" onClick={() => setActive(localTip)}>{cards[localTip].title} →</button>
      </section>}
    </div>
    <div className={s.filters} role="group" aria-label={bs ? 'Teme' : 'Topics'}>
      {Object.entries(topics).map(([id, name]) => <button key={id} aria-pressed={topic === id}
        onClick={() => setTopic(id)}>{name}</button>)}
    </div>
    <div className={s.grid}>
      {cards.map((card, i) => (topic === 'all' || card.topic === topic) && <article key={i} className={s.card}>
        <Art label={card.alt} index={i}/>
        <div>
          <strong className={s.tag}>{topics[card.topic]}</strong>
          <h2>{card.title}</h2>
          <p>{card.intro}</p>
          <button className="text-link" aria-label={readMore + ' · ' + card.title} onClick={() => setActive(i)}>{readMore} →</button>
        </div>
      </article>)}
    </div>
    <section className={s.actions}>
      <h2>{bs ? 'Uključi se' : 'Take action'}</h2>
      <Link className="primary" to="/report">{t('Report a problem')}</Link>
      <Link className="secondary" to="/community#events">{t('Volunteer events')}</Link>
      <Link className="secondary" to="/community#access">{t('Accessibility map')}</Link>
    </section>
    {active !== null && <Article index={active} card={cards[active]} close={() => setActive(null)}/>}
  </section>
}
