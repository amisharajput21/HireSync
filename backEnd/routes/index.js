import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import connectDB from './config/db.config.js';
import { validateEnvironment } from './config/env.config.js';
import { apiLimiter, securityHeaders } from './config/security.config.js';
import { errorHandlerMiddleware } from './middlewares/error.middlewares.js';
import apiRoutes from './routes/index.js';

connectDB();
validateEnvironment();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 8080;

const normalizeOrigin = value => value.trim().replace(/\/+$/, '');

// CORS configuration for local and configured client origins
const normalizeOrigin = value => value.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');

const envOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://hiresync-seven.vercel.app',
  'https://hiresync-git-main-festify3.vercel.app',
  ...envOrigins
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const cleanedOrigin = normalizeOrigin(origin);
    if (allowedOrigins.includes(cleanedOrigin)) return callback(null, true);
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanedOrigin)) {
      return callback(null, true);
    }
    if (/^https:\/\/hiresync-.*\.vercel\.app$/.test(cleanedOrigin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true
}));

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.disable('x-powered-by');
app.use(securityHeaders);
app.use('/api', apiLimiter);
app.use(express.json({ limit: '2mb' }));

// Mount central API router
app.use('/api', apiRoutes);

// Base health check endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Resumely ATS Enterprise REST API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      analyses: '/api/analyses',
      analyze: '/api/analyze'
    }
  });
});

// 404 Fallback Router Handler
app.use('*', (req, res) => {
  res.status(404).json({ error: `API route ${req.originalUrl} not found.` });
});

// Centralized Error Handling Middleware
app.use(errorHandlerMiddleware);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Resumely server running on port ${PORT}`);
});