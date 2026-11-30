import { onScopeDispose, ref } from 'vue'
import { defineStore } from 'pinia'
import { RealtimeClient, type RealtimeEnvelope, type RealtimeStatus } from './client'

/** The app's single WebSocket connection and its status. */
export const useRealtimeStore = defineStore('realtime', () => {
  const client = new RealtimeClient()
  const status = ref<RealtimeStatus>(client.status)

  client.onStatus((next) => {
    status.value = next
  })

  function on<T = unknown>(event: string, listener: (message: RealtimeEnvelope<T>) => void) {
    return client.on<T>(event, listener)
  }

  function connect() {
    client.connect()
  }

  function disconnect() {
    client.disconnect()
  }

  onScopeDispose(disconnect)

  return { status, on, connect, disconnect }
})
