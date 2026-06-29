import { expect, request } from '@playwright/test'
import WebSocket from 'ws'
import { env } from './env'

export async function imRequest<T>(
  userId: string,
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  data?: unknown,
): Promise<T> {
  const api = await request.newContext({
    baseURL: env.imHttpUrl,
    extraHTTPHeaders: {
      'X-IM-Key': env.imKey,
      'X-IM-User-Id': userId,
      'Content-Type': 'application/json',
    },
  })
  const response = method === 'GET'
    ? await api.get(path, { params: data as Record<string, string> | undefined })
    : method === 'POST'
      ? await api.post(path, { data })
      : await api.delete(path)

  expect(response.ok(), await response.text()).toBeTruthy()
  const body = await response.json()
  await api.dispose()
  return body as T
}

export interface WsEvent<T = any> {
  event: string
  data: T
}

export function openImSocket(userId: string): Promise<{
  socket: WebSocket
  waitFor: <T = any>(event: string, timeoutMs?: number) => Promise<WsEvent<T>>
  send: (event: string, data?: unknown) => void
  close: () => void
}> {
  const url = `${env.imWsUrl}/realtime?key=${encodeURIComponent(env.imKey)}&userId=${encodeURIComponent(userId)}`
  const socket = new WebSocket(url)
  const events: WsEvent[] = []
  const waiters: Array<{ event: string; resolve: (event: WsEvent) => void; reject: (error: Error) => void; timer: NodeJS.Timeout }> = []

  socket.on('message', (raw) => {
    const event = JSON.parse(String(raw)) as WsEvent
    events.push(event)
    const waiterIndex = waiters.findIndex(item => item.event === event.event)
    if (waiterIndex >= 0) {
      const [waiter] = waiters.splice(waiterIndex, 1)
      clearTimeout(waiter.timer)
      waiter.resolve(event)
    }
  })

  return new Promise((resolve, reject) => {
    socket.once('error', reject)
    socket.once('open', () => {
      resolve({
        socket,
        waitFor<T = any>(event: string, timeoutMs = 10_000) {
          const existingIndex = events.findIndex(item => item.event === event)
          if (existingIndex >= 0) {
            const [existing] = events.splice(existingIndex, 1)
            return Promise.resolve(existing as WsEvent<T>)
          }

          return new Promise<WsEvent<T>>((resolveWaiter, rejectWaiter) => {
            const timer = setTimeout(() => {
              const index = waiters.findIndex(item => item.event === event && item.resolve === resolveWaiter)
              if (index >= 0) {
                waiters.splice(index, 1)
              }
              rejectWaiter(new Error(`Timed out waiting for IM event: ${event}`))
            }, timeoutMs)
            waiters.push({ event, resolve: resolveWaiter as (event: WsEvent) => void, reject: rejectWaiter, timer })
          })
        },
        send(event: string, data = {}) {
          socket.send(JSON.stringify({ event, data }))
        },
        close() {
          waiters.splice(0).forEach(waiter => {
            clearTimeout(waiter.timer)
            waiter.reject(new Error('Socket closed'))
          })
          socket.close()
        },
      })
    })
  })
}
