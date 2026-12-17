import crypto from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { pinoHttp } from 'pino-http';
import { env } from '../config/env';
import { AppError } from '../lib/AppError';
import { logger } from '../lib/logger';
import { ALLOWED_IMAGE_TYPES } from '../lib/storage';

/** Logs every request and gives it an id (reused from X-Request-Id when present). */
export const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers['x-request-id'];
    const id = typeof incoming === 'string' && incoming.length <= 64 ? incoming : crypto.randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
  customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
});

/** 20 requests per 15 minutes per IP on /auth/* by default. */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, please try again in a few minutes')),
});

/** In-memory upload: 2 MB, images only. */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES[file.mimetype]) cb(null, true);
    else cb(AppError.badRequest('Only JPEG, PNG, WebP or GIF images are allowed', undefined, 'UPLOAD_ERROR'));
  },
});
