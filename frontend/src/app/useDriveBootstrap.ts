import { useFilesStore } from '@/features/files/files.store'
import { useFoldersStore } from '@/features/folders/folders.store'
import { useFolderNavigation } from '@/features/folders/useFolderNavigation'
import { useUploadsStore } from '@/features/uploads/uploads.store'
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import { useSessionStore } from './session.store'

/** Server events after which the visible drive data may be stale. */
const DRIVE_CHANGE_EVENTS = [
  'file.created',
  'file.moved',
  'file.deleted',
  'folder.created',
  'folder.renamed',
  'folder.moved',
  'folder.deleted',
]

/** Wires realtime events to the stores and loads the initial data. */
export function useDriveBootstrap() {
  const realtime = useRealtimeStore()
  const session = useSessionStore()
  const folders = useFoldersStore()
  const files = useFilesStore()
  const uploads = useUploadsStore()
  const { openFolder } = useFolderNavigation()

  let started = false

  function bindRealtime() {
    uploads.bindRealtime()
    for (const event of DRIVE_CHANGE_EVENTS) {
      realtime.on(event, () => files.scheduleRefresh())
    }

    // After a reconnect we may have missed events; re-sync everything.
    let connectedBefore = false
    realtime.on('connection.established', () => {
      if (connectedBefore) {
        void uploads.reconcileActive()
        files.scheduleRefresh()
      }
      connectedBefore = true
    })
    realtime.connect()
  }

  async function start() {
    if (started) return
    started = true
    bindRealtime()
    await Promise.all([session.refreshMe(), folders.refresh(), files.refreshSummary()])
    await openFolder(null)
  }

  return { start }
}
