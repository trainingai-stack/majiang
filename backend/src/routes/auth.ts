import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import prisma from '../db'
import { authMiddleware, AuthRequest } from '../middleware/auth'
import { WechatAuthError, loginWithWechatMiniProgram } from '../services/wechatAuth'

const router = Router()

const generateCode = () => {
  return Math.random().toString().slice(-6)
}

router.post('/send-code', async (req: Request, res: Response) => {
  try {
    const { phone } = req.body
    
    if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ error: '手机号格式不正确' })
    }
    
    const code = generateCode()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000)
    
    await prisma.smsCode.create({
      data: {
        phone,
        code,
        type: 'login',
        expiresAt
      }
    })
    
    console.log(`验证码已发送到 ${phone}: ${code}`)
    
    res.json({ message: '验证码已发送', code: process.env.NODE_ENV === 'development' ? code : undefined })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '发送验证码失败' })
  }
})

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { phone, code, password } = req.body
    
    if (!phone) {
      return res.status(400).json({ error: '手机号不能为空' })
    }
    
    let user = await prisma.user.findUnique({ where: { phone } })
    
    if (code) {
      const smsCode = await prisma.smsCode.findFirst({
        where: {
          phone,
          code,
          type: 'login',
          used: false,
          expiresAt: { gt: new Date() }
        },
        orderBy: { createdAt: 'desc' }
      })
      
      if (!smsCode) {
        return res.status(400).json({ error: '验证码无效或已过期' })
      }
      
      await prisma.smsCode.update({
        where: { id: smsCode.id },
        data: { used: true }
      })
      
      if (!user) {
        user = await prisma.user.create({
          data: {
            phone,
            nickname: `麻友${phone.slice(-4)}`,
            role: 'USER'
          }
        })
      }
    } else if (password) {
      if (!user || !user.password) {
        return res.status(400).json({ error: '用户不存在或未设置密码' })
      }
      
      const isMatch = await bcrypt.compare(password, user.password)
      if (!isMatch) {
        return res.status(400).json({ error: '密码错误' })
      }
    } else {
      return res.status(400).json({ error: '请提供验证码或密码' })
    }
    
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    )
    
    res.json({
      token,
      user: {
        id: user.id,
        phone: user.phone,
        nickname: user.nickname,
        avatar: user.avatar,
        role: user.role,
        creditScore: user.creditScore,
        isVerified: user.isVerified
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '登录失败' })
  }
})

router.post('/register', 
  body('phone').isMobilePhone('zh-CN'),
  body('password').isLength({ min: 6 }),
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
      }
      
      const { phone, password, nickname, code } = req.body
      
      const smsCode = await prisma.smsCode.findFirst({
        where: {
          phone,
          code,
          type: 'login',
          used: false,
          expiresAt: { gt: new Date() }
        },
        orderBy: { createdAt: 'desc' }
      })
      
      if (!smsCode) {
        return res.status(400).json({ error: '验证码无效或已过期' })
      }
      
      const existingUser = await prisma.user.findUnique({ where: { phone } })
      if (existingUser) {
        return res.status(400).json({ error: '该手机号已注册' })
      }
      
      const hashedPassword = await bcrypt.hash(password, 10)
      
      const user = await prisma.user.create({
        data: {
          phone,
          password: hashedPassword,
          nickname: nickname || `麻友${phone.slice(-4)}`,
          role: 'USER'
        }
      })
      
      await prisma.smsCode.update({
        where: { id: smsCode.id },
        data: { used: true }
      })
      
      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET!,
        { expiresIn: '7d' }
      )
      
      res.json({
        token,
        user: {
          id: user.id,
          phone: user.phone,
          nickname: user.nickname,
          avatar: user.avatar,
          role: user.role
        }
      })
    } catch (error) {
      console.error(error)
      res.status(500).json({ error: '注册失败' })
    }
  }
)

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        merchant: true
      }
    })
    
    if (!user) {
      return res.status(404).json({ error: '用户不存在' })
    }
    
    res.json({
      id: user.id,
      phone: user.phone,
      nickname: user.nickname,
      avatar: user.avatar,
      gender: user.gender,
      age: user.age,
      region: user.region,
      bio: user.bio,
      realName: user.realName,
      isVerified: user.isVerified,
      isAvatarVerified: user.isAvatarVerified,
      role: user.role,
      creditScore: user.creditScore,
      gamePreference: user.gamePreference,
      skillLevel: user.skillLevel,
      personalityTags: user.personalityTags ? JSON.parse(user.personalityTags) : [],
      playStyleTags: parseJsonArray(user.playStyleTags),
      activeTimeTags: parseJsonArray(user.activeTimeTags),
      preferredGameTypes: parseJsonArray(user.preferredGameTypes),
      lifestyleTags: parseJsonArray(user.lifestyleTags),
      totalGames: user.totalGames,
      winCount: user.winCount,
      totalScore: user.totalScore,
      merchant: user.merchant
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '获取用户信息失败' })
  }
})

router.post('/wechat-login', async (req: Request, res: Response) => {
  try {
    const result = await loginWithWechatMiniProgram({
      code: req.body.code,
      phoneCode: req.body.phoneCode,
      encryptedData: req.body.encryptedData,
      iv: req.body.iv,
      nickname: req.body.nickname,
      avatar: req.body.avatar
    })
    res.json(result)
  } catch (error) {
    console.error(error)
    if (error instanceof WechatAuthError) {
      return res.status(error.statusCode).json({ error: error.message })
    }
    res.status(500).json({ error: '微信登录失败' })
  }
})

function parseJsonArray(value?: string | null): string[] {
  if (!value) return []

  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default router
