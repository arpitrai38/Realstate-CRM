import 'dotenv/config'
import http from 'node:http'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { Server as SocketIOServer } from 'socket.io'
import { connectDB, getDbStatus } from './config/db.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import { UPLOADS_ROOT } from './middleware/uploadMiddleware.js'
import aiRoutes from './routes/aiRoutes.js'
import authRoutes from './routes/authRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import branchRoutes from './routes/branchRoutes.js'
import campaignRoutes from './routes/campaignRoutes.js'
import commissionRoutes from './routes/commissionRoutes.js'
import companyRoutes from './routes/companyRoutes.js'
import customerPortalRoutes from './routes/customerPortalRoutes.js'
import customerRoutes from './routes/customerRoutes.js'
import documentRoutes from './routes/documentRoutes.js'
import employeeRoutes from './routes/employeeRoutes.js'
import financeRoutes from './routes/financeRoutes.js'
import hrRoutes from './routes/hrRoutes.js'
import leadRoutes from './routes/leadRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import ownerRoutes from './routes/ownerRoutes.js'
import propertyRoutes from './routes/propertyRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import roleRoutes from './routes/roleRoutes.js'
import routingRoutes from './routes/routingRoutes.js'
import siteVisitRoutes from './routes/siteVisitRoutes.js'
import subscriptionRoutes from './routes/subscriptionRoutes.js'
import superAdminRoutes from './routes/superAdminRoutes.js'
import taskRoutes from './routes/taskRoutes.js'
import { ensureSuperAdmin } from './seed/bootstrap.js'
import { setSocketIO } from './services/notificationService.js'
import { verifyAccessToken } from './utils/tokenUtils.js'

const app = express()
app.set('trust proxy', 1)
const httpServer = http.createServer(app)
const PORT = Number(process.env.PORT) || 5000
const RAW_CLIENT_URLS = process.env.CLIENT_URL || 'http://localhost:5173'
const ALLOWED_ORIGINS = RAW_CLIENT_URLS.split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean)

function corsOriginValidator(origin, callback) {
  if (!origin) return callback(null, true)
  const normalized = origin.replace(/\/+$/, '')
  if (ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(normalized)) {
    return callback(null, true)
  }
  return callback(new Error(`Origin ${origin} not allowed by CORS`))
}

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: corsOriginValidator,
    credentials: true,
  },
})

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('Unauthorized'))
    const payload = verifyAccessToken(token)
    socket.userId = payload.sub
    return next()
  } catch {
    return next(new Error('Invalid token'))
  }
})

io.on('connection', (socket) => {
  if (socket.userId) {
    socket.join(`user:${socket.userId}`)
  }
})

setSocketIO(io)

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)
app.use(
  cors({
    origin: corsOriginValidator,
    credentials: true,
  }),
)
app.use(express.json())
app.use(cookieParser())
app.use('/uploads', express.static(UPLOADS_ROOT))

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication requests, please try again later.' },
})

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'estateflow-crm-server',
    health: '/api/health',
  })
})

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'estateflow-crm-server',
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/auth', authLimiter, authRoutes)
app.use('/api/super-admin', superAdminRoutes)
app.use('/api/roles', roleRoutes)
app.use('/api/company', companyRoutes)
app.use('/api/branches', branchRoutes)
app.use('/api/employees', employeeRoutes)
app.use('/api/hr', hrRoutes)
app.use('/api/owners', ownerRoutes)
app.use('/api/properties', propertyRoutes)
app.use('/api/leads', leadRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/routing', routingRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/site-visits', siteVisitRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/finance', financeRoutes)
app.use('/api/commissions', commissionRoutes)
app.use('/api/campaigns', campaignRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/portal', customerPortalRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/subscriptions', subscriptionRoutes)

app.use(notFound)
app.use(errorHandler)

async function startServer() {
  const dbConnected = await connectDB()
  if (dbConnected) {
    await ensureSuperAdmin()
  }

  httpServer.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

startServer()
