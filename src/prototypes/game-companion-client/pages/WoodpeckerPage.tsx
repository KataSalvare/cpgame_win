import { GlassButton } from '@/themes/yellow-black-companion/components'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ImagePlus, Info, Search, ThumbsDown, ThumbsUp, TreeDeciduous, X } from 'lucide-react'
import { DialogPanel } from '@/components/WindowsClient'
import { PageStatePanel } from '../components/PageStatePanel'
import { ImageLightbox } from '../components/ImageLightbox'
import lifePhotoCafe from '../assets/generated/review.webp'
import lifePhotoCity from '../assets/generated/personal-life.webp'
import lifePhotoWindow from '../assets/generated/user-life.webp'
import { AvatarMark } from '../components/AvatarMark'
import { initialMyWoodpeckerTickets, publicWoodpeckerRecords, woodpeckerMockUsers, woodpeckerReasons, type PublicWoodpeckerRecord, type WoodpeckerTicket, type WoodpeckerTicketType, type WoodpeckerUser } from '../data/woodpeckerMockData'

type Props = {
  pageState: 'normal' | 'loading' | 'empty' | 'error'
  onRetry: () => void
  profile: { nickname: string; initials: string; avatarDataUrl?: string }
}

type Tab = 'mine' | 'public'
type TicketFilter = '全部工单' | '建议工单' | '鹰眼举报'
const woodpeckerSampleImages = [lifePhotoCafe, lifePhotoCity, lifePhotoWindow]

export function WoodpeckerPage({ pageState, onRetry, profile }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('mine')
  const [activeFilter, setActiveFilter] = useState<TicketFilter>('全部工单')
  const [tickets, setTickets] = useState(initialMyWoodpeckerTickets)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [ticketType, setTicketType] = useState<WoodpeckerTicketType>('suggestion')
  const [reason, setReason] = useState('')
  const [reasonOpen, setReasonOpen] = useState(false)
  const reasonRef = useRef<HTMLDivElement>(null)
  const [userCandidate, setUserCandidate] = useState<WoodpeckerUser | null>(null)
  const [userResultsOpen, setUserResultsOpen] = useState(false)
  const userSearchRef = useRef<HTMLDivElement>(null)
  const [reportedUser, setReportedUser] = useState('')
  const [reportedUserResult, setReportedUserResult] = useState<WoodpeckerUser | null>(null)
  const [reportedUserSearched, setReportedUserSearched] = useState(false)
  const [description, setDescription] = useState('')
  const [attachments, setAttachments] = useState<string[]>([])
  const [attachmentImages, setAttachmentImages] = useState<string[]>([])
  const [anonymous, setAnonymous] = useState(true)
  const [feedback, setFeedback] = useState<Record<string, 'like' | 'dislike' | null>>({})
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!reasonRef.current?.contains(event.target as Node)) setReasonOpen(false)
      if (!userSearchRef.current?.contains(event.target as Node)) setUserResultsOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  const visibleTickets = tickets.filter((ticket) => activeFilter === '全部工单' || (activeFilter === '建议工单' ? ticket.type === 'suggestion' : ticket.type === 'report'))
  const visiblePublicRecords = publicWoodpeckerRecords.filter((record) => {
    const keyword = appliedSearch.trim().toLocaleLowerCase()
    return !keyword || record.reportedUser.toLocaleLowerCase().includes(keyword) || record.reportedUserId.toLocaleLowerCase().includes(keyword)
  })
  const canSubmit = Boolean(description.trim()) && (ticketType === 'suggestion' || Boolean(reason && reportedUserResult))

  const searchReportedUser = () => {
    const keyword = reportedUser.trim().toLocaleLowerCase()
    const match = keyword ? woodpeckerMockUsers.find((user) => user.name.toLocaleLowerCase() === keyword || user.id.toLocaleLowerCase() === keyword) ?? null : null
    setReportedUserResult(null)
    setUserCandidate(match)
    setUserResultsOpen(true)
    setReportedUserSearched(true)
  }

  const resetForm = () => {
    setFormOpen(false)
    setTicketType('suggestion')
    setReason('')
    setReasonOpen(false)
    setUserCandidate(null)
    setUserResultsOpen(false)
    setReportedUser('')
    setReportedUserResult(null)
    setReportedUserSearched(false)
    setDescription('')
    setAttachments([])
    setAttachmentImages([])
    setAnonymous(true)
  }

  const submitTicket = () => {
    if (!canSubmit) return
    const now = new Date()
    const submittedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const ticket: WoodpeckerTicket = {
      id: `WD-${Date.now()}`,
      type: ticketType,
      status: '待处理',
      submittedAt,
      ...(ticketType === 'report' && reportedUserResult ? { reportedUser: reportedUserResult.name, reportedUserId: reportedUserResult.id, reason, anonymous } : { anonymous: false }),
      description: description.trim(),
      attachments,
      attachmentImages,
    }
    setTickets((current) => [ticket, ...current])
    setActiveTab('mine')
    setActiveFilter('全部工单')
    resetForm()
  }

  const addAttachments = (files: FileList | null) => {
    if (!files) return
    const selected = Array.from(files).slice(0, Math.max(0, 5 - attachments.length))
    setAttachments((current) => [...current, ...selected.map((file) => file.name)].slice(0, 5))
    void Promise.all(selected.map((file) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    }))).then((images) => setAttachmentImages((current) => [...current, ...images].slice(0, 5)))
  }

  if (pageState !== 'normal') return <div className="client-content woodpecker-state"><PageStatePanel state={pageState} title={pageState === 'empty' ? '暂无工单' : '鹰眼大厅暂不可用'} description={pageState === 'loading' ? '正在加载工单…' : pageState === 'error' ? '暂时无法加载，请重试。' : '当前没有可显示的工单。'} actionLabel={pageState === 'error' ? '重新加载' : '查看全部'} onAction={onRetry} /></div>

  return <div className="client-content woodpecker-page">
    <div className="woodpecker-tabs-row"><CategoryTabs className="woodpecker-tabs" label="鹰眼大厅分类" items={[{ id: 'mine', label: '我的鹰眼' }, { id: 'public', label: '鹰眼公示' }]} value={activeTab} onChange={setActiveTab} /><div className="woodpecker-info">
      <button type="button" className="woodpecker-info__button" aria-label="鹰眼大厅平台说明" aria-describedby="woodpecker-info-tooltip"><Info size={16} aria-hidden="true" /></button>
      <div id="woodpecker-info-tooltip" className="woodpecker-info__tooltip" role="tooltip">这里是鹰眼举报平台。发现问题后可提交建议或举报，并随时查看处理进度。</div>
    </div><GlassButton variant="primary" className="woodpecker-submit-button" onClick={() => setFormOpen(true)}>我要建议/举报</GlassButton></div>

    {activeTab === 'mine' ? <section className="woodpecker-panel" role="tabpanel" aria-label="我的鹰眼">
      <div className="woodpecker-filter-row" role="group" aria-label="工单类型">
        {(['全部工单', '建议工单', '鹰眼举报'] as const).map((filter) => <button key={filter} type="button" className={`woodpecker-filter${activeFilter === filter ? ' is-active' : ''}`} aria-pressed={activeFilter === filter} onClick={() => setActiveFilter(filter)}>{filter}</button>)}
      </div>
      {visibleTickets.length ? <div className="woodpecker-ticket-list">{visibleTickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} profile={profile} />)}</div> : <div className="woodpecker-empty"><TreeDeciduous size={30} /><strong>暂无{activeFilter === '全部工单' ? '' : activeFilter.replace('工单', '')}工单</strong></div>}
    </section> : <section className="woodpecker-panel" role="tabpanel" aria-label="鹰眼公示">
      <form className="woodpecker-search" onSubmit={(event) => { event.preventDefault(); setAppliedSearch(search) }}><label htmlFor="woodpecker-search-input">搜索被举报人昵称或者ID</label><input id="woodpecker-search-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索被举报人昵称或者ID" /><button type="submit" className="client-button client-button--secondary">搜索</button></form>
      {visiblePublicRecords.length ? <div className="woodpecker-ticket-list woodpecker-ticket-list--public">{visiblePublicRecords.map((record) => <PublicRecordCard key={record.id} record={record} feedback={feedback[record.id] ?? null} onFeedback={(value) => setFeedback((current) => ({ ...current, [record.id]: current[record.id] === value ? null : value }))} />)}</div> : <div className="woodpecker-empty"><TreeDeciduous size={30} /><strong>没有匹配的公示工单</strong></div>}
    </section>}

    {formOpen && <DialogPanel overlayId="woodpecker-submit" title="建议与举报" width={680} className="woodpecker-dialog" onClose={resetForm} footer={<><button type="button" className="client-button client-button--secondary" onClick={resetForm}>取消</button><button type="button" className="client-button client-button--primary" disabled={!canSubmit} onClick={submitTicket}>提交</button></>}>
      <div className="woodpecker-form">
        <fieldset className="woodpecker-form__fieldset"><legend><span aria-hidden="true">*</span>类型</legend><div className="woodpecker-choice-row">
          <label className={ticketType === 'suggestion' ? 'is-selected' : ''}><input type="radio" name="woodpecker-type" checked={ticketType === 'suggestion'} onChange={() => setTicketType('suggestion')} />意见建议</label>
          <label className={ticketType === 'report' ? 'is-selected' : ''}><input type="radio" name="woodpecker-type" checked={ticketType === 'report'} onChange={() => setTicketType('report')} />鹰眼举报</label>
        </div></fieldset>
        {ticketType === 'report' && <>
          <div className="woodpecker-form__field"><span id="woodpecker-reason-label"><b aria-hidden="true">*</b>举报原因</span><div ref={reasonRef} className="directory-select woodpecker-reason-select" onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); setReasonOpen(false) } }}><button type="button" className="directory-select__trigger" aria-labelledby="woodpecker-reason-label" aria-haspopup="listbox" aria-expanded={reasonOpen} onClick={() => setReasonOpen((open) => !open)}><span>{reason || '请选择举报原因'}</span><ChevronDown size={16} /></button>{reasonOpen && <div className="directory-select__menu" role="listbox" aria-label="举报原因选项">{woodpeckerReasons.map((item) => <button type="button" role="option" aria-selected={reason === item} className={`directory-select__option${reason === item ? ' is-selected' : ''}`} key={item} onClick={() => { setReason(item); setReasonOpen(false) }}>{item}</button>)}</div>}</div></div>
          <div className="woodpecker-form__field" ref={userSearchRef} onKeyDown={(event) => { if (event.key === 'Escape' && userResultsOpen) { event.stopPropagation(); setUserResultsOpen(false) } }}><label htmlFor="woodpecker-reported-user"><b aria-hidden="true">*</b>被举报人</label><div className="woodpecker-user-picker"><form className="woodpecker-user-search" onSubmit={(event) => { event.preventDefault(); searchReportedUser() }}><input id="woodpecker-reported-user" value={reportedUser} onChange={(event) => { setReportedUser(event.target.value); setReportedUserResult(null); setUserCandidate(null); setUserResultsOpen(false); setReportedUserSearched(false) }} placeholder="请输入完整昵称或 ID" /><button type="submit" className="client-button client-button--secondary" aria-label="搜索用户"><Search size={15} />搜索</button></form>
            {userResultsOpen && reportedUserSearched && <div className="directory-select__menu woodpecker-user-menu" role="listbox" aria-label="搜索用户结果">{userCandidate ? <button type="button" role="option" aria-selected={false} className="directory-select__option woodpecker-user-option" onClick={() => { setReportedUserResult(userCandidate); setReportedUser(userCandidate.name); setUserResultsOpen(false) }}><AvatarMark initials={userCandidate.name.slice(0, 1)} size="sm" /><span>{userCandidate.name}</span><small>{userCandidate.id}</small></button> : <p className="woodpecker-user-not-found" role="status">未找到用户</p>}</div>}</div>
            {reportedUserResult && <div className="woodpecker-user-result" role="status"><AvatarMark initials={reportedUserResult.name.slice(0, 1)} size="sm" /><span>{reportedUserResult.name}</span><span>{reportedUserResult.id}</span></div>}
          </div>
        </>}
        <label className="woodpecker-form__field"><span><b aria-hidden="true">*</b>说明</span><textarea value={description} maxLength={200} onChange={(event) => setDescription(event.target.value)} placeholder="请输入说明，最多输入200字" /><small>{description.length}/200</small></label>
        <section className="woodpecker-attachments" aria-labelledby="woodpecker-attachments-label"><div id="woodpecker-attachments-label">附件说明</div><ImageLightbox overlayId="woodpecker-upload-attachments" images={attachments.map((_, index) => attachmentImages[index] ?? woodpeckerSampleImages[index % woodpeckerSampleImages.length])} label="待提交附件">{(openImage) => <div className="woodpecker-attachments__list">
          {attachments.map((file, index) => <span className="woodpecker-attachment" key={`${file}-${index}`}><button type="button" className="woodpecker-attachment__preview" aria-label={`查看附件 ${file}`} onClick={() => openImage(index)}><img src={attachmentImages[index] ?? woodpeckerSampleImages[index % woodpeckerSampleImages.length]} alt="" /></button>{file}<button type="button" aria-label={`移除附件 ${file}`} onClick={() => { setAttachments((current) => current.filter((_, fileIndex) => fileIndex !== index)); setAttachmentImages((current) => current.filter((_, fileIndex) => fileIndex !== index)) }}><X size={13} /></button></span>)}
          {attachments.length < 5 && <button type="button" className="woodpecker-attachments__add" onClick={() => fileRef.current?.click()}><ImagePlus size={19} /><span>上传图片</span></button>}
          <input ref={fileRef} className="woodpecker-file-input" type="file" accept="image/*" multiple aria-label="选择投诉图片附件" onChange={(event) => { addAttachments(event.target.files); event.target.value = '' }} />
        </div>}</ImageLightbox></section>
        {ticketType === 'report' && <div className="woodpecker-anonymous-group"><label className="woodpecker-anonymous"><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />匿名提交</label><p>尊敬的用户，工单处理完成后将公示7天，期间其他用户可查看。如不愿公开信息，可选择匿名提交，但附件中的隐私信息请自行打码。公示期满后工单将不再对外展示。</p></div>}
      </div>
    </DialogPanel>}
  </div>
}

function TicketCard({ ticket, profile, showResponse = true }: { ticket: WoodpeckerTicket; profile: Props['profile']; showResponse?: boolean }) {
  return <article className="woodpecker-ticket client-card">
    <header className="woodpecker-ticket__header"><div className="woodpecker-submitter"><AvatarMark initials={ticket.anonymous ? '' : profile.initials} imageUrl={ticket.anonymous ? undefined : profile.avatarDataUrl} isDemoUser={!ticket.anonymous} size="sm" /><strong>{ticket.anonymous ? '匿名提交' : profile.nickname}</strong></div><span className={`woodpecker-status woodpecker-status--${ticket.status === '已处理' ? 'done' : 'pending'}`}>{ticket.status}</span><time><CalendarDays size={14} />{ticket.submittedAt}</time></header>
    <dl className="woodpecker-ticket__fields">
      <div><dt>类型</dt><dd>{ticket.type === 'suggestion' ? '意见建议' : '鹰眼举报'}</dd></div>
      {ticket.reason && <div><dt>举报原因</dt><dd>{ticket.reason}</dd></div>}
      {ticket.reportedUser && <div><dt>被举报人</dt><dd className="woodpecker-user-identity"><AvatarMark initials={ticket.reportedUser.slice(0, 1)} size="sm" /><span>{ticket.reportedUser}</span></dd></div>}
      <div><dt>补充说明</dt><dd>{ticket.description}</dd></div>
    </dl>
    {ticket.attachments.length > 0 && <ImageLightbox overlayId={`woodpecker-ticket-${ticket.id}`} images={ticket.attachments.map((_, index) => ticket.attachmentImages?.[index] ?? woodpeckerSampleImages[index % woodpeckerSampleImages.length])} label="工单附件">{(openImage) => <div className="woodpecker-ticket__attachments" aria-label="附件">{ticket.attachments.map((attachment, index) => <button type="button" key={`${attachment}-${index}`} aria-label={`查看附件 ${attachment}`} onClick={() => openImage(index)}><img src={ticket.attachmentImages?.[index] ?? woodpeckerSampleImages[index % woodpeckerSampleImages.length]} alt={attachment} /></button>)}</div>}</ImageLightbox>}
    {showResponse && ticket.response && <section className="woodpecker-response"><h3>官方处理回复</h3><p>{ticket.response}</p></section>}
  </article>
}

function PublicRecordCard({ record, feedback, onFeedback }: { record: PublicWoodpeckerRecord; feedback: 'like' | 'dislike' | null; onFeedback: (value: 'like' | 'dislike') => void }) {
  return <article className="woodpecker-ticket woodpecker-ticket--public client-card">
    <header className="woodpecker-ticket__header"><div className="woodpecker-submitter"><AvatarMark initials={record.anonymous ? '' : '用'} isDemoUser={!record.anonymous} size="sm" /><strong>{record.anonymous ? '匿名提交' : '用户提交'}</strong></div><span className="woodpecker-ticket__time"><CalendarDays size={14} />{record.submittedAt} 处理</span></header>
    <dl className="woodpecker-ticket__fields">
      <div><dt>类型</dt><dd>鹰眼举报</dd></div>
      <div><dt>被举报人</dt><dd className="woodpecker-user-identity"><AvatarMark initials={record.reportedUser.slice(0, 1)} size="sm" /><span>{record.reportedUser}</span></dd></div>
      {record.reason && <div><dt>举报原因</dt><dd>{record.reason}</dd></div>}
      <div><dt>补充说明</dt><dd>{record.description}</dd></div>
    </dl>
    {record.attachments.length > 0 && <ImageLightbox overlayId={`woodpecker-public-${record.id}`} images={record.attachments.map((_, index) => record.attachmentImages?.[index] ?? woodpeckerSampleImages[index % woodpeckerSampleImages.length])} label="工单附件">{(openImage) => <div className="woodpecker-ticket__attachments" aria-label="附件">{record.attachments.map((attachment, index) => <button type="button" key={`${attachment}-${index}`} aria-label={`查看附件 ${attachment}`} onClick={() => openImage(index)}><img src={record.attachmentImages?.[index] ?? woodpeckerSampleImages[index % woodpeckerSampleImages.length]} alt={attachment} /></button>)}</div>}</ImageLightbox>}
    <section className="woodpecker-response"><h3>官方处理回复</h3><p>{record.response}</p><div className="woodpecker-response__feedback"><button type="button" aria-label="有帮助" aria-pressed={feedback === 'like'} onClick={() => onFeedback('like')}><ThumbsUp size={15} />{record.likes + (feedback === 'like' ? 1 : 0)}</button><button type="button" aria-label="没帮助" aria-pressed={feedback === 'dislike'} onClick={() => onFeedback('dislike')}><ThumbsDown size={15} />{record.dislikes + (feedback === 'dislike' ? 1 : 0)}</button></div></section>
  </article>
}
