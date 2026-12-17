import 'dotenv/config';
import { createApp } from './app';
import { env, paymentMode, cloudinaryEnabled } from './config/env';
import { logger } from './lib/logger';
import { prisma } from './lib/prisma';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`OrderHub API listening on ${env.API_URL} (docs at ${env.API_URL}/docs)`);
  logger.info(
    `payments=${paymentMode()} uploads=${cloudinaryEnabled() ? 'cloudinary' : 'local'} email=${env.RESEND_API_KEY ? 'resend' : 'console'}`,
  );
});

async function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
