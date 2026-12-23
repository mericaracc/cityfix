import { paths } from './linePaths'

export default function LineIcon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
