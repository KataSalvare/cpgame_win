/** @name 筛选标签、评价卡片和进度条 */
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { Star } from 'lucide-react'
import './review-controls.css'

type FilterChipProps = Omit<ComponentPropsWithRef<'button'>, 'aria-pressed'> & { selected: boolean }

export function FilterChip({ selected, className = '', type = 'button', ...props }: FilterChipProps) {
  return <button {...props} type={type} aria-pressed={selected} className={`yb-filter-chip${selected ? ' is-active' : ''} ${className}`} />
}

type ReviewCardProps = {
  avatar: ReactNode
  author: string
  rating: number
  date: string
  children: ReactNode
  className?: string
}

export function ReviewCard({ avatar, author, rating, date, children, className = '' }: ReviewCardProps) {
  const score = rating.toFixed(1)
  return <article className={`yb-review ${className}`}>
    {avatar}
    <div className="yb-review__body">
      <div className="yb-review__heading">
        <strong>{author}</strong>
        <span className="yb-review__score" role="img" aria-label={`评分 ${score}`}><Star size={13} aria-hidden="true" />{score}</span>
        <time dateTime={date}>{date}</time>
      </div>
      {children}
    </div>
  </article>
}

type ProgressBarProps = {
  label: string
  value: number
  max?: number
  variant: 'wealth' | 'quick' | 'score' | 'download'
  className?: string
}

export function ProgressBar({ label, value, max = 100, variant, className = '' }: ProgressBarProps) {
  const limit = Number.isFinite(max) && max > 0 ? max : 100
  const current = Number.isFinite(value) ? Math.min(limit, Math.max(0, value)) : 0
  return <span className={`yb-progress yb-progress--${variant} ${className}`}
    role={variant === 'score' ? 'meter' : 'progressbar'} aria-label={label}
    aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Number(current.toFixed(2))}>
    <span style={{ width: `${current / limit * 100}%` }} />
  </span>
}
