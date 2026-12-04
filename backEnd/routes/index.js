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

const allowedOrigins = (
  process.env.CLIENT_ORIGIN ||
  'https://hiresync-seven.vercel.app,https://hiresync-git-main-festify3.vercel.app,http://localhost:3000,http://127.0.0.1:3000'
)
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const cleanedOrigin = normalizeOrigin(origin);
    if (allowedOrigins.includes(cleanedOrigin)) return callback(null, true);
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanedOrigin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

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