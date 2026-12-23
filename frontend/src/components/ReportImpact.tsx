import type { ImpactChoices } from '../types'
import { useT } from '../i18n/useLanguage'
import styles from './ReportImpact.module.css'

const groups = {
  disabled: 'People with disabilities', older: 'Older adults', children: 'Children',
  strollers: 'People with strollers', other: 'Other groups',
}
const effects = {
  blocked: 'Passage blocked', detour: 'Detour required', fall: 'Risk of falling',
  visibility: 'Reduced visibility', assistance: 'Assistance needed',
}
const levels: Record<string, string> = {
  low: 'Low — minor inconvenience', medium: 'Medium — daily use is difficult',
  high: 'High — access blocked or injury risk', critical: 'Critical — immediate danger',
}

export function ImpactFields({ value, change }: { value: ImpactChoices; change: (next: ImpactChoices) => void }) {
  const t = useT()
  function choices(key: 'affectedGroups' | 'accessEffects', title: string, options: Record<string, string>) {
    const selected = value[key]?.split(',').filter(Boolean) ?? []
    return <fieldset className={styles.group}>
      <legend>{t(title)}</legend>
      {Object.entries(options).map(([code, label]) => <label key={code}>
        <input type="checkbox" checked={selected.includes(code)} onChange={e => {
          const next = e.target.checked ? [...selected, code] : selected.filter(item => item !== code)
          change({ [key]: next.join(',') })
        }} />{t(label)}
      </label>)}
    </fieldset>
  }
  return <div className={styles.fields}>
    <h3>{t('Accessibility impact')}</h3>
    <p>{t('Optional. Select all that apply. Describe the barrier without naming individuals.')}</p>
    {choices('affectedGroups', 'Who is affected?', groups)}
    {choices('accessEffects', 'How are they affected?', effects)}
    <label>{t('Problem severity')}
      <select className="form-input" value={value.severity ?? ''} onChange={e => change({ severity: e.target.value })}>
        <option value="">{t('Not specified')}</option>
        {Object.entries(levels).map(([code, label]) => <option key={code} value={code}>{t(label)}</option>)}
      </select>
    </label>
    {value.severity === 'critical' && <p role="status">{t('CityFix is not an emergency service.')}</p>}
  </div>
}

export function ImpactSummary({ value }: { value: ImpactChoices }) {
  const t = useT()
  function labels(codes: string | undefined, options: Record<string, string>) {
    return Object.entries(options).filter(([code]) => codes?.split(',').includes(code))
      .map(([, label]) => t(label)).join(', ')
  }
  if (!value.affectedGroups && !value.accessEffects && !value.severity) return null
  return <div className={styles.summary}>
    {value.affectedGroups && <p><strong>{t('Affected groups')}</strong> · {labels(value.affectedGroups, groups)}</p>}
    {value.accessEffects && <p><strong>{t('Accessibility impact')}</strong> · {labels(value.accessEffects, effects)}</p>}
    {value.severity && <p><strong>{t('Resident-reported severity')}</strong> · {t(levels[value.severity])}</p>}
  </div>
}
