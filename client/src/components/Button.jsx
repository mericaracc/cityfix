export default function Button({ children, disabled, type = 'submit', onClick }) {
  return (
    <button type={type} className="primary w-full" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
