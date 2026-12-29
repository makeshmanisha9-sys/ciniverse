import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

// Simulate Vercel serverless environment variables BEFORE importing handler
process.env.VERCEL = '1';
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SUPABASE_ANON_KEY;

const { default: handler } = await import('../../api/index.js');

async function invokeHandler(method, urlPath, { headers = {}, body = null } = {}) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}${urlPath}`, {
      method,
      headers: {
        'x-forwarded-for': '203.0.113.10',
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Leave null if non-JSON
    }
    return { status: res.status, headers: res.headers, text, json };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET /api/health returns 200 JSON cleanly under VERCEL=1 without crashing when SUPABASE_URL is missing', async () => {
  const res = await invokeHandler('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
  assert.equal(res.json.status, 'ok');
  assert.equal(res.json.runtime, 'vercel-serverless');
  assert.equal(res.json.dbProvider, 'supabase');
  assert.equal(res.json.dbConfigured, false);
  assert.equal(res.json.dbConnected, false);
  assert.equal(res.json.dbMode, 'unconfigured');
  assert.ok(res.json.dbError);
});

test('DB-dependent route /api/movies returns clean 503 JSON instead of 500 FUNCTION_INVOCATION_FAILED when SUPABASE_URL is unset', async () => {
  const res = await invokeHandler('GET', '/api/movies');
  assert.equal(res.status, 503);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
  assert.match(res.json.message, /SUPABASE_URL/i);
});

test('Unknown route under serverless handler returns clean JSON response without crashing', async () => {
  const res = await invokeHandler('GET', '/api/nonexistent-route-check');
  assert.ok(res.status === 503 || res.status === 404);
  assert.match(res.headers.get('content-type') || '', /application\/json/);
  assert.ok(res.json?.message);
});

test('trust proxy + express-rate-limit handles X-Forwarded-For cleanly without ERR_ERL exception', async () => {
  const res = await invokeHandler('GET', '/api/health', {
    headers: { 'x-forwarded-for': '198.51.100.42, 10.0.0.1' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'ok');
});

test('SUPABASE_ANON_KEY alone is never accepted for privileged backend DB queries', async () => {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon-key-only';
  try {
    const res = await invokeHandler('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.dbConfigured, false);
    assert.equal(res.json.hasSupabaseKey, false);
  } finally {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_ANON_KEY;
  }
});
