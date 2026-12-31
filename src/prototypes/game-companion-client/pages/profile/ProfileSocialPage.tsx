import { GenderAgeBadge } from '@/themes/yellow-black-companion/components'
import { useRemovalConfirmation } from '../../components/RemovalConfirmation'
import { UsersRound } from 'lucide-react'
import { MenuIcon } from '../../components/MenuIcon'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { favoriteClubs, favoriteUsers, favoriteVoiceRooms, personalFans } from '../../data/personalFavoritesMockData'
import clubAvatar from '../../assets/generated/club-avatar.webp'
import { type FavoriteTab } from './profileTypes'
import { EmptyPanel } from './EmptyPanel'

export function ProfileSocialPage({ favoriteTab, setFavoriteTab, visibleFavoriteClubs, visibleFavoriteUsers, visibleFavoriteVoiceRooms, requestRemoval, setVisibleFavoriteClubs, setVisibleFavoriteVoiceRooms, removeFollowedUser, isMutualFollow, followFan }: {
  favoriteTab: FavoriteTab
  setFavoriteTab: (tab: FavoriteTab) => void
  visibleFavoriteClubs: typeof favoriteClubs
  visibleFavoriteUsers: typeof favoriteUsers
  visibleFavoriteVoiceRooms: typeof favoriteVoiceRooms
  requestRemoval: ReturnType<typeof useRemovalConfirmation>['requestRemoval']
  setVisibleFavoriteClubs: React.Dispatch<React.SetStateAction<typeof favoriteClubs>>
  setVisibleFavoriteVoiceRooms: React.Dispatch<React.SetStateAction<typeof favoriteVoiceRooms>>
  removeFollowedUser: (id: string, name: string) => void
  isMutualFollow: (id: string) => boolean
  followFan: (fan: typeof personalFans[number]) => void
}) {
  return <section className="personal-module personal-favorites-module">
    <div className="personal-record-tabs" role="tablist" aria-label="我的社交类型">
      {([{ id: 'clubs', label: '关注的俱乐部', count: visibleFavoriteClubs.length }, { id: 'users', label: '关注的用户', count: visibleFavoriteUsers.length }, { id: 'fans', label: '我的粉丝', count: personalFans.length }, { id: 'rooms', label: '收藏的语音房', count: visibleFavoriteVoiceRooms.length }] as const).map((tab) => <button type="button" role="tab" aria-selected={favoriteTab === tab.id} className={favoriteTab === tab.id ? 'is-active' : ''} key={tab.id} onClick={() => setFavoriteTab(tab.id)}>{tab.label}<span>{tab.count}</span></button>)}
    </div>
    <div className="personal-favorite-panel" role="tabpanel">
      {favoriteTab === 'clubs' && (visibleFavoriteClubs.length ? <div className="personal-favorite-grid personal-favorite-grid--clubs">{visibleFavoriteClubs.map((club) => <article className="client-card personal-favorite-card" key={club.id}><AvatarMark initials={club.initials} imageUrl={clubAvatar} size="md" /><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong>{club.name}</strong><button type="button" className="personal-favorite-remove" onClick={() => requestRemoval('取消关注', club.name, () => setVisibleFavoriteClubs((current) => current.filter((item) => item.id !== club.id)))}>取消关注</button></div><small><UsersRound size={13} />{club.members} 位成员</small></div></article>)}</div> : <EmptyPanel icon={<MenuIcon name="club" size={22} />} title="暂无关注的俱乐部" />)}
      {favoriteTab === 'users' && (visibleFavoriteUsers.length ? <div className="personal-favorite-grid personal-favorite-grid--users">{visibleFavoriteUsers.map((user) => <article className="client-card personal-favorite-card" key={user.id}><AvatarMark initials={user.initials} identityId={user.userId} size="md" /><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong><UserNameWithLevel name={user.name} identityId={user.name} /></strong><button type="button" className="personal-favorite-remove" onClick={() => removeFollowedUser(user.id, user.name)}>{isMutualFollow(user.id) ? '互相关注' : '取消关注'}</button></div><div className="personal-favorite-user-meta"><span>ID：{user.userId}</span><GenderAgeBadge gender={user.gender} age={user.age} /></div></div></article>)}</div> : <EmptyPanel icon={<UsersRound size={22} />} title="暂无关注的用户" />)}
      {favoriteTab === 'fans' && (personalFans.length ? <div className="personal-favorite-grid personal-favorite-grid--users">{personalFans.map((fan) => <article className="client-card personal-favorite-card" key={fan.id}><AvatarMark initials={fan.initials} identityId={fan.userId} size="md" /><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong><UserNameWithLevel name={fan.name} identityId={fan.name} /></strong><button type="button" className="personal-favorite-remove" onClick={() => visibleFavoriteUsers.some((user) => user.id === fan.id) ? removeFollowedUser(fan.id, fan.name) : followFan(fan)}>{visibleFavoriteUsers.some((user) => user.id === fan.id) ? '互相关注' : '回关'}</button></div><div className="personal-favorite-user-meta"><span>ID：{fan.userId}</span><GenderAgeBadge gender={fan.gender} age={fan.age} /></div><small>{fan.followedAt}</small></div></article>)}</div> : <EmptyPanel icon={<UsersRound size={22} />} title="暂无粉丝" />)}
      {favoriteTab === 'rooms' && (visibleFavoriteVoiceRooms.length ? <div className="personal-favorite-grid personal-favorite-grid--rooms">{visibleFavoriteVoiceRooms.map((room) => <article className="client-card personal-favorite-room" key={room.id}><div className="personal-favorite-room__icon"><MenuIcon name="voice-room" size={19} /></div><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong>{room.name}</strong><button type="button" className="personal-favorite-remove" onClick={() => requestRemoval('取消收藏', room.name, () => setVisibleFavoriteVoiceRooms((current) => current.filter((item) => item.id !== room.id)))}>取消收藏</button></div><small><UserNameWithLevel name={room.owner} identityId={room.owner} /><span>{room.occupants}</span></small></div></article>)}</div> : <EmptyPanel icon={<MenuIcon name="voice-room" size={22} />} title="暂无收藏的语音房" />)}
    </div>
  </section>
}
