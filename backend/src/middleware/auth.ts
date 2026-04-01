import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import prisma from '../db'

export interface AuthRequest extends Request {
  userId?: string
  user?: any
}

export const authMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '')
    
    if (!token) {
      return res.status(401).json({ error: '未登录' })
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    })
    
    if (!user) {
      return res.status(401).json({ error: '用户不存在' })
    }
    
    req.userId = user.id
    req.user = user
    next()
  } catch (error) {
    return res.status(401).json({ error: 'token无效' })
  }
}

export const authenticate = authMiddleware
export const merchantMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: '未登录' })
    }
    
    const merchant = await prisma.merchant.findUnique({
      where: { userId: req.userId }
    })
    
    if (!merchant) {
      return res.status(403).json({ error: '不是商家' })
    }
    
    req.user.merchant = merchant
    next()
  } catch (error) {
    return res.status(500).json({ error: '服务器错误' })
  }
}

export const adminMiddleware = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: '无权限' })
    }
    next()
  } catch (error) {
    return res.status(500).json({ error: '服务器错误' })
  }
}
