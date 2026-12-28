import { WealthLevelBadge } from './WealthLevelBadge'
import { getMockWealthLevel } from '../data/personalWealthLevelMockData'

type UserNameWithLevelProps = {
  name: string
  identityId: string
  className?: string
  supportLabel?: boolean
}

export function UserNameWithLevel({ name, identityId, className, supportLabel }: UserNameWithLevelProps) {
  return <span className={['client-user-name', className].filter(Boolean).join(' ')}>
    <span className="client-user-name__text">{name}</span>
    {supportLabel && <span className="conversation-group-tag conversation-group-tag--support">客服</span>}
    <WealthLevelBadge level={getMockWealthLevel(identityId)} />
  </span>
}
