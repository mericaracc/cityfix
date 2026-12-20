import { useState } from 'react'
import { Link } from 'react-router'
import { useLanguage } from '../i18n/useLanguage'
import s from './Awareness.module.css'

function Street({ clear }: { clear: boolean }) {
  return <>
    <rect width="240" height="240" fill="#b2e3dc"/>
    <path fill="#f6ebd0" d="M0 0h240v124H0z"/>
    <path fill="#29485a" d="M0 126h240v114H0z"/>
    <path fill="#fff9e5" d="M73 144h94v14H73zm0 27h94v14H73zm0 27h94v14H73zm0 27h94v14H73z"/>
    <path fill="#d5bea1" d="M56 123l32-44h64l32 44z"/>
    <path fill="#f9b93e" d="M87 80h66v43H87z"/>
    <path stroke="#b67423" strokeWidth="4" strokeDasharray="3 7" d="M92 89h60M92 101h60M92 113h60"/>
    <g fill="#458e7b"><circle cx="12" cy="15" r="45"/><circle cx="226" cy="41" r="33"/></g>
    <g fill="#77b79a"><circle cx="9" cy="6" r="36"/><circle cx="220" cy="30" r="26"/></g>
    {clear ? <path d="M120 31v164m-19-20 19 20 19-20" stroke="#006557" strokeWidth="9" strokeDasharray="15 5" fill="none"/> :
      <g transform="translate(34 111)">
        <rect y="8" width="172" height="70" rx="22" fill="#102936" opacity=".4"/>
        <rect width="172" height="70" rx="22" fill="#ec694f"/>
        <path fill="#213b53" d="M28 11h106l12 15v20l-12 14H28L17 46V25z"/>
        <rect x="43" y="8" width="74" height="54" rx="10" fill="#ff916d"/>
        <path stroke="#ffeaaa" strokeWidth="7" d="M161 12v12m0 22v12"/>
      </g>}
    <circle cx="185" cy="47" r="21" fill={clear ? '#006557' : '#b93234'}/>
    <path d={clear ? 'M175 47l7 7 13-15' : 'M177 39l16 16m0-16-16 16'} stroke="white" strokeWidth="5" fill="none" strokeLinecap="round"/>
  </>
}

function Art({ index, label }: { index: number; label: string }) {
  return <svg viewBox="0 0 480 240" role="img" aria-label={label}>
    {index === 0 ? <>
      <Street clear={false}/><g transform="translate(240)"><Street clear /></g>
      <path stroke="white" strokeWidth="5" d="M240 0v240"/>
    </> : index === 1 ? <>
      <rect width="480" height="240" fill="#a7c7cd"/>
      <path stroke="#799da8" strokeWidth="3" d="M0 65h480M0 155h480M65 0L0 240M410 0l70 240"/>
      <path d="M188 0h98l107 240H75z" fill="#ffc447"/>
      {[0,1,2,3,4].map(i => <path key={i} d={`M${200+i*19} 0L${112+i*61} 240`} stroke="#cc811a" strokeWidth="10" strokeDasharray="60 14" strokeLinecap="round"/>)}
      <path d="M406 -10L247 176" stroke="#203950" strokeWidth="13" strokeLinecap="round"/>
      <path d="M400 0L250 172" stroke="white" strokeWidth="8"/>
      <path d="M288 128l-38 44" stroke="#e34837" strokeWidth="9"/>
      <circle cx="247" cy="176" r="10" fill="#18364d"/>
    </> : <>
      <rect width="480" height="240" fill="#e5d9fe"/>
      <circle cx="240" cy="190" r="165" fill="#c5adf2"/>
      <path d="M36 240q4-97 98-97t103 97" fill="#08786e"/>
      <path d="M254 240q14-96 99-96t97 96" fill="#ee6946"/>
      <circle cx="144" cy="110" r="46" fill="#a5593c"/>
      <path d="M100 144q-33-94 39-92 40-1 50 38l-56-5-11 59z" fill="#20354d"/>
      <circle cx="339" cy="110" r="46" fill="#f6b97f"/>
      <path d="M293 94q-5-46 49-45 69 3 58 109h-44l1-64-23-17z" fill="#493458"/>
      <g fill="#112e43"><circle cx="170" cy="106" r="4"/><circle cx="313" cy="106" r="4"/></g>
      <path d="M160 126q8 9 19 1m126 0q9 9 17-1" stroke="#572c33" strokeWidth="3" fill="none"/>
      <path d="M215 14h52q25 0 25 25t-25 25h-34l-24 16 4-16q-24-1-24-25t26-25" fill="#fff"/>
      {[222,241,260].map(x => <circle key={x} cx={x} cy="39" r="5" fill="#493458"/>)}
    </>}
  </svg>
}

export default function Awareness() {
  const { language } = useLanguage()
  const bs = language === 'bs'
  const [active, setActive] = useState<number | null>(null)
  const cards = [
    {
      title: bs ? 'Ostavi rampu slobodnom' : 'Keep the crossing clear',
      alt: bs ? 'Automobil blokira rampu lijevo. Desno je prolaz slobodan.' : 'A car blocks a dropped kerb on the left. The crossing on the right is clear.',
      intro: bs ? 'Jedan parkirani automobil može prekinuti cijelu rutu.' : 'One parked car can cut off an entire route.',
      body: bs ? 'Prije parkiranja provjeri obje strane prelaza. Ostavi dovoljno prostora da osoba u kolicima može prići rampi i okrenuti se.' : 'Before parking, check where the pavement slopes down to the street. Leave the approach and the landing clear so a wheelchair user has room to turn.',
      source: 'Bath & North East Somerset', url: 'https://www.bathnes.gov.uk/sites/default/files/2018-10/dropped_kerb_0.pdf',
    },
    {
      title: bs ? 'Taktilne staze' : 'What the raised lines mean',
      alt: bs ? 'Bijeli štap na žutoj taktilnoj stazi.' : 'A white cane on a yellow strip of raised paving.',
      intro: bs ? 'Taktilne površine pomažu pri orijentaciji.' : 'A change in texture can signal a crossing or guide someone along a path.',
      body: bs ? 'Različiti uzorci prenose različite informacije slijepim i slabovidnim osobama. Ostavi stazu slobodnom kada parkiraš bicikl ili romobil.' : 'Blind and partially sighted pedestrians use different patterns underfoot to find their way. When parking a scooter or bike, leave the tactile strip clear.',
      source: 'UK Department for Transport', url: 'https://www.gov.uk/guidance/the-highway-code/rules-for-pedestrians-1-to-35',
    },
    {
      title: bs ? 'Prvo pitaj' : 'Ask before helping',
      alt: bs ? 'Dvije osobe razgovaraju.' : 'Two people talking face to face.',
      intro: bs ? '„Želite li pomoć?” je dobar početak.' : '“Would you like a hand?” is a good place to start.',
      body: bs ? 'Sačekaj odgovor. Ako osoba prihvati pomoć, pitaj kako možeš pomoći. Poštuj i odgovor „ne”.' : 'Give the person time to answer. If they accept, ask what would be useful and follow their lead. Respect a no, too.',
      source: 'United Nations', url: 'https://tajikistan.un.org/sites/default/files/2026-05/A5_Disability%20Inclusive%20Communications%20rev%202024_0.pdf#page=32',
    },
  ]
  const current = active === null ? null : cards[active]
  return <section className={s.wrap}>
    <strong className={s.tag}>SARAJEVO &nbsp; / &nbsp; {bs ? 'PRISTUPAČNOST' : 'ACCESSIBILITY'}</strong>
    <h1>{bs ? 'Grad za sve' : 'A city for everyone'}</h1>
    <p>{bs ? 'Male promjene koje olakšavaju kretanje kroz Sarajevo.' : 'Small choices that make it easier to get around Sarajevo.'}</p>
    <div className={s.grid}>
      {cards.map((card, i) => <article key={i} className={s.card}>
        <Art label={card.alt} index={i}/>
        <div>
          <h2>{card.title}</h2>
          <p>{card.intro}</p>
          <button className="text-link" onClick={() => setActive(i)}>{bs ? 'Saznaj više' : 'Read more'} →</button>
        </div>
      </article>)}
    </div>
    {current && active !== null && <dialog aria-labelledby="article-title" className={s.dialog}
      ref={node => { if (node && !node.open) node.showModal() }} onClose={() => setActive(null)}>
      <Art label={current.alt} index={active}/>
      <div>
        <h2 id="article-title">{current.title}</h2>
        <p>{current.body}</p>
        <a className="text-link" target="_blank" rel="noreferrer" href={current.url}>{current.source} ↗</a>
        <footer>
          <Link className="primary" to="/report">{bs ? 'Prijavi problem' : 'Report a problem'}</Link>
          <button className="secondary" onClick={() => setActive(null)}>{bs ? 'Zatvori' : 'Close'}</button>
        </footer>
      </div>
    </dialog>}
  </section>
}
