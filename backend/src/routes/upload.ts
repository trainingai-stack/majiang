import { Router, Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

const uploadDir = path.join(__dirname, '../../uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.query.type || 'general'
    const dir = path.join(uploadDir, type as string)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(-6)}${ext}`
    cb(null, uniqueName)
  }
})

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  const voiceTypes = ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/amr', 'application/octet-stream']
  const allowedTypes = req.query.type === 'voice' ? voiceTypes : imageTypes
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('不支持的文件类型'))
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

router.post('/', authMiddleware, upload.single('file'), (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传文件' })
    }
    
    const type = req.query.type || 'general'
    const fileUrl = `/uploads/${type}/${req.file.filename}`
    
    res.json({
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '上传失败' })
  }
})

router.post('/multiple', authMiddleware, upload.array('files', 9), (req: AuthRequest, res: Response) => {
  try {
    if (!req.files || !Array.isArray(req.files)) {
      return res.status(400).json({ error: '请上传文件' })
    }
    
    const type = req.query.type || 'general'
    const files = (req.files as Express.Multer.File[]).map(file => ({
      url: `/uploads/${type}/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype
    }))
    
    res.json({ files })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: '上传失败' })
  }
})

export default router
