import type { ReactNode } from 'react'
import styles from './Button.module.css'

type ButtonProps = { children: ReactNode; disabled?: boolean }

export default function Button({ children, disabled }: ButtonProps) {
  return (
    <button type="submit" className={`primary ${styles.submit}`} disabled={disabled}>
      {children}
    </button>
  )
}
