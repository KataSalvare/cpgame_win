type MessageDecoration = {
  bubble?: 'gold' | 'frost' | 'blossom'
  tail?: 'star' | 'crystal' | 'flower'
}

// 装扮按发送者匹配，气泡和尾灯分别配置。
const decorations = new Map<string, MessageDecoration>([
  ['player', { bubble: 'gold', tail: 'star' }],
  ['friend-1', { bubble: 'frost', tail: 'crystal' }],
  ['companion-001', { bubble: 'frost', tail: 'crystal' }],
  ['friend-2', { bubble: 'blossom' }],
  ['friend-3', { tail: 'flower' }],
])

export function getMessageDecoration(senderId: string) {
  return decorations.get(senderId)
}
