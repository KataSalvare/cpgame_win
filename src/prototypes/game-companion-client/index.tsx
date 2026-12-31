import '@/themes/grayscale-prototype/components/standard-dialog.css'
import { type PrototypePreviewProps } from '@/prototypes/previewState'
import { type ClientPageState } from './clientTypes'
import { useClientLogic } from './hooks/useClientLogic'
import { ClientLayout } from './ClientLayout'
import './social.css'
import './workbench.css'
import './style.css'
import './high-fidelity.css'
import './sidebar-glass.css'
import './order-tables.css'
import './dark-appearance.css'

export default function GameCompanionClient(props: PrototypePreviewProps<ClientPageState>) {
  const client = useClientLogic(props)
  return <ClientLayout {...client} />
}
