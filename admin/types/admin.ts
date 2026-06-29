export type AdminRole = 'SUPER_ADMIN' | 'OPS' | 'AUDITOR'

export type AdminStatus = 'ACTIVE' | 'DISABLED'

export interface AdminUser {
  id: string
  email: string
  name: string
  role: AdminRole
  status: AdminStatus
  createdAt: string
  lastLoginAt?: string
}

export interface AdminUserRecord extends AdminUser {
  passwordHash: string
  salt: string
  iterations: number
}

export interface AdminSession {
  id: string
  tokenHash: string
  adminId: string
  createdAt: string
  expiresAt: string
}

export interface AuditLog {
  id: string
  actorId: string
  actorEmail: string
  action: string
  targetType: string
  targetId?: string
  detail?: string
  createdAt: string
}

export interface OpsConfig {
  homeNoticeTitle: string
  homeNoticeBody: string
  squareScopeHint: string
  defaultRecommendMode: 'district' | 'nearby'
  supportPhone: string
  merchantApplyHint: string
  quickEntryEnabled: boolean
}

