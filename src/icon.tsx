import { Box } from 'lucide-react'
export function Icon({
  title,
  I,
  onClick,
  active,
  disabled = false,
}: {
  title: string
  I: typeof Box
  onClick: () => void
  active?: boolean
  disabled?: boolean
}) {
  return (
    <button
      className={'icon ' + (active ? 'active' : '')}
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
    >
      <I />
    </button>
  )
}
