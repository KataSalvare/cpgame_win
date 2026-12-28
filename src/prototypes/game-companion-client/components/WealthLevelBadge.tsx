import tealBadge from '../assets/wealth-level-05.webp'
import purpleBadge from '../assets/wealth-level-10.webp'
import goldBadge from '../assets/wealth-level-13.webp'

function getWealthLevelIcon(level: number) {
  if (level <= 2) return tealBadge
  if (level <= 4) return purpleBadge
  return goldBadge
}

export function WealthLevelIcon({ level, className, alt = '' }: { level: number; className: string; alt?: string }) {
  return <img className={className} src={getWealthLevelIcon(level)} alt={alt} />
}

export function WealthLevelBadge({ level }: { level: number }) {
  const label = `财富等级 V${level}`
  return <span className="client-user-level-badge" title={label}>
    <WealthLevelIcon className="client-user-level-badge__icon" level={level} alt={label} />
    <span className="client-user-level-badge__text" aria-label={label}>V{level}</span>
  </span>
}
