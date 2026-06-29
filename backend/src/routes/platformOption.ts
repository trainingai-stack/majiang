import { Router, Response } from 'express'
import { listEnabledPlatformOptions } from '../services/platformOptions'

const router = Router()

router.get('/', async (_req, res: Response) => {
  try {
    const options = await listEnabledPlatformOptions()
    return res.json({ options })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: '获取平台配置失败' })
  }
})

export default router
