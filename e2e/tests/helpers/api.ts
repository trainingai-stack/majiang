import { APIRequestContext, expect, request } from '@playwright/test'
import { env } from './env'

export interface TestUser {
  id: string
  phone: string
  nickname: string
  token: string
}

export async function newApiContext(token?: string): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: env.apiUrl,
    extraHTTPHeaders: token
      ? {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      : {
          'Content-Type': 'application/json',
        },
  })
}

export async function login(phone: string, password = env.password): Promise<TestUser> {
  const api = await newApiContext()
  const response = await api.post('/api/auth/login', {
    data: { phone, password },
  })
  expect(response.ok(), await response.text()).toBeTruthy()
  const data = await response.json()
  await api.dispose()
  return {
    ...data.user,
    token: data.token,
  }
}

export async function authed(user: TestUser): Promise<APIRequestContext> {
  return newApiContext(user.token)
}

export async function expectOk(response: { ok(): boolean; text(): Promise<string> }) {
  expect(response.ok(), await response.text()).toBeTruthy()
}

export async function expectStatus(
  response: { status(): number; text(): Promise<string> },
  status: number,
) {
  expect(response.status(), await response.text()).toBe(status)
}
