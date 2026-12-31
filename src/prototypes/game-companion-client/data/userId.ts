// 仅供原型展示和搜索。路由、头像框、等级仍使用原来的身份标识。
export function getMockUserId(identity: string): string {
  if (/^\d{8}$/.test(identity)) return identity
  const number = /^(?:P-|companion-)(\d{1,6})$/.exec(identity)?.[1]
  if (number) return '10' + number.padStart(6, '0')

  // 目录扩展用户和排行榜用户没有数字档案号，按完整标识生成稳定的演示号码。
  const suffix = Array.from(identity).reduce((value, char) => (value * 31 + char.charCodeAt(0)) % 10000000, 0)
  return String(20000000 + suffix)
}
