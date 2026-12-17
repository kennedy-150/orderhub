import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./test/globalSetup.ts'],
    setupFiles: ['./test/setupEnv.ts'],
    // One database shared by all files: run files one at a time.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      BCRYPT_COST: '4',
      CLIENT_URL: 'http://localhost:5173',
      API_URL: 'http://localhost:3000',
      PAYMENT_MODE: 'mock',
      PAYSTACK_SECRET_KEY: 'sk_test_webhook_signing_secret',
      UPLOAD_DIR: 'test/.uploads',
      AUTH_RATE_LIMIT_MAX: '1000',
      RESEND_API_KEY: '',
      CLOUDINARY_CLOUD_NAME: '',
    },
  },
});
