import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

const BUILTIN_TEMPLATES = [
  {
    id: 'builtin-familiar',
    name: '熟人局',
    templateType: 'FAMILIAR',
    quickMode: 'familiar',
    title: '熟人麻将局',
    gameType: 'SICHUAN',
    playMode: 'casual',
    maxPlayers: 4,
    duration: 3,
    deposit: null,
    fee: null,
    isPrivate: true,
    isEnabled: true,
    requireVerified: true,
    minCreditScore: 80,
    gender: null,
    skillLevel: null,
    description: '固定搭子优先，适合熟人快速开局。',
    matchDescription: '好友优先、同区、信用较好。',
    personalityTags: ['reliable', 'friendly'],
    playStyleTags: [],
    activeTimeTags: [],
    preferredGameTypes: ['SICHUAN'],
    lifestyleTags: ['nearby_only'],
    sortOrder: 10,
    isBuiltin: true,
  },
  {
    id: 'builtin-beginner',
    name: '新手局',
    templateType: 'BEGINNER',
    quickMode: 'newbie',
    title: '新手友好局',
    gameType: 'SICHUAN',
    playMode: 'casual',
    maxPlayers: 4,
    duration: 2,
    deposit: null,
    fee: null,
    isPrivate: false,
    isEnabled: true,
    requireVerified: false,
    minCreditScore: 70,
    gender: null,
    skillLevel: 'BEGINNER',
    description: '节奏轻松，适合新手练习和认识麻友。',
    matchDescription: '新手、耐心、轻松节奏。',
    personalityTags: ['patient', 'friendly'],
    playStyleTags: ['slow', 'casual'],
    activeTimeTags: [],
    preferredGameTypes: ['SICHUAN'],
    lifestyleTags: [],
    sortOrder: 20,
    isBuiltin: true,
  },
  {
    id: 'builtin-casual',
    name: '休闲局',
    templateType: 'CASUAL',
    quickMode: 'casual',
    title: '休闲娱乐局',
    gameType: 'GUOBIAO',
    playMode: 'casual',
    maxPlayers: 4,
    duration: 3,
    deposit: null,
    fee: null,
    isPrivate: false,
    isEnabled: true,
    requireVerified: false,
    minCreditScore: 70,
    gender: null,
    skillLevel: null,
    description: '娱乐为主，边玩边聊。',
    matchDescription: '友善、爱聊天、娱乐为主。',
    personalityTags: ['friendly', 'humorous'],
    playStyleTags: ['casual', 'talkative'],
    activeTimeTags: [],
    preferredGameTypes: ['GUOBIAO'],
    lifestyleTags: ['alcohol_ok'],
    sortOrder: 30,
    isBuiltin: true,
  },
  {
    id: 'builtin-competitive',
    name: '竞技局',
    templateType: 'COMPETITIVE',
    quickMode: 'competitive',
    title: '竞技麻将局',
    gameType: 'GUANGDONG',
    playMode: 'competitive',
    maxPlayers: 4,
    duration: 4,
    deposit: 20,
    fee: null,
    isPrivate: false,
    isEnabled: true,
    requireVerified: true,
    minCreditScore: 90,
    gender: null,
    skillLevel: 'EXPERT',
    description: '规则明确，适合认真打牌的玩家。',
    matchDescription: '高信用、竞技、节奏更快。',
    personalityTags: ['fair'],
    playStyleTags: ['competitive', 'fast', 'aggressive'],
    activeTimeTags: [],
    preferredGameTypes: ['GUANGDONG'],
    lifestyleTags: [],
    sortOrder: 40,
    isBuiltin: true,
  },
]

const templateValidators = [
  body('name').trim().notEmpty().withMessage('Template name is required'),
  body('gameType').trim().notEmpty().withMessage('Game type is required'),
  body('maxPlayers').optional().isInt({ min: 2, max: 4 }),
  body('duration').optional({ nullable: true }).isInt({ min: 1, max: 24 }),
  body('deposit').optional({ nullable: true }).isFloat({ min: 0 }),
  body('fee').optional({ nullable: true }).isFloat({ min: 0 }),
]

router.get('/quick', authMiddleware, async (_req: AuthRequest, res: Response) => {
  try {
    const templates = await getAdminQuickTemplates()
    res.json({ templates: templates.length ? templates : BUILTIN_TEMPLATES })
  } catch (error) {
    console.error(error)
    res.json({ templates: BUILTIN_TEMPLATES })
  }
})

router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const customTemplates = await prisma.gameTemplate.findMany({
      where: { userId: req.userId },
      orderBy: [{ sortOrder: 'asc' }, { updatedAt: 'desc' }]
    })

    res.json({
      templates: [
        ...BUILTIN_TEMPLATES,
        ...customTemplates.map(template => ({
          ...template,
          isBuiltin: false,
        }))
      ]
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to get game templates' })
  }
})

router.post('/', authMiddleware, templateValidators, async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const template = await prisma.gameTemplate.create({
      data: normalizeTemplateData(req.userId!, req.body)
    })

    res.status(201).json({
      ...template,
      isBuiltin: false,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to create game template' })
  }
})

router.put('/:id', authMiddleware, templateValidators, async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const existing = await prisma.gameTemplate.findFirst({
      where: { id: req.params.id, userId: req.userId }
    })

    if (!existing) {
      return res.status(404).json({ error: 'Game template not found' })
    }

    const template = await prisma.gameTemplate.update({
      where: { id: req.params.id },
      data: normalizeTemplateData(req.userId!, req.body)
    })

    res.json({
      ...template,
      isBuiltin: false,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to update game template' })
  }
})

router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const existing = await prisma.gameTemplate.findFirst({
      where: { id: req.params.id, userId: req.userId }
    })

    if (!existing) {
      return res.status(404).json({ error: 'Game template not found' })
    }

    await prisma.gameTemplate.delete({
      where: { id: req.params.id }
    })

    res.json({ message: 'Game template deleted' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to delete game template' })
  }
})

async function getAdminQuickTemplates() {
  try {
    const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(`
      select
        gt.id, gt.name, gt.templateType, gt.quickMode, gt.title, gt.gameType, gt.playMode,
        gt.maxPlayers, gt.duration, gt.deposit, gt.fee, gt.isPrivate, gt.isEnabled,
        gt.requireVerified, gt.minCreditScore, gt.gender, gt.skillLevel, gt.description,
        gt.matchDescription, gt.personalityTags, gt.playStyleTags, gt.activeTimeTags,
        gt.preferredGameTypes, gt.lifestyleTags, gt.sortOrder, gt.updatedAt
      from "GameTemplate" gt
      inner join "User" u on u.id = gt.userId
      where u.phone = ? and coalesce(gt.isEnabled, 1) = 1
      order by gt.sortOrder asc, gt.updatedAt desc
    `, '__quick_template_owner__')

    return rows.map(row => ({
      id: String(row.id),
      name: String(row.name || ''),
      templateType: String(row.templateType || 'CUSTOM'),
      quickMode: String(row.quickMode || row.templateType || 'custom').toLowerCase(),
      title: row.title ? String(row.title) : null,
      gameType: String(row.gameType || 'SICHUAN'),
      playMode: row.playMode ? String(row.playMode) : null,
      maxPlayers: Number(row.maxPlayers || 4),
      duration: toOptionalNumber(row.duration),
      deposit: toOptionalNumber(row.deposit),
      fee: toOptionalNumber(row.fee),
      isPrivate: Boolean(row.isPrivate),
      isEnabled: row.isEnabled === undefined ? true : Boolean(row.isEnabled),
      requireVerified: Boolean(row.requireVerified),
      minCreditScore: toOptionalNumber(row.minCreditScore),
      gender: row.gender ? String(row.gender) : null,
      skillLevel: row.skillLevel ? String(row.skillLevel) : null,
      description: row.description ? String(row.description) : null,
      matchDescription: row.matchDescription ? String(row.matchDescription) : null,
      personalityTags: parseList(row.personalityTags),
      playStyleTags: parseList(row.playStyleTags),
      activeTimeTags: parseList(row.activeTimeTags),
      preferredGameTypes: parseList(row.preferredGameTypes),
      lifestyleTags: parseList(row.lifestyleTags),
      sortOrder: Number(row.sortOrder || 0),
      isBuiltin: false,
    })).filter(template => template.name && template.quickMode)
  } catch {
    return []
  }
}

function parseList(value: unknown): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value.map(item => String(item)).filter(Boolean)
  try {
    const parsed = JSON.parse(String(value))
    return Array.isArray(parsed) ? parsed.map(item => String(item)).filter(Boolean) : []
  } catch {
    return String(value).split(',').map(item => item.trim()).filter(Boolean)
  }
}

function toOptionalNumber(value: unknown) {
  if (value === undefined || value === null || value === '') return null
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : null
}

function normalizeTemplateData(userId: string, bodyData: any) {
  return {
    userId,
    name: bodyData.name,
    templateType: bodyData.templateType || 'CUSTOM',
    title: bodyData.title || null,
    gameType: bodyData.gameType,
    maxPlayers: Number(bodyData.maxPlayers || 4),
    duration: bodyData.duration === undefined || bodyData.duration === null || bodyData.duration === ''
      ? null
      : Number(bodyData.duration),
    deposit: bodyData.deposit === undefined || bodyData.deposit === null || bodyData.deposit === ''
      ? null
      : Number(bodyData.deposit),
    fee: bodyData.fee === undefined || bodyData.fee === null || bodyData.fee === ''
      ? null
      : Number(bodyData.fee),
    isPrivate: Boolean(bodyData.isPrivate),
    description: bodyData.description || null,
    sortOrder: Number(bodyData.sortOrder || 0),
  }
}

export default router
