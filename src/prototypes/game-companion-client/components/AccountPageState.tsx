import { PageStatePanel } from './PageStatePanel'

import type { ClientPageState } from '../clientTypes'

export type StateProps = { pageState: ClientPageState; onRetry: () => void }

export function AccountPageState({ pageState, onRetry }: StateProps) {
  if (pageState === 'normal') return null
  return <PageStatePanel
    state={pageState}
    title={pageState === 'empty' ? '暂时没有内容' : '页面暂不可用'}
    description={pageState === 'error' ? '加载遇到问题，请重试。' : '当前没有可展示的内容。'}
    actionLabel={pageState === 'error' ? '重新加载' : '返回个人中心'}
    onAction={onRetry}
  />
}
