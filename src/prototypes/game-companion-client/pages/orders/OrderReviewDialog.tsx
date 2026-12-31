import { GenderAgeBadge } from '@/themes/yellow-black-companion/components'
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Star, X } from 'lucide-react'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { type ClientOrder } from '../../data/accountMockData'
import { clubs, companions } from '../../data/mockData'

function useOrderDialogFocus(onClose: () => void) {
  const dialogRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousActionGroup = previousFocus?.closest<HTMLElement>('.order-item, .order-detail-actions')
    const getFocusableElements = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter((element) => element.getClientRects().length > 0)
    getFocusableElements()[0]?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      const dialog = dialogRef.current
      if (event.key !== 'Tab' || !dialog) return

      const focusableElements = getFocusableElements()
      const first = focusableElements[0]
      const last = focusableElements.at(-1)
      if (!first || !last) {
        event.preventDefault()
        dialog.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const focusTarget = previousFocus?.isConnected
        ? previousFocus
        : previousActionGroup?.querySelector<HTMLElement>('.order-item__main, button:not(:disabled)')
      focusTarget?.focus()
    }
  }, [])

  return dialogRef
}

type ReviewTarget = 'companion' | 'club'

type ReviewImage = { id: string; url: string }

type ReviewDraft = { rating: number; content: string; images: ReviewImage[]; submitted: boolean; deleted?: boolean }

const emptyReviewDraft = (): ReviewDraft => ({ rating: 5, content: '', images: [], submitted: false })

export function OrderReviewDialog({ order, clubName, onClose, onSaveReview }: { order: ClientOrder; clubName: string; onClose: () => void; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  const dialogRef = useOrderDialogFocus(onClose)
  const [drafts, setDrafts] = useState<Record<ReviewTarget, ReviewDraft>>(order.review ? { companion: order.review.companion, club: order.review.club } : { companion: emptyReviewDraft(), club: emptyReviewDraft() })
  const [clubRatings, setClubRatings] = useState(order.review?.clubRatings ?? { attitude: order.review?.club.rating ?? 5, experience: order.review?.club.rating ?? 5, efficiency: order.review?.club.rating ?? 5 })
  const [anonymous, setAnonymous] = useState(order.review?.anonymous ?? false)
  const [confirmDelete, setConfirmDelete] = useState<ReviewTarget | null>(null)
  const companion = companions.find((item) => item.id === order.companionId)
  const club = clubs.find((item) => item.id === companion?.clubId)

  useEffect(() => {
    if (drafts.companion.submitted && drafts.club.submitted) dialogRef.current?.querySelector<HTMLElement>('footer button:not(:disabled)')?.focus()
  }, [dialogRef, drafts.companion.submitted, drafts.club.submitted])

  const updateDraft = (target: ReviewTarget, update: Partial<ReviewDraft>) => setDrafts((current) => ({
    ...current,
    [target]: { ...current[target], ...update },
  }))
  const addImages = async (target: ReviewTarget, event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const files = Array.from(input.files ?? []).filter(file => file.type.startsWith('image/'))
    input.value = ''
    const images = await Promise.all(files.map((file, index) => new Promise<ReviewImage>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve({ id: `${Date.now()}-${index}-${file.name}`, url: String(reader.result) })
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })))
    setDrafts(current => ({ ...current, [target]: { ...current[target], images: [...current[target].images, ...images] } }))
  }
  const removeImage = (target: ReviewTarget, image: ReviewImage) => updateDraft(target, { images: drafts[target].images.filter(item => item.id !== image.id) })
  const submitted = drafts.companion.submitted && drafts.club.submitted
  const canSubmit = (['companion', 'club'] as const).every((target) => drafts[target].rating > 0 && drafts[target].content.trim().length > 0) && Object.values(clubRatings).every((score) => score > 0)
  const reviewTargets: { id: ReviewTarget; label: string; name: string; initials: string; identityId: string }[] = [
    { id: 'companion', label: '陪玩', name: order.companionName, initials: companion?.initials ?? order.companionInitials, identityId: order.companionId },
    { id: 'club', label: '俱乐部', name: club?.name ?? clubName, initials: club?.initials ?? clubName.slice(0, 2), identityId: '' },
  ]

  const renderReviewImages = (target: ReviewTarget) => <div className="order-review-images"><span>评价图片</span><div className="order-review-image-list">{drafts[target].images.map((image, index) => <div className="order-review-image" key={image.id}><img src={image.url} alt={`待提交图片 ${index + 1}`} /><button type="button" aria-label={`移除图片 ${index + 1}`} onClick={() => removeImage(target, image)} hidden={submitted}><X size={14} /></button></div>)}{!submitted && <label className="order-review-upload"><input type="file" accept="image/*" multiple aria-label={`选择${reviewTargets.find((item) => item.id === target)?.label}评价图片`} onChange={(event) => addImages(target, event)} /><ImagePlus size={20} /><span>添加图片</span></label>}</div></div>

  return <><div className="order-action-overlay" data-overlay="order-review" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className="order-action-dialog order-review-dialog" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="order-review-title">
      <header><h2 id="order-review-title">服务评价</h2><button type="button" className="order-action-dialog__close" aria-label="关闭服务评价" onClick={onClose}><X size={17} /></button></header>
      <div className="order-review-form">
        {reviewTargets.map(({ id, label, name, initials, identityId }) => {
          const draft = drafts[id]
          return <section className="order-review-section" key={id} aria-label={`${label}评价`}>
            <div className="order-review-subject" data-review-companion-id={id === 'companion' ? order.companionId : undefined} data-review-club-id={id === 'club' ? club?.id : undefined}><AvatarMark initials={initials} size="md" /><div><strong>{id === 'companion' ? <UserNameWithLevel name={name} identityId={identityId} /> : name}</strong>{id === 'companion' && companion && <GenderAgeBadge gender={companion.gender} age={companion.age} />}</div>{submitted && <button type="button" className="order-review-delete" disabled={draft.deleted} aria-label={`${label}评价${draft.deleted ? '已删除' : '删除'}`} onClick={() => setConfirmDelete(id)}>{draft.deleted ? '已删除' : '删除评价'}</button>}</div>
            {id === 'companion' ? <fieldset className="order-review-rating" aria-required="true"><legend>陪玩评分</legend><div>{[1, 2, 3, 4, 5].map((score) => <button type="button" key={score} aria-label={`陪玩${score}分`} aria-pressed={draft.rating === score} className={draft.rating >= score ? 'is-selected' : ''} disabled={submitted} onClick={() => updateDraft(id, { rating: score })}><Star size={22} fill={draft.rating >= score ? 'currentColor' : 'none'} /></button>)}</div><span>{draft.rating} 分</span></fieldset> : (Object.entries({ attitude: '服务态度', experience: '游戏体验', efficiency: '接单效率' }) as [keyof typeof clubRatings, string][]).map(([key, dimension]) => <fieldset className="order-review-rating order-review-rating--dimension" aria-required="true" key={key}><legend>{dimension}</legend><span className="order-review-rating__label" aria-hidden="true">{dimension}</span><div>{[1, 2, 3, 4, 5].map((score) => <button type="button" key={score} aria-label={`${dimension}${score}分`} aria-pressed={clubRatings[key] === score} className={clubRatings[key] >= score ? 'is-selected' : ''} disabled={submitted} onClick={() => setClubRatings(current => ({ ...current, [key]: score }))}><Star size={22} fill={clubRatings[key] >= score ? 'currentColor' : 'none'} /></button>)}</div><span>{clubRatings[key]} 分</span></fieldset>)}
            <label className="order-review-content"><span>{label}评价内容</span><span className="order-review-textarea-wrap"><textarea readOnly={submitted} maxLength={100} value={draft.content} onChange={(event) => updateDraft(id, { content: event.target.value })} placeholder={`分享你对${label}服务的感受`} rows={3} /><small aria-live="polite">{Array.from(draft.content).length}/100</small></span></label>
            {renderReviewImages(id)}
          </section>
        })}
        <label className="order-review-anonymous"><span><strong>匿名评价</strong><small>开启后将隐藏你的昵称和头像</small></span><input type="checkbox" role="switch" checked={anonymous} disabled={submitted} onChange={event => setAnonymous(event.target.checked)} /></label>
      </div>
      <footer>{submitted ? <button type="button" className="client-button client-button--primary" onClick={onClose}>完成</button> : <button type="button" className="client-button client-button--primary" disabled={!canSubmit} onClick={() => { const review = { companion: { ...drafts.companion, submitted: true }, club: { ...drafts.club, rating: (clubRatings.attitude + clubRatings.experience + clubRatings.efficiency) / 3, submitted: true }, clubRatings, anonymous }; onSaveReview(order.id, review); onClose() }}>提交</button>}</footer>
    </section>
  </div>{confirmDelete && <ConfirmationDialog overlayId="order-review-delete-confirm" title="删除评价" message={`确认删除${confirmDelete === 'companion' ? '陪玩' : '俱乐部'}评价吗？`} confirmLabel="确认删除" onCancel={() => setConfirmDelete(null)} onConfirm={() => { if (order.review) { const review = { ...order.review, [confirmDelete]: { ...order.review[confirmDelete], deleted: true } }; onSaveReview(order.id, review); setDrafts(current => ({ ...current, [confirmDelete]: review[confirmDelete] })) } setConfirmDelete(null) }} />}</>
}
