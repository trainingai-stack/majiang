import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import authRoutes from './routes/auth'
import userRoutes from './routes/user'
import gameRoutes from './routes/game'
import merchantRoutes from './routes/merchant'
import roomRoutes from './routes/room'
import orderRoutes from './routes/order'
import paymentRoutes from './routes/payment'
import uploadRoutes from './routes/upload'
import matchingRoutes from './routes/matching'
import gameTemplateRoutes from './routes/gameTemplate'
import gameInvitationRoutes from './routes/gameInvitation'
import reportRoutes from './routes/report'
import postRoutes from './routes/post'
import friendContactRoutes from './routes/friendContact'
import clubRoutes from './routes/club'
import platformOptionRoutes from './routes/platformOption'
import { startMatchingExpiryJob } from './services/matchingRules'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001
const uploadStaticDir = path.join(__dirname, '../uploads')

app.use(cors())
app.use(express.json({
  verify: (req, _res, buf) => {
    if ((req as any).originalUrl === '/api/payments/wechat/notify') {
      ;(req as any).rawBody = Buffer.from(buf)
    }
  }
}))
app.use(express.urlencoded({ extended: true }))
app.use('/uploads', express.static(uploadStaticDir))

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/games', gameRoutes)
app.use('/api/game-templates', gameTemplateRoutes)
app.use('/api/game-invitations', gameInvitationRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/posts', postRoutes)
app.use('/api/friend-contacts', friendContactRoutes)
app.use('/api/clubs', clubRoutes)
app.use('/api/platform-options', platformOptionRoutes)
app.use('/api/merchants', merchantRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/matching', matchingRoutes)

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack)
  res.status(500).json({ error: '服务器内部错误', message: err.message })
})

app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`)
})

startMatchingExpiryJob()

export default app
