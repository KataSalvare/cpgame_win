import { type ClientOrder } from '../../data/accountMockData'
import { clubs, companions } from '../../data/mockData'

export function getOrderClubName(order: ClientOrder) {
  const companion = companions.find((item) => item.id === order.companionId)
  return clubs.find((club) => club.id === companion?.clubId)?.name ?? '所属俱乐部'
}
