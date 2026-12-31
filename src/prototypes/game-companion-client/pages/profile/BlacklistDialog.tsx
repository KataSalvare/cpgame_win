import { useState } from 'react'
import { MenuIcon } from '../../components/MenuIcon'
import { DialogPanel } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { type BlockedProfile } from '../../data/personalSettingsMockData'

export function BlacklistDialog({ profiles, onRemove, onClose }: { profiles: BlockedProfile[]; onRemove: (profileId: string) => void; onClose: () => void }) {
  const [removedId, setRemovedId] = useState<string | null>(null)
  const [profileToRemove, setProfileToRemove] = useState<BlockedProfile | null>(null)
  const visibleProfiles = profiles.filter((profile) => profile.id !== removedId)
  return <DialogPanel overlayId="profile-blacklist-dialog" title="黑名单" onClose={onClose} width={560}>
    {visibleProfiles.length ? <div className="personal-blacklist-list">{visibleProfiles.map((profile) => <article key={profile.id}><AvatarMark initials={profile.initials} size="sm" /><div><strong><UserNameWithLevel name={profile.name} identityId={profile.profileId} /></strong><small>{profile.profileId}</small></div><button type="button" className="client-button client-button--secondary" onClick={() => setProfileToRemove(profile)}>移除</button></article>)}</div> : <div className="personal-blacklist-empty"><MenuIcon name="blacklist" size={24} /><strong>黑名单为空</strong><span>被拉黑的玩家和陪玩会显示在这里</span></div>}
    {profileToRemove && <ConfirmationDialog overlayId="profile-blacklist-remove-confirm" title="移除黑名单" message={`确定将「${profileToRemove.name}」移出黑名单吗？`} confirmLabel="确认移除" onCancel={() => setProfileToRemove(null)} onConfirm={() => { onRemove(profileToRemove.id); setRemovedId(profileToRemove.id); setProfileToRemove(null) }} />}
  </DialogPanel>
}
