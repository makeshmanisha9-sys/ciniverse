import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_STORE_PATH = path.resolve(__dirname, '../data/local-store.json');

let supabase = null;
let dbMode = 'unconfigured';
let schemaReady = false;
let localStore = null;

export function generateId() {
  return crypto.randomUUID();
}

export function getDbMode() {
  return dbMode;
}

export function isDbConnected() {
  if (dbMode === 'supabase') return Boolean(supabase && schemaReady);
  if (dbMode === 'local-dev-store') return Boolean(localStore);
  return false;
}

export function getSupabaseClient() {
  return supabase;
}

function normalizeSupabaseUrl(rawUrl) {
  if (!rawUrl) return '';
  return String(rawUrl)
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

export function getSupabaseConfigStatus() {
  const hasUrl = Boolean(normalizeSupabaseUrl(process.env.SUPABASE_URL));
  const hasKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );
  return {
    hasUrl,
    hasKey,
    configured: hasUrl && hasKey,
    vercelEnv: process.env.VERCEL_ENV || null,
  };
}

export function getSupabaseConfigError() {
  const { hasUrl, hasKey, vercelEnv } = getSupabaseConfigStatus();
  const envSuffix = vercelEnv ? ` (Vercel env: ${vercelEnv})` : '';
  if (!hasUrl && !hasKey) {
    return `Both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY) are missing in Vercel Environment Variables${envSuffix}. Add both for Production & Preview and Redeploy.`;
  }
  if (!hasUrl) {
    return `SUPABASE_URL is missing in Vercel Environment Variables${envSuffix} (key is present). Add SUPABASE_URL and Redeploy.`;
  }
  if (!hasKey) {
    return `SUPABASE_URL is configured, but SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY is missing in Vercel Environment Variables${envSuffix}. Add it and Redeploy.`;
  }
  return null;
}

export function hasSupabaseConfig() {
  return getSupabaseConfigStatus().configured;
}

export function getLocalTable(tableName) {
  if (!localStore) {
    localStore = { tables: {} };
  }
  if (!localStore.tables[tableName]) {
    localStore.tables[tableName] = [];
  }
  return localStore.tables[tableName];
}

export function persistLocalStore() {
  if (dbMode !== 'local-dev-store' || !localStore || process.env.VERCEL) return;
  try {
    fs.mkdirSync(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(localStore), 'utf8');
  } catch (err) {
    console.warn('[DB] Unable to flush local dev store:', err.message);
  }
}

export async function connectDatabase() {
  if (isDbConnected()) {
    return { mode: dbMode, supabase };
  }

  const isVercel = Boolean(process.env.VERCEL);
  const url = normalizeSupabaseUrl(process.env.SUPABASE_URL);
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (url && key) {
    const clientOptions = {
      auth: { persistSession: false, autoRefreshToken: false },
    };
    if (typeof globalThis.WebSocket === 'undefined') {
      clientOptions.realtime = {
        transport: class NoopWebSocket {},
      };
    }

    supabase = createClient(url, key, clientOptions);

    const { error } = await supabase.from('cineverse_cinemas').select('id').limit(1);
    if (error) {
      schemaReady = false;
      dbMode = 'error';
      const missingTable =
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        /Could not find the table/i.test(error.message || '');
      const permissionDenied =
        error.code === '42501' || /permission denied/i.test(error.message || '');
      const err = new Error(
        missingTable
          ? 'Supabase schema is not initialized yet. Run supabase/schema.sql in your Supabase Dashboard SQL Editor.'
          : permissionDenied
            ? `Supabase permission error (${error.message}). Run supabase/fix_permissions_and_rls.sql in your Supabase Dashboard SQL Editor to grant service_role privileges and enable RLS policies.`
            : `Supabase connection error: ${error.message}`
      );
      err.statusCode = 503;
      throw err;
    }

    schemaReady = true;
    dbMode = 'supabase';
    console.log('[DB] Connected to Supabase PostgreSQL');
    return { mode: dbMode, supabase };
  }

  if (isVercel) {
    dbMode = 'unconfigured';
    const err = new Error(
      getSupabaseConfigError() ||
        'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are not configured in Vercel Environment Variables.'
    );
    err.statusCode = 503;
    throw err;
  }

  // Local non-serverless offline dev store fallback (zero MongoDB required locally)
  if (process.env.USE_LOCAL_STORE_FALLBACK === 'false') {
    dbMode = 'unconfigured';
    const err = new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required when local fallback is disabled.');
    err.statusCode = 503;
    throw err;
  }

  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      localStore = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf8'));
    } else {
      localStore = { tables: {} };
    }
  } catch {
    localStore = { tables: {} };
  }
  dbMode = 'local-dev-store';
  console.log('[DB] SUPABASE_URL not set; using local JSON dev store fallback (server/data/local-store.json)');
  return { mode: dbMode, supabase: null };
}

export async function disconnectDatabase() {
  supabase = null;
  schemaReady = false;
  dbMode = 'unconfigured';
}
