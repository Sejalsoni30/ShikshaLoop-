import { createApp } from './app.js';
import env from './config/env.js';
import { getAiStatus } from './config/gemini.js';
import logger from './utils/logger.js';

async function startServer() {
  const app = createApp();
  const aiStatus = getAiStatus();

  const server = app.listen(env.PORT, () => {
    logger.info(`ShikshaLoop AI & Auth API listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
      firebaseProjectId: env.FIREBASE_PROJECT_ID,
      aiMode: aiStatus.mode
    });
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
