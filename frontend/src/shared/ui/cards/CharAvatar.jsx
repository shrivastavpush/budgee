import { getInitials } from '@/shared/utils/helper.js'

const CharAvatar = ({ fullName, width, height, style, className = '' }) => {
  return (
    <div
      className={`${width || 'w-12'} ${height || 'h-12'} ${style || ''} flex items-center justify-center rounded-full bg-accent-soft font-semibold text-[var(--accent-strong)] ${className}`}
    >
      {getInitials(fullName || '')}
    </div>
  )
}

export default CharAvatar
