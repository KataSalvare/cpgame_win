/** @name 俱乐部与陪玩评价列表 */
import { FilterChip, GlassButton, ReviewCard } from '@/themes/yellow-black-companion/components'
import type { Review } from '../data/mockData'
import { AvatarMark } from './AvatarMark'
import { demoImageKind } from './demoImage'
import { ImageLightbox } from './ImageLightbox'
import { ReviewContent } from './ReviewContent'

export type ReviewFilter = 'all' | 'images' | 'latest' | 'good' | 'middle' | 'poor'

type Props = {
  source: 'club' | 'companion'
  reviews: readonly Review[]
  filter: ReviewFilter
  onChange: (filter: ReviewFilter) => void
}

export function ReviewList({ source, reviews, filter, onChange }: Props) {
  const groups = {
    all: reviews,
    images: reviews.filter(review => review.images?.length),
    latest: reviews,
    good: reviews.filter(review => review.rating >= 4),
    middle: reviews.filter(review => review.rating >= 3 && review.rating < 4),
    poor: reviews.filter(review => review.rating < 3),
  }
  const items = filter === 'latest' ? [...reviews].sort((a, b) => b.date.localeCompare(a.date)) : groups[filter]
  const filters: [ReviewFilter, string][] = [
    ['all', '全部'], ['images', '带图评价'], ['latest', '最新'],
    ['good', `好评（${groups.good.length}）`], ['middle', `中评（${groups.middle.length}）`], ['poor', `差评（${groups.poor.length}）`],
  ]

  return <>
    <div className="review-filters" role="group" aria-label="评价筛选">
      {filters.map(([id, label]) => <FilterChip key={id} selected={filter === id} onClick={() => onChange(id)}>{label}</FilterChip>)}
    </div>
    {items.length ? <div className="review-list">{items.map(review =>
      <ReviewCard key={review.id} avatar={<AvatarMark initials={review.initials} size="sm" />}
        author={review.author} rating={review.rating} date={review.date}>
        <ReviewContent content={review.content} />
        {review.images?.length ? <ImageLightbox overlayId={`${source}-review-${review.id}`} images={review.images} label={`${review.author}的评价图片`}>
          {openImage => <div className="review-item__images" aria-label="评价图片">
            {review.images?.map((image, index) => <button type="button" className="review-item__image-button" key={`${review.id}-${image}`}
              aria-label={`查看评价图片 ${index + 1}`} onClick={() => openImage(index)}>
              <img data-demo-image={demoImageKind(image)} src={image} alt={`${review.author}的评价图片 ${index + 1}`} loading="lazy" />
            </button>)}
          </div>}
        </ImageLightbox> : null}
      </ReviewCard>
    )}</div> : <div className="client-inline-empty">
      <p>暂无符合条件的评价</p>
      <GlassButton onClick={() => onChange('all')}>查看全部评价</GlassButton>
    </div>}
  </>
}
