import { getMockUserId } from '../data/userId'
import { GenderAgeBadge } from '@/themes/yellow-black-companion/components'
import { useEffect, useMemo, useState } from 'react'
import { useDialogFocus } from '@/components/WindowsClient/useDialogFocus'
import { Clock3, Search, Star, Trash2, UsersRound } from 'lucide-react'
import { AvatarMark } from './AvatarMark'
import { ClubCard } from './ClubCard'
import { UserNameWithLevel } from './UserNameWithLevel'
import type { Club } from '../data/mockData'
import type { VoiceRoom } from '../data/socialMockData'

export type GlobalSearchUser = {
  id: string
  name: string
  initials: string
  profileId: string
  kind: '玩家' | '陪玩'
  gender: '女' | '男'
  age: number
  companionId?: string
  friendId?: string
}

type Props = {
  clubs: Club[]
  rooms: VoiceRoom[]
  users: GlobalSearchUser[]
  onClose: () => void
  onOpenClub: (clubId: string) => void
  onOpenRoom: (roomId: string) => void
  onOpenUser: (user: GlobalSearchUser) => void
}

type ResultTab = 'rooms' | 'clubs' | 'users'
type RoomSearchResult = { id: string; name: string; description: string; targetRoomId: string }
const HISTORY_KEY = 'game-companion-global-search-history'
const clubPublicId = (id: string) => id.replace(/^club-(\d+)$/i, 'C-$1')
const tabItems: { id: ResultTab; label: string }[] = [
  { id: 'rooms', label: '语音房' },
  { id: 'users', label: '用户' },
  { id: 'clubs', label: '俱乐部' },
]

function matchesUser(user: GlobalSearchUser, term: string) {
  return [user.name, user.profileId, user.id, getMockUserId(user.profileId)]
    .some(value => value.toLocaleLowerCase().includes(term))
}

function readHistory(): string[] {
  try {
    const value = window.localStorage.getItem(HISTORY_KEY)
    const parsed: unknown = value ? JSON.parse(value) : []
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

export function GlobalSearchPanel({ clubs, rooms, users, onClose, onOpenClub, onOpenRoom, onOpenUser }: Props) {
  const [query, setQuery] = useState('')
  const [history, setHistory] = useState(readHistory)
  const [activeTab, setActiveTab] = useState<ResultTab>('rooms')
  const normalizedQuery = query.trim().toLocaleLowerCase()

  const results = useMemo(() => {
    const includes = (value: string) => value.toLocaleLowerCase().includes(normalizedQuery)
    return {
      rooms: [
        ...rooms.filter((room) => includes(room.name)).map((room): RoomSearchResult => ({
          id: room.id,
          name: room.name,
          description: `语音分组 · ${room.channels.length} 个房间`,
          targetRoomId: room.id,
        })),
        ...(normalizedQuery === '11' ? [{
          id: 'search-room-11',
          name: '房间名称一二三四五六',
          description: '北境战术俱乐部 · 4/8 人 · ID：VR-0011',
          targetRoomId: 'room-ranked',
        }] : []),
      ],
      clubs: clubs.filter((club) => includes(club.name) || includes(club.id) || includes(clubPublicId(club.id))),
      users: users.filter(user => matchesUser(user, normalizedQuery)),
    }
  }, [clubs, normalizedQuery, rooms, users])
  const counts = { rooms: results.rooms.length, clubs: results.clubs.length, users: results.users.length }
  const totalResults = counts.rooms + counts.clubs + counts.users
  const recommendedClubs = clubs.filter((club) => club.featured).slice(0, 4)

  const selectFirstMatchingTab = (value: string) => {
    const term = value.trim().toLocaleLowerCase()
    if (!term) { setActiveTab('rooms'); return }
    if (term === '11' || rooms.some((room) => room.name.toLocaleLowerCase().includes(term))) setActiveTab('rooms')
    else if (users.some(user => matchesUser(user, term))) setActiveTab('users')
    else setActiveTab('clubs')
  }

  const panelRef = useDialogFocus()
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
    } catch {
      // Search remains usable when browser storage is unavailable.
    }
  }, [history])

  const rememberQuery = () => {
    const value = query.trim()
    if (value) {
      setHistory((current) => [value, ...current.filter((item) => item !== value)].slice(0, 8))
      try {
        const current = readHistory()
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify([value, ...current.filter((item) => item !== value)].slice(0, 8)))
      } catch {
        // Search remains usable when browser storage is unavailable.
      }
    }
  }

  const openResult = (action: () => void) => {
    rememberQuery()
    onClose()
    action()
  }

  return <div className="global-search-overlay" data-overlay="game-companion-global-search" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={panelRef} className="global-search-panel" onKeyDown={event => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }} role="dialog" aria-modal="true" aria-label="全局搜索" onMouseDown={(event) => event.stopPropagation()}>
      <form className="global-search-input" onSubmit={(event) => { event.preventDefault(); rememberQuery() }}>
        <label className="global-search-field">
          <Search size={18} aria-hidden="true" />
          <input autoFocus type="search" value={query} onChange={(event) => { setQuery(event.target.value); selectFirstMatchingTab(event.target.value) }} placeholder="搜索语音房、俱乐部或用户昵称 / ID" aria-label="搜索语音房、俱乐部或用户" />
        </label>
        <button type="button" className="global-search-escape" onClick={onClose}>Esc</button>
      </form>

      {!normalizedQuery ? <div className="global-search-content">
        <section className="global-search-section">
          <div className="global-search-section__heading"><h2><Clock3 size={15} />历史搜索</h2>{history.length > 0 && <button type="button" className="global-search-text-button" onClick={() => setHistory([])}><Trash2 size={14} />清空</button>}</div>
          {history.length ? <div className="global-search-chips">{history.map((item) => <button type="button" key={item} onClick={() => { setQuery(item); selectFirstMatchingTab(item) }}>{item}</button>)}</div> : <p className="global-search-muted">暂无搜索记录</p>}
        </section>
        <RecommendedClubs clubs={recommendedClubs} onSelect={(clubId) => openResult(() => onOpenClub(clubId))} />
      </div> : <>
        <nav className="global-search-tabs" aria-label="搜索结果分类">{tabItems.map((tab) => <button type="button" key={tab.id} className={activeTab === tab.id ? 'is-active' : ''} aria-pressed={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}>{tab.label}<span>{counts[tab.id]}</span></button>)}</nav>
        <div className="global-search-content global-search-content--results">
          {totalResults === 0 ? <>
            <div className="global-search-empty"><Search size={20} /><strong>没有找到相关内容</strong><span>试试俱乐部名称、俱乐部 ID、用户昵称或用户 ID</span></div>
            <RecommendedClubs clubs={recommendedClubs} onSelect={(clubId) => openResult(() => onOpenClub(clubId))} />
          </> : activeTab === 'rooms' ? counts.rooms ? results.rooms.map((room) => <button type="button" className="global-search-result global-search-result--room" key={room.id} onClick={() => openResult(() => onOpenRoom(room.targetRoomId))}><span className="global-search-result__icon"><UsersRound size={17} /></span><span className="global-search-result__text"><strong>{room.name}</strong><small>{room.description}</small></span><span className="global-search-result__kind">进入房间</span></button>) : <CategoryEmpty label="语音房" />
            : activeTab === 'clubs' ? counts.clubs ? results.clubs.map((club) => <button type="button" className="global-search-result global-search-result--club" data-club-id={club.id} key={club.id} onClick={() => openResult(() => onOpenClub(club.id))}><AvatarMark initials={club.initials} size="md" /><span className="global-search-result__text"><strong>{club.name}{club.selfOperated && <span className="global-search-result__owned">自营</span>}</strong><span className="global-search-result__rating"><Star size={12} fill="currentColor" />{club.rating.toFixed(1)}</span><span className="global-search-result__meta"><small>ID：{clubPublicId(club.id)}</small><span className="global-search-result__count" aria-label={`${club.companionCount} 位陪玩`}><UsersRound size={12} aria-hidden="true" />{club.companionCount}</span></span></span><span className="global-search-result__intro">{club.intro}</span></button>) : <CategoryEmpty label="俱乐部" />
              : counts.users ? results.users.map((user) => <button type="button" className="global-search-result global-search-result--user" key={user.id} onClick={() => openResult(() => onOpenUser(user))}><AvatarMark initials={user.initials} size="md" /><span className="global-search-result__text"><strong><UserNameWithLevel name={user.name} identityId={user.profileId} /><GenderAgeBadge gender={user.gender} age={user.age} /></strong><small>{getMockUserId(user.profileId)}</small></span><span className="global-search-result__kind">{user.kind}</span></button>) : <CategoryEmpty label="用户" />}
        </div>
      </>}
    </section>
  </div>
}

function CategoryEmpty({ label }: { label: string }) {
  return <div className="global-search-category-empty">没有找到相关{label}</div>
}

function RecommendedClubs({ clubs, onSelect }: { clubs: Club[]; onSelect: (clubId: string) => void }) {
  return <section className="global-search-section global-search-recommendations">
    <div className="global-search-section__heading"><h2>推荐俱乐部</h2></div>
    <div className="global-search-club-list">{clubs.map((club) => <ClubCard key={club.id} club={club} layout="gallery" onOpen={() => onSelect(club.id)} onBrowse={() => {}} onSelfOrder={() => {}} showActions={false} />)}</div>
  </section>
}
