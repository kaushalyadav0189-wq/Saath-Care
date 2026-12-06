import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_CITIES = new Set(['Bengaluru', 'Delhi NCR', 'Hyderabad', 'Pune']);
const ALLOWED_SUPPORT_CATEGORIES = new Set([
  'Care Plan & Pricing',
  'Visit Report Inquiry',
  'Emergency Coordination',
  'Account & Authentication',
  'Hospital or Doctor Partnership',
]);

// Sliding-window rate limiter per IP for sensitive API endpoints
const rateBucket = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() || req.ip || 'unknown';
  const now = Date.now();
  const timestamps = (rateBucket.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too many requests. Please wait a minute before submitting again.',
    });
    return;
  }

  timestamps.push(now);
  rateBucket.set(ip, timestamps);
  next();
}

function isNonEmptyString(val: unknown, min: number, max: number): val is string {
  return typeof val === 'string' && val.trim().length >= min && val.trim().length <= max;
}

function isValidEmail(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length >= 5 && trimmed.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'SaathCare' });
  });

  // Server-validated guest consultation booking endpoint
  app.post('/api/consultations', rateLimiter, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const { nriName, email, nriCountry, parentCity, preferredSlot, notes } = body;

    if (!isNonEmptyString(nriName, 2, 100)) {
      res.status(400).json({ error: 'Please provide your full name (2–100 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!isNonEmptyString(nriCountry, 2, 60)) {
      res.status(400).json({ error: 'Please specify your current country of residence.' });
      return;
    }
    if (typeof parentCity !== 'string' || !ALLOWED_CITIES.has(parentCity)) {
      res.status(400).json({ error: 'Please select a supported Indian city (Bengaluru, Delhi NCR, Hyderabad, or Pune).' });
      return;
    }
    if (!isNonEmptyString(preferredSlot, 3, 80)) {
      res.status(400).json({ error: 'Please choose a preferred consultation time slot.' });
      return;
    }
    if (notes !== undefined && (typeof notes !== 'string' || notes.length > 500)) {
      res.status(400).json({ error: 'Notes must be 500 characters or fewer.' });
      return;
    }

    const referenceId = `SC-CON-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({
      referenceId,
      status: 'scheduled',
      message: 'Your free 20-minute care-plan consultation request has been received.',
      summary: {
        nriName: nriName.trim(),
        email: email.trim().toLowerCase(),
        nriCountry: nriCountry.trim(),
        parentCity,
        preferredSlot: preferredSlot.trim(),
      },
    });
  });

  // Server-validated Help & Support inquiry endpoint
  app.post('/api/support', rateLimiter, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const { name, email, category, message } = body;

    if (!isNonEmptyString(name, 2, 100)) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof category !== 'string' || !ALLOWED_SUPPORT_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Please select a valid support topic.' });
      return;
    }
    if (!isNonEmptyString(message, 10, 1000)) {
      res.status(400).json({ error: 'Please describe your inquiry (10–1000 characters).' });
      return;
    }

    const ticketId = `SC-SUP-${Date.now().toString(36).toUpperCase()}`;
    res.status(201).json({
      ticketId,
      message: 'Support request logged. Our Bengaluru care desk responds within 4 business hours.',
    });
  });

  // Error handler for malformed JSON bodies
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SaathCare server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start SaathCare server:', err);
  process.exit(1);
});
