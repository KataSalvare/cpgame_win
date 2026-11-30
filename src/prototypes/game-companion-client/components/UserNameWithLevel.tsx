import { getMockWealthLevel } from '../data/personalWealthLevelMockData'

type UserNameWithLevelProps = {
  name: string
  identityId: string
  className?: string
  supportLabel?: boolean
}

export function UserNameWithLevel({ name, identityId, className, supportLabel }: UserNameWithLevelProps) {
  const level = getMockWealthLevel(identityId)
  return <span className={['client-user-name', className].filter(Boolean).join(' ')}>
    <span className="client-user-name__text">{name}</span>
    {supportLabel && <span className="conversation-group-tag conversation-group-tag--support">客服</span>}
    <span className="client-user-level-badge" aria-label={`财富等级 V${level}`}>V{level}</span>
  </span>
}
