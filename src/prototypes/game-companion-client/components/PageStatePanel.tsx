import loadingImage from '../assets/page-states/state-loading.webp'
import emptyImage from '../assets/page-states/state-empty.webp'
import errorImage from '../assets/page-states/state-error.webp'

type Props = {
  state: 'loading' | 'empty' | 'error'
  title: string
  description: string
  onAction?: () => void
  actionLabel?: string
}

const states = {
  loading: { image: loadingImage, message: '正在加载，请稍候' },
  empty: { image: emptyImage, message: '暂无数据' },
  error: { image: errorImage, message: '加载失败，请稍后重试' },
}

export function PageStatePanel({ state, title, description, onAction, actionLabel }: Props) {
  const { image, message } = states[state]
  const isMissingService = state === 'error' && actionLabel === '返回陪玩详情'
  return <section className="client-state-panel" role={state === 'loading' ? 'status' : undefined} aria-live="polite">
    <img src={image} alt="" />
    <p>{isMissingService ? `${title}，${description}` : message}</p>
    {state === 'error' && onAction && actionLabel && <button type="button" className="client-state-panel__action" onClick={onAction}>{actionLabel}</button>}
  </section>
}
