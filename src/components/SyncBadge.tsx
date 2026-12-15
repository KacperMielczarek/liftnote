import { useStore, type SyncStatus } from '../store'
import { Icon } from './Icon'

const LABELS: Record<SyncStatus, { text: string; tone: string; icon: 'cloud' | 'cloudOff' | 'refresh' }> = {
  off: { text: 'Tylko na tym urządzeniu', tone: 'text-muted', icon: 'cloudOff' },
  syncing: { text: 'Synchronizacja…', tone: 'text-muted', icon: 'refresh' },
  synced: { text: 'Zapisano w chmurze', tone: 'text-accent', icon: 'cloud' },
  offline: { text: 'Offline – wyślę później', tone: 'text-gold', icon: 'cloudOff' },
  error: { text: 'Błąd synchronizacji', tone: 'text-red-500', icon: 'cloudOff' },
}

/** Mały napis pokazujący, czy dane są już w chmurze. */
export function SyncBadge({ compact = false }: { compact?: boolean }) {
  const { auth } = useStore()
  const l = LABELS[auth.sync]
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${l.tone}`} title={l.text}>
      <Icon name={l.icon} className={`size-3.5 ${auth.sync === 'syncing' ? 'animate-spin' : ''}`} />
      {!compact && l.text}
    </span>
  )
}
