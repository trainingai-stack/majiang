export const env = {
  webUrl: process.env.E2E_WEB_URL || 'http://localhost:10086',
  apiUrl: process.env.E2E_API_URL || 'http://localhost:3001',
  imHttpUrl: process.env.E2E_IM_HTTP_URL || 'http://localhost:3002',
  imWsUrl: process.env.E2E_IM_WS_URL || 'ws://localhost:3002',
  imKey: process.env.E2E_IM_KEY || 'majiang-local-im-key',
  userAPhone: process.env.E2E_USER_A_PHONE || '13800138001',
  userBPhone: process.env.E2E_USER_B_PHONE || '13800138002',
  userCPhone: process.env.E2E_USER_C_PHONE || '13800138003',
  password: process.env.E2E_PASSWORD || '123456',
}

export function uniqueName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`
}
