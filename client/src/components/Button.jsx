// The main submit button of every form.
export default function Button({ children, disabled }) {
  return (
    <button type="submit" className="primary w-full" disabled={disabled}>
      {children}
    </button>
  )
}
