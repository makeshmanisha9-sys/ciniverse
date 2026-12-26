import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';

// Ensure local persistent JSON store mode (no Vercel env, no Supabase env)
delete process.env.VERCEL;
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SUPABASE_ANON_KEY;

const { default: app } = await import('../app.js');

async function startTestServer() {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    async request(method, path, { body, token } = {}) {
      const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => null);
      return { status: res.status, json };
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('End-to-end CINEVERSE booking flow runs on Supabase-compatible repository & local-dev-store without MongoDB', async () => {
  const api = await startTestServer();
  try {
    // 1. Health check initializes seed data cleanly
    const health = await api.request('GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.status, 'ok');
    assert.equal(health.json.dbProvider, 'supabase');
    assert.equal(health.json.dbMode, 'local-dev-store');
    assert.equal(health.json.dbConnected, true);

    // 2. Register user
    const email = `e2e_${crypto.randomBytes(4).toString('hex')}@cineverse.in`;
    const reg = await api.request('POST', '/api/auth/register', {
      body: { name: 'Supabase Tester', email, password: 'Password123!' },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.json.token);
    const token = reg.json.token;

    // 3. Movies, Cinemas & Shows
    const movies = await api.request('GET', '/api/movies?limit=5');
    assert.equal(movies.status, 200);
    assert.ok(Array.isArray(movies.json.movies) && movies.json.movies.length > 0);

    const cinemas = await api.request('GET', '/api/cinemas');
    assert.equal(cinemas.status, 200);
    assert.ok(Array.isArray(cinemas.json.cinemas) && cinemas.json.cinemas.length > 0);

    const movieId = movies.json.movies[0]._id;
    const shows = await api.request('GET', `/api/shows?movieId=${movieId}`);
    assert.equal(shows.status, 200);
    assert.ok(Array.isArray(shows.json.shows) && shows.json.shows.length > 0);
    const showId = shows.json.shows[0]._id;

    // 4. Smart seat recommendations
    const recs = await api.request('GET', `/api/seats/recommendations/${showId}`);
    assert.equal(recs.status, 200);
    assert.ok(recs.json.bestView?.length > 0);
    assert.ok(recs.json.findThePerfectTwo?.topPairs?.length > 0);

    const pairSeats = recs.json.findThePerfectTwo.topPairs[0].seats;

    // 5. Hold recommended pair atomically
    const hold = await api.request('POST', '/api/seats/hold', {
      token,
      body: { showId, seats: pairSeats },
    });
    assert.ok(hold.status === 200 || hold.status === 201);
    const sessionId = hold.json.session.sessionId;
    assert.ok(sessionId);

    // Verify overlapping hold fails with 409 Conflict
    const conflictHold = await api.request('POST', '/api/seats/hold', {
      body: { showId, seats: [pairSeats[0]] },
    });
    assert.equal(conflictHold.status, 409);

    // 6. Fetch Food & attach food item to booking session
    const foodRes = await api.request('GET', '/api/food');
    assert.equal(foodRes.status, 200);
    assert.ok(foodRes.json.products?.length > 0);
    const product = foodRes.json.products[0];

    const addFood = await api.request('PUT', `/api/sessions/${sessionId}/food`, {
      token,
      body: {
        items: [{ productId: product._id, size: 'Regular', quantity: 1 }],
      },
    });
    assert.equal(addFood.status, 200);
    assert.equal(addFood.json.session.foodItems.length, 1);

    // 7. Create demo payment order & verify payment -> creates confirmed booking with populated show/movie/cinema/screen
    const order = await api.request('POST', '/api/payments/create-order', {
      token,
      body: { bookingSessionId: sessionId },
    });
    assert.equal(order.status, 200);
    assert.ok(order.json.orderId);
    assert.ok(order.json.demoToken);

    const verify = await api.request('POST', '/api/payments/verify', {
      token,
      body: {
        bookingSessionId: sessionId,
        orderId: order.json.orderId,
        paymentId: `pay_demo_${crypto.randomBytes(4).toString('hex')}`,
        demoToken: order.json.demoToken,
        mode: 'demo_test',
      },
    });
    assert.equal(verify.status, 201);
    assert.equal(verify.json.booking.bookingStatus, 'confirmed');
    assert.ok(verify.json.booking.bookingReference.startsWith('CV-'));

    // 8. My Bookings returns confirmed booking with nested populated movie & cinema
    const myBookings = await api.request('GET', '/api/bookings/my', { token });
    assert.equal(myBookings.status, 200);
    assert.equal(myBookings.json.bookings.length, 1);
    assert.equal(
      myBookings.json.bookings[0].bookingReference,
      verify.json.booking.bookingReference
    );
    assert.ok(myBookings.json.bookings[0].showId?.movieId?.title);
    assert.ok(myBookings.json.bookings[0].showId?.cinemaId?.name);
  } finally {
    await api.close();
  }
});
