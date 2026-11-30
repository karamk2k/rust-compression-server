import { onScopeDispose, reactive, ref } from 'vue'
import { defineStore } from 'pinia'
import { useFilesStore } from '@/features/files/files.store'
import { useFoldersStore } from '@/features/folders/folders.store'
import { useRealtimeStore } from '@/shared/realtime/realtime.store'
import { runWithConcurrency } from '@/shared/utils/concurrency'
import { errorMessage } from '@/shared/utils/errors'
import type { UploadCompletedFile } from '@/types/api'
import { enqueueUpload, getUploadJob } from './uploads.api'

export type UploadStatus = 'queued' | 'uploading' | 'processing' | 'done' | 'failed'

export interface UploadTask {
  localId: string
  jobId?: number
  name: string
  status: UploadStatus
  /** Byte upload progress, 0..1. */
  progress: number
  /** True once the server reports it started compressing (`upload.processing`). */
  compressing: boolean
  /** Size of the file picked by the user. */
  originalSize: number
  /** Stored size after compression, known once done. */
  storedSize?: number
  error?: string
}

type UploadTerminalEvent =
  | { job_id: number; status: 'done'; file?: UploadCompletedFile }
  | { job_id: number; status: 'failed'; error: string }

const REQUEST_CONCURRENCY = 4
/** How often to poll a job over HTTP in case its WebSocket event was missed. */
const RECONCILE_INTERVAL_MS = 15_000
const PROCESSING_TIMEOUT_MS = 60 * 60 * 1000
/** How long to remember an event that arrived before its upload request returned. */
const EARLY_EVENT_TTL_MS = 60_000
const HIDE_DONE_AFTER_MS = 4200
const HIDE_FAILED_AFTER_MS = 9000

/**
 * Upload pipeline:
 * 1. POST each file (max REQUEST_CONCURRENCY at a time) → server returns a job id.
 * 2. Wait for the job's `upload.completed` / `upload.failed` WebSocket event,
 *    polling the job over HTTP every RECONCILE_INTERVAL_MS as a fallback.
 */
export const useUploadsStore = defineStore('uploads', () => {
  const folders = useFoldersStore()
  const files = useFilesStore()
  const realtime = useRealtimeStore()

  const tasks = ref<UploadTask[]>([])

  const hideTimers = new Map<string, ReturnType<typeof setTimeout>>()
  const earlyEvents = new Map<number, UploadTerminalEvent>()
  const eventWaiters = new Map<number, Set<() => void>>()
  const reconciling = new Set<number>()

  onScopeDispose(() => {
    for (const timer of hideTimers.values()) clearTimeout(timer)
    hideTimers.clear()
  })

  function hideLater(task: UploadTask, delayMs: number) {
    clearTimeout(hideTimers.get(task.localId))
    hideTimers.set(
      task.localId,
      setTimeout(() => {
        tasks.value = tasks.value.filter((item) => item.localId !== task.localId)
        hideTimers.delete(task.localId)
      }, delayMs),
    )
  }

  function fail(task: UploadTask, error: string) {
    task.status = 'failed'
    task.error = error
    hideLater(task, HIDE_FAILED_AFTER_MS)
  }

  function wakeWaiters(jobId: number) {
    for (const resolve of eventWaiters.get(jobId) ?? []) resolve()
    eventWaiters.delete(jobId)
  }

  /** Resolves when an event for `jobId` arrives, or after `timeoutMs`. */
  function waitForEvent(jobId: number, timeoutMs: number) {
    return new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timeout)
        eventWaiters.get(jobId)?.delete(finish)
        resolve()
      }
      const timeout = setTimeout(finish, timeoutMs)
      const waiters = eventWaiters.get(jobId) ?? new Set<() => void>()
      waiters.add(finish)
      eventWaiters.set(jobId, waiters)
    })
  }

  function applyTerminalEvent(event: UploadTerminalEvent) {
    const task = tasks.value.find((candidate) => candidate.jobId === event.job_id)
    if (!task) {
      // The event beat the upload response; keep it until the task claims it.
      earlyEvents.set(event.job_id, event)
      setTimeout(() => earlyEvents.delete(event.job_id), EARLY_EVENT_TTL_MS)
      files.scheduleRefresh()
      return
    }

    if (event.status === 'done') {
      task.status = 'done'
      task.compressing = false
      if (event.file) {
        task.originalSize = Number(event.file.original_size) || task.originalSize
        task.storedSize = Number(event.file.compressed_size)
      }
      hideLater(task, HIDE_DONE_AFTER_MS)
    } else {
      fail(task, event.error || 'Processing failed')
    }
    wakeWaiters(event.job_id)
    files.scheduleRefresh()
  }

  function claimEarlyEvent(jobId: number) {
    const event = earlyEvents.get(jobId)
    if (!event) return false
    earlyEvents.delete(jobId)
    applyTerminalEvent(event)
    return true
  }

  /** Waits for a processing job to finish, falling back to HTTP polling. */
  async function reconcile(task: UploadTask) {
    const jobId = task.jobId
    if (!jobId || task.status !== 'processing' || reconciling.has(jobId)) return
    reconciling.add(jobId)

    try {
      if (claimEarlyEvent(jobId)) return

      const startedAt = Date.now()
      while (task.status === 'processing' && Date.now() - startedAt < PROCESSING_TIMEOUT_MS) {
        const eventWait = waitForEvent(jobId, RECONCILE_INTERVAL_MS)
        // The event may have landed between the loop check and registering the waiter.
        if (task.status !== 'processing') wakeWaiters(jobId)
        await eventWait
        if (task.status !== 'processing') return

        let job
        try {
          job = await getUploadJob(jobId)
        } catch (error) {
          console.warn(`Failed to reconcile upload job ${jobId}`, error)
          continue
        }
        if (job.status === 'done') {
          applyTerminalEvent({ job_id: jobId, status: 'done' })
          return
        }
        if (job.status === 'failed') {
          applyTerminalEvent({
            job_id: jobId,
            status: 'failed',
            error: job.error || 'Processing failed',
          })
          return
        }
      }

      if (task.status === 'processing') fail(task, 'Upload processing timeout')
    } finally {
      reconciling.delete(jobId)
    }
  }

  /** Re-checks every processing job (used after a WebSocket reconnect). */
  async function reconcileActive() {
    const active = tasks.value.filter((task) => task.jobId && task.status === 'processing')
    await Promise.allSettled(active.map(reconcile))
  }

  async function uploadFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return

    const folderId = folders.currentFolderId
    const queued: UploadTask[] = []

    await runWithConcurrency([...fileList], REQUEST_CONCURRENCY, async (file) => {
      const task = reactive<UploadTask>({
        localId: `${Date.now()}-${Math.random()}`,
        name: file.name,
        status: 'queued',
        progress: 0,
        compressing: false,
        originalSize: file.size,
      })
      tasks.value = [task, ...tasks.value]

      try {
        task.status = 'uploading'
        const response = await enqueueUpload(file, folderId, (fraction) => {
          task.progress = fraction
        })
        task.jobId = response.job_id
        task.status = 'processing'
        queued.push(task)
        claimEarlyEvent(response.job_id)
      } catch (error) {
        fail(task, errorMessage(error))
      }
    })

    await Promise.allSettled(queued.map(reconcile))
    await files.refreshAll()
  }

  let realtimeBound = false
  /** Subscribes to upload job events. Call once, before connecting. */
  function bindRealtime() {
    if (realtimeBound) return
    realtimeBound = true
    realtime.on<UploadTerminalEvent>('upload.completed', ({ payload }) =>
      applyTerminalEvent(payload),
    )
    realtime.on<UploadTerminalEvent>('upload.failed', ({ payload }) => applyTerminalEvent(payload))
    realtime.on<{ job_id: number }>('upload.processing', ({ payload }) => {
      const task = tasks.value.find((candidate) => candidate.jobId === payload.job_id)
      if (task && task.status === 'processing') task.compressing = true
    })
  }

  /** Opens the OS file picker and uploads the chosen files into the current folder. */
  function pickAndUpload() {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = true
    input.addEventListener('change', () => void uploadFiles(input.files), { once: true })
    input.click()
  }

  /** Removes a failed task from the list right away. */
  function dismiss(localId: string) {
    clearTimeout(hideTimers.get(localId))
    hideTimers.delete(localId)
    tasks.value = tasks.value.filter((task) => task.localId !== localId)
  }

  return { tasks, uploadFiles, pickAndUpload, reconcileActive, bindRealtime, dismiss }
})
