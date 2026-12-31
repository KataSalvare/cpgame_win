type AvatarFrame = 'crown' | 'crystal' | 'blossom'

// 好友、陪玩资料和个人中心的独立演示数据使用不同的身份标识。
const framesByIdentity = new Map<string, AvatarFrame>([
  ['player', 'crown'],
  ['P-102860', 'crown'],
  ['friend-1', 'crystal'],
  ['P-102861', 'crystal'],
  ['companion-001', 'crystal'],
  ['P-001', 'crystal'],
  ['P-128606', 'crystal'],
  ['friend-2', 'blossom'],
  ['P-102862', 'blossom'],
  ['companion-004', 'blossom'],
  ['P-004', 'blossom'],
  ['P-128612', 'blossom'],
  ['companion-003', 'crown'],
  ['P-003', 'crown'],
  ['P-128608', 'crown'],
  ['P-128614', 'blossom'],
  ['P-128615', 'crown'],
])

export function getAvatarFrame(identityId?: string) {
  return identityId ? framesByIdentity.get(identityId) : undefined
}
