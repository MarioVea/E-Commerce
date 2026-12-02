import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env, isSupabaseConfigured } from './config/env'
import { optionalAuth, requireAuth } from './middleware/auth'
import { requireRole } from './middleware/requireRole'
import { errorHandler, notFound } from './middleware/errorHandler'
import { adminPublicRouter, adminRouter } from './routes/admin'
import { accountRouter } from './routes/account'
import { authRouter } from './routes/auth'
import { brandsRouter } from './routes/brands'
import { categoriesRouter } from './routes/categories'
import { couponsRouter } from './routes/coupons'
import { ordersRouter } from './routes/orders'
import { paymentsRouter } from './routes/payments'
import { productsRouter } from './routes/products'
import { shippingRouter } from './routes/shipping'
import { supportRouter } from './routes/support'

const app = express()

app.use(helmet())
app.use(cors({ origin: env.corsOrigin, credentials: true }))
app.use(express.json())
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'))

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  })
})

app.use('/auth', authRouter)
app.use('/products', productsRouter)
app.use('/categories', categoriesRouter)
app.use('/brands', brandsRouter)
app.use('/coupons', couponsRouter)
app.use('/shipping-methods', shippingRouter)
app.use('/payment-methods', paymentsRouter)
app.use('/support', optionalAuth, supportRouter)
app.use('/account', requireAuth, accountRouter)
app.use('/orders', requireAuth, ordersRouter)
app.use('/admin', adminPublicRouter)
app.use('/admin', requireAuth, requireRole('admin'), adminRouter)

app.use(notFound)
app.use(errorHandler)

app.listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}`)
})
