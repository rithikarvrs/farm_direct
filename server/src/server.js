import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import { env } from './config/env.js';
import { connectDatabase, getDbMode } from './config/database.js';
import { seedDatabaseIfEmpty } from './config/seed.js';
import { ensureMultiRoleUpgrades } from './config/upgradeSeed.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.js';
import cartRoutes from './routes/cart.js';
import uploadRoutes from './routes/upload.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import equipmentRoutes from './routes/equipment.js';
import gardenRoutes from './routes/gardens.js';
import seedRoutes from './routes/seeds.js';
import aiRoutes from './routes/ai.js';
import smartRoutes from './routes/smart.js';
import communityRoutes from './routes/community.js';

const app = express();

// Security headers (allow uploaded images to render cross-origin in dev)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = [
  env.clientUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(
  '/api/',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down and try again shortly.' },
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static safe uploads serving
fs.mkdirSync(env.uploadsDir, { recursive: true });
app.use('/uploads', express.static(env.uploadsDir, { maxAge: '1d' }));

// Health check truthfully reports active DB engine & integration modes
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    name: 'UzhavanHub API',
    tagline: 'One Platform. Every Farming Need.',
    database: getDbMode(),
    integrations: {
      aiDiseaseDetection: env.geminiApiKey ? 'live-gemini' : 'demo-mode',
      weather: env.openWeatherApiKey ? 'live-openweather' : 'open-meteo-with-fallback',
      marketPrices: env.dataGovApiKey ? 'live-agmarknet' : 'sample-reference',
      payments: 'demo-mode',
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/gardens', gardenRoutes);
app.use('/api/seeds', seedRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/smart', smartRoutes);
app.use('/api', communityRoutes);

// 404 handler
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use(errorHandler);

async function bootstrap() {
  await connectDatabase();
  await seedDatabaseIfEmpty();
  await ensureMultiRoleUpgrades();
  app.listen(env.port, () => {
    console.log(`\n🌾 UzhavanHub API running at http://localhost:${env.port}`);
    console.log(`   Database mode : ${getDbMode()}`);
    console.log(`   Health check  : http://localhost:${env.port}/api/health\n`);
  });
}

bootstrap().catch((err) => {
  console.error('[Fatal Bootstrap Error]', err);
  process.exit(1);
});
