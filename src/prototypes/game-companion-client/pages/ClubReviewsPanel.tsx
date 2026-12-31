import { ReviewList, type ReviewFilter } from '../components/ReviewList'
import { useState } from 'react'
import { ProgressBar } from '@/themes/yellow-black-companion/components'
import { clubReviews } from '../data/mockData'

export function ClubReviewsPanel() {
  const [filter, setFilter] = useState<ReviewFilter>('all')
  const scoreDimensions = [
    { label: '服务态度', score: 4.9 },
    { label: '游戏体验', score: 4.9 },
    { label: '接单效率', score: 4.9 },
  ]

  return <section className="detail-list-section club-reviews-panel" aria-label="俱乐部评价">
    <div className="club-review-scores" aria-label="俱乐部评价维度得分">
      {scoreDimensions.map(({ label, score }) => <div className="club-review-score" key={label}>
        <span>{label}</span>
        <strong>{score.toFixed(1)}</strong>
        <ProgressBar variant="score" label={label} value={score} max={5} />
        <span className="club-review-score__level">高</span>
      </div>)}
    </div>
    <ReviewList source="club" reviews={clubReviews} filter={filter} onChange={setFilter} />
  </section>
}
