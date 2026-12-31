import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / curl / mobile requests with no Origin header.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request log (compact) for development visibility.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api')) {
      console.log(
        `${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`,
      );
    }
  });
  next();
});

app.get('/', (req, res) => {
  res.json({
    name: 'TyreTrack API',
    version: '1.0.0',
    docs: '/api/health',
    endpoints: ['/api/dashboard/summary', '/api/vehicles', '/api/tyres', '/api/services', '/api/alerts'],
  });
});

app.use('/api', apiRoutes);

app.use('/api', notFound);
app.use(errorHandler);

export default app;
