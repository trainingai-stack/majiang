import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { AdminRole, AdminSession, AdminStatus, AdminUser, AdminUserRecord, AuditLog, OpsConfig } from '@/types/admin'
import { HttpError } from './api'

const dataDir = path.join(process.cwd(), 'data')
const usersFile = path.join(dataDir, 'admin-users.json')
const sessionsFile = path.join(dataDir, 'admin-sessions.json')
const auditFile = path.join(dataDir, 'audit-logs.json')
const opsConfigFile = path.join(dataDir, 'ops-config.json')
const sessionCookieName = 'admin_session'
const sessionTtlMs = 1000 * 60 * 60 * 12
const passwordIterations = 210000

export { sessionCookieName }

export const defaultOpsConfig: OpsConfig = {
  homeNoticeTitle: '今晚凑一桌',
  homeNoticeBody: '同区优先推荐，线下约局请确认时间和地点。',
  squareScopeHint: '广场默认按用户设置的区展示推荐，可切换附近半径。',
  defaultRecommendMode: 'district',
  supportPhone: '400-000-0000',
  merchantApplyHint: '请提交真实门店、联系人和经营资质，平台会尽快审核。',
  quickEntryEnabled: true
}

function ensureDataDir() {
  fs.mkdirSync(dataDir, { recursive: true })
}

function readJson<T>(file: string, fallback: T): T {
  ensureDataDir()
  if (!fs.existsSync(file)) return fallback
  const raw = fs.readFileSync(file, 'utf8')
  if (!raw.trim()) return fallback
  return JSON.parse(raw) as T
}

function writeJson<T>(file: string, data: T) {
  ensureDataDir()
  const temp = `${file}.tmp`
  fs.writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  fs.renameSync(temp, file)
}

function nowIso() {
  return new Date().toISOString()
}

function publicAdmin(user: AdminUserRecord): AdminUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt
  }
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex'), iterations = passwordIterations) {
  const passwordHash = crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256').toString('hex')
  return { passwordHash, salt, iterations }
}

function verifyPassword(password: string, user: AdminUserRecord) {
  const nextHash = crypto.pbkdf2Sync(password, user.salt, user.iterations, 32, 'sha256').toString('hex')
  return crypto.timingSafeEqual(Buffer.from(nextHash, 'hex'), Buffer.from(user.passwordHash, 'hex'))
}

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || 'local-admin-session-secret-change-me'
}

function tokenHash(token: string) {
  return crypto.createHmac('sha256', sessionSecret()).update(token).digest('hex')
}

export function ensureBootstrapAdmin() {
  const users = readJson<AdminUserRecord[]>(usersFile, [])
  if (users.length > 0) return users

  const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD
  const name = process.env.ADMIN_BOOTSTRAP_NAME?.trim() || '超级管理员'

  if (!email || !password) return users
  const created = createAdminUser({ email, password, name, role: 'SUPER_ADMIN' }, null)
  return [created]
}

export function listAdminUsers() {
  ensureBootstrapAdmin()
  return readJson<AdminUserRecord[]>(usersFile, []).map(publicAdmin)
}

export function createAdminUser(
  input: { email: string; password: string; name: string; role: AdminRole },
  actor: AdminUser | null
) {
  const email = input.email.trim().toLowerCase()
  if (!email.includes('@')) throw new HttpError(422, 'INVALID_EMAIL', '邮箱格式不正确')
  if (input.password.length < 10) throw new HttpError(422, 'WEAK_PASSWORD', '密码至少 10 位')
  if (!input.name.trim()) throw new HttpError(422, 'INVALID_NAME', '姓名不能为空')

  const users = readJson<AdminUserRecord[]>(usersFile, [])
  if (users.some(user => user.email === email)) {
    throw new HttpError(409, 'EMAIL_EXISTS', '管理员邮箱已存在')
  }

  const user: AdminUserRecord = {
    id: crypto.randomUUID(),
    email,
    name: input.name.trim(),
    role: input.role,
    status: 'ACTIVE',
    createdAt: nowIso(),
    ...hashPassword(input.password)
  }
  users.push(user)
  writeJson(usersFile, users)

  if (actor) {
    appendAudit(actor, 'ADMIN_CREATE', 'AdminUser', user.id, `创建管理员 ${email}`)
  }

  return user
}

export function updateAdminStatus(id: string, status: AdminStatus, actor: AdminUser) {
  const users = readJson<AdminUserRecord[]>(usersFile, [])
  const user = users.find(item => item.id === id)
  if (!user) throw new HttpError(404, 'ADMIN_NOT_FOUND', '管理员不存在')
  if (user.id === actor.id && status === 'DISABLED') {
    throw new HttpError(422, 'CANNOT_DISABLE_SELF', '不能停用当前登录账号')
  }

  user.status = status
  writeJson(usersFile, users)
  appendAudit(actor, 'ADMIN_STATUS_UPDATE', 'AdminUser', id, `状态改为 ${status}`)
  return publicAdmin(user)
}

export function authenticateAdmin(emailInput: string, password: string) {
  ensureBootstrapAdmin()
  const email = emailInput.trim().toLowerCase()
  const users = readJson<AdminUserRecord[]>(usersFile, [])
  const user = users.find(item => item.email === email)
  if (!user || user.status !== 'ACTIVE' || !verifyPassword(password, user)) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', '邮箱或密码不正确')
  }

  user.lastLoginAt = nowIso()
  writeJson(usersFile, users)
  return publicAdmin(user)
}

export function createSession(adminId: string) {
  const sessions = pruneSessions()
  const token = crypto.randomBytes(32).toString('base64url')
  const session: AdminSession = {
    id: crypto.randomUUID(),
    tokenHash: tokenHash(token),
    adminId,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + sessionTtlMs).toISOString()
  }
  sessions.push(session)
  writeJson(sessionsFile, sessions)
  return { token, session }
}

export function getAdminBySessionToken(token?: string | null) {
  if (!token) return null
  const sessions = pruneSessions()
  const session = sessions.find(item => item.tokenHash === tokenHash(token))
  if (!session) return null

  const users = readJson<AdminUserRecord[]>(usersFile, [])
  const user = users.find(item => item.id === session.adminId && item.status === 'ACTIVE')
  return user ? publicAdmin(user) : null
}

export function destroySession(token?: string | null) {
  if (!token) return
  const sessions = readJson<AdminSession[]>(sessionsFile, [])
  writeJson(sessionsFile, sessions.filter(item => item.tokenHash !== tokenHash(token)))
}

function pruneSessions() {
  const sessions = readJson<AdminSession[]>(sessionsFile, [])
  const now = Date.now()
  const active = sessions.filter(item => new Date(item.expiresAt).getTime() > now)
  if (active.length !== sessions.length) writeJson(sessionsFile, active)
  return active
}

export function appendAudit(actor: AdminUser, action: string, targetType: string, targetId?: string, detail?: string) {
  const logs = readJson<AuditLog[]>(auditFile, [])
  logs.unshift({
    id: crypto.randomUUID(),
    actorId: actor.id,
    actorEmail: actor.email,
    action,
    targetType,
    targetId,
    detail,
    createdAt: nowIso()
  })
  writeJson(auditFile, logs.slice(0, 1000))
}

export function listAuditLogs(limit = 30) {
  return readJson<AuditLog[]>(auditFile, []).slice(0, limit)
}

export function getOpsConfig() {
  return readJson<OpsConfig>(opsConfigFile, defaultOpsConfig)
}

export function saveOpsConfig(config: OpsConfig, actor: AdminUser) {
  writeJson(opsConfigFile, config)
  appendAudit(actor, 'OPS_CONFIG_UPDATE', 'OpsConfig', 'default', '更新运营配置')
  return config
}
