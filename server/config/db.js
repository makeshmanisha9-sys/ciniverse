import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let memoryServer = null;
let dbMode = 'unconfigured';

export function getDbMode() {
  return dbMode;
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const isVercel = Boolean(process.env.VERCEL);
  const envUri = process.env.MONGODB_URI;

  // On Vercel serverless, require an explicit external MongoDB URI (e.g. MongoDB Atlas).
  // Never spawn mongodb-memory-server inside a read-only / ephemeral serverless lambda.
  if (isVercel && !envUri) {
    dbMode = 'unconfigured';
    const err = new Error(
      'MONGODB_URI is not configured in Vercel Environment Variables. Add a MongoDB Atlas URI to enable CINEVERSE persistence.'
    );
    err.statusCode = 503;
    throw err;
  }

  const uri = envUri || 'mongodb://127.0.0.1:27017/cineverse';
  const allowFallback = !isVercel && process.env.USE_MEMORY_DB_FALLBACK !== 'false';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: isVercel ? 5000 : 2500,
    });
    dbMode = 'mongodb';
    console.log(`[DB] Connected to MongoDB`);
    return mongoose.connection;
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }

    console.warn(`[DB] Primary MongoDB unavailable (${err.message}). Starting persistent local MongoDB fallback...`);
    // Prevent serverless bundlers (Vercel nft) from statically tracing local-only mongodb-memory-server
    const memoryPkg = 'mongodb-memory-server';
    const { MongoMemoryServer } = await import(/* @vite-ignore */ memoryPkg);
    const dbPath = path.resolve(__dirname, '../data/mongodb');
    fs.mkdirSync(dbPath, { recursive: true });

    try {
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'cineverse',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });
    } catch (wiredTigerErr) {
      console.warn(`[DB] Persistent wiredTiger fallback retry with ephemeral memory server: ${wiredTigerErr.message}`);
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'cineverse',
        },
      });
    }

    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    dbMode = 'local-fallback';
    console.log(`[DB] Connected to local MongoDB fallback (${memUri})`);
    return mongoose.connection;
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
}
