/** @name 身份标识与俱乐部评分 */
import { Mars, ShieldCheck, Star, Venus } from 'lucide-react'
import './profile-badges.css'

type GenderAgeProps = { gender: string; age: number | string; className?: string }

export function GenderAgeBadge({ gender, age, className = '' }: GenderAgeProps) {
  const kind = gender === '男' ? 'male' : gender === '女' ? 'female' : 'unknown'
  const Icon = kind === 'male' ? Mars : kind === 'female' ? Venus : null
  return <span className={`yb-age yb-age--${kind} ${className}`} role="img" aria-label={`${gender}，${age}岁`}>
    {Icon ? <Icon aria-hidden="true" /> : gender}
    <span>{age}</span>
  </span>
}

type IdentityProps = { kind: 'verified' | 'owned'; showShield?: boolean; className?: string }

export function IdentityBadge({ kind, showShield, className = '' }: IdentityProps) {
  const label = kind === 'verified' ? '已实名' : '自营'
  return <span className={`yb-identity yb-identity--${kind} ${className}`} role="img" aria-label={label}>
    {kind === 'owned' && showShield && <ShieldCheck size={13} aria-hidden="true" />}{label}
  </span>
}

type RatingProps = { rating: number; cover?: boolean; onClick?: () => void; className?: string }

export function ClubRating({ rating, cover, onClick, className = '' }: RatingProps) {
  const score = rating.toFixed(1)
  const classes = `yb-club-rating${cover ? ' yb-club-rating--cover' : ''} ${className}`
  const content = <><Star size={cover ? 13 : 14} aria-hidden="true" />{score}</>
  return onClick
    ? <button type="button" className={classes} onClick={onClick} aria-label={`查看俱乐部评价，评分 ${score}`}>{content}</button>
    : <span className={classes} role="img" aria-label={`评分 ${score}`}>{content}</span>
}
