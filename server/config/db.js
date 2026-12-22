import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let memoryServer = null;
let dbMode = 'external';

export function getDbMode() {
  return dbMode;
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cineverse';
  const allowFallback = process.env.USE_MEMORY_DB_FALLBACK !== 'false';

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500,
    });
    dbMode = 'mongodb';
    console.log(`[DB] Connected to MongoDB at ${uri}`);
    return mongoose.connection;
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }

    console.warn(`[DB] Primary MongoDB unavailable (${err.message}). Starting persistent local MongoDB fallback...`);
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
