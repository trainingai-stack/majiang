import { expect, request } from '@playwright/test'
import { env } from './env'

export async function requireServices() {
  await Promise.all([requireWeb(), requireBackend(), requireIm()])
}

export async function requireBackend() {
  const api = await request.newContext({ baseURL: env.apiUrl })
  const response = await api.get('/api/games/nearby').catch(error => error)
  await api.dispose()
  expect(response.ok?.(), `后端未连接：${env.apiUrl}`).toBeTruthy()
}

export async function requireIm() {
  const im = await request.newContext({ baseURL: env.imHttpUrl })
  const response = await im.get('/health').catch(error => error)
  await im.dispose()
  expect(response.ok?.(), `IM 未连接：${env.imHttpUrl}`).toBeTruthy()
}

export async function requireWeb() {
  const web = await request.newContext({ baseURL: env.webUrl })
  const response = await web.get('/').catch(error => error)
  await web.dispose()
  expect(response.ok?.(), `H5 未连接：${env.webUrl}`).toBeTruthy()
}

export async function requireAllServicesVerbose() {
  const api = await request.newContext({ baseURL: env.apiUrl })
  const im = await request.newContext({ baseURL: env.imHttpUrl })
  const web = await request.newContext({ baseURL: env.webUrl })

  const errors: string[] = []
  await web.get('/').catch(error => errors.push(`H5 未连接：${env.webUrl} (${error.message})`))
  await api.get('/api/games/nearby').catch(error => errors.push(`后端未连接：${env.apiUrl} (${error.message})`))
  await im.get('/health').catch(error => errors.push(`IM 未连接：${env.imHttpUrl} (${error.message})`))

  await api.dispose()
  await im.dispose()
  await web.dispose()

  expect(errors, errors.join('\n')).toEqual([])
}
