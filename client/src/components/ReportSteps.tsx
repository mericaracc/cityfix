import { useEffect, useRef } from 'react'
import { useT } from '../i18n/useLanguage'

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
    <div className="space-y-3">
      <p id="report-progress" className="text-sm font-semibold">{t('Step {n} of 4', { n: step })}</p>
      <div role="progressbar" aria-labelledby="report-progress" aria-valuenow={step} aria-valuemax={steps.length}
        className="h-2 overflow-hidden rounded-full bg-muted/30">
        <div className="h-full bg-coral" style={{ width: `${step / steps.length * 100}%` }} />
      </div>
      <ol className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {steps.map(({ name }, index) => {
          const number = index + 1
          return (
            <li key={name} aria-current={number === step ? 'step' : undefined}
              className="flex items-start gap-2 text-muted aria-[current=step]:font-bold aria-[current=step]:text-light">
              <span aria-hidden="true" className={number <= step ? 'font-bold text-coral' : ''}>
                {number < step ? '✓' : number}
              </span>
              {t(name)}
            </li>
          )
        })}
      </ol>
      <h2 id="step-heading" ref={heading} tabIndex={-1} className="section-title pt-2">
        {t(steps[step - 1].heading)}
      </h2>
    </div>
  )
}
