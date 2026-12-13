import { useEffect, useRef } from 'react'
import { useT } from '../i18n/useLanguage'
import styles from './ReportSteps.module.css'

const steps = [
  { name: 'Location', heading: '1. Choose a location' },
  { name: 'Category', heading: '2. Choose a category' },
  { name: 'Description', heading: '3. Describe the problem' },
  { name: 'Photo and review', heading: '4. Photo and review' },
]

type ReportStepsProps = { step: number }

export default function ReportSteps({ step }: ReportStepsProps) {
  const t = useT()
  // Announce the new step before scrolling.
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
  }, [step])

  return (
    <div className={styles.progress}>
      <p id="report-progress" className={styles.stepNumber}>{t('Step {n} of 4', { n: step })}</p>
      <div role="progressbar" aria-labelledby="report-progress" aria-valuenow={step} aria-valuemax={steps.length}
        className={styles.bar}>
        <div className={styles.completed} style={{ width: `${step / steps.length * 100}%` }} />
      </div>
      <ol className={styles.steps}>
        {steps.map(({ name }, index) => {
          const number = index + 1
          return (
            <li key={name} aria-current={number === step ? 'step' : undefined}
              className={styles.step}>
              <span aria-hidden="true" className={number <= step ? styles.reached : undefined}>
                {number < step ? '✓' : number}
              </span>
              {t(name)}
            </li>
          )
        })}
      </ol>
      <h2 id="step-heading" ref={heading} tabIndex={-1} className={`section-title ${styles.heading}`}>
        {t(steps[step - 1].heading)}
      </h2>
    </div>
  )
}
