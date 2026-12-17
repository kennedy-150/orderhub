import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { openApiDocument } from './docs/openapi';
import { prisma } from './lib/prisma';
import { uploadDir } from './lib/storage';
import { attachUser } from './middleware/auth';
import { errorHandler, notFound } from './middleware/errorHandler';
import { requestLogger } from './middleware/security';
import {
  authRouter,
  categoryRouter,
  orderRouter,
  paymentRouter,
  productRouter,
  reportRouter,
  userRouter,
  webhookRouter,
} from './routes';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(requestLogger);

  // API docs (before helmet so Swagger UI's assets aren't blocked by the CSP).
  app.get('/docs/openapi.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, { customSiteTitle: 'OrderHub API' }));

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

  // Webhooks need the raw body for signature checks, so they come before express.json().
  app.use('/webhooks', webhookRouter);

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/uploads', express.static(uploadDir, { maxAge: '7d', fallthrough: true }));

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', db: 'up', time: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'degraded', db: 'down', time: new Date().toISOString() });
    }
  });

  app.use(attachUser);
  app.use('/auth', authRouter);
  app.use('/products', productRouter);
  app.use('/categories', categoryRouter);
  app.use('/orders', orderRouter);
  app.use('/payments', paymentRouter);
  app.use('/reports', reportRouter);
  app.use('/users', userRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
