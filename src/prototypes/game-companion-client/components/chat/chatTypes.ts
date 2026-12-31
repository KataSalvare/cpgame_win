import type { useSocialLogic } from '../../hooks/useSocialLogic'

export type SocialLogic = ReturnType<typeof useSocialLogic>

type PageState = 'normal' | 'loading' | 'empty' | 'error'

export type PageStateProps = { pageState: PageState; onRetry: () => void }

export type MentionMember = { id: string; name: string; initials: string }
