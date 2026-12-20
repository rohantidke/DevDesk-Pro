import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { validateEnv } from './config/env.js';

const PORT = Number(process.env.PORT) || 5000;

let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`${signal} received. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }

    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('MongoDB connection closed.');
    }

    clearTimeout(forceExitTimer);
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExitTimer);
    console.error(`Error during shutdown: ${error.message}`);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    validateEnv();
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(`DevDesk Pro API running on port ${PORT}`);
    });

    server.on('error', async (error) => {
      console.error(`Server failed to start: ${error.message}`);

      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close().catch(() => {});
      }

      process.exit(1);
    });

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('unhandledRejection', (reason) => {
      console.error('Unhandled promise rejection:', reason instanceof Error ? reason.message : reason);
    });
  } catch (error) {
    console.error(`Startup failed: ${error.message}`);
    process.exit(1);
  }
};

startServer();
