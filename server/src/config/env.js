import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'uzhavanhub-dev-fallback-secret-change-me',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  openWeatherApiKey: (process.env.OPENWEATHER_API_KEY || '').trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  dataGovApiKey: (process.env.DATA_GOV_API_KEY || '').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@uzhavanhub.in').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@Uzhavan2026',
  uploadsDir: path.resolve(__dirname, '../../uploads'),
  dataDir: path.resolve(__dirname, '../../data'),
};
