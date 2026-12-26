# CINEVERSE

> **Beyond watching movies. Experience the cinema.**

Full-stack Cinema Booking & 3D Entertainment Platform built with React, Vite, Tailwind CSS, Framer Motion, Three.js / React Three Fiber / Drei, Node.js, Express, and Supabase (PostgreSQL).

## Architecture
- `client/` — React frontend (Vite, React Router, Tailwind CSS, Framer Motion, R3F + Drei)
- `server/` — Express REST API, Supabase repository models, JWT auth, atomic seat hold engine, Razorpay/Demo payment verification, seed data
- `supabase/schema.sql` — PostgreSQL schema and row-locking RPC functions (`cineverse_hold_seats_atomic`, `cineverse_confirm_seats_atomic`)

## Setup
1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) once in the Supabase Dashboard -> SQL Editor.
2. Copy `.env.example` to `.env` in `server/` and `client/` (set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; local dev also supports automatic `server/data/local-store.json` fallback when `SUPABASE_URL` is unset).
3. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
4. Run development servers:
   ```bash
   # Terminal 1 (Backend)
   cd server && npm run dev

   # Terminal 2 (Frontend)
   cd client && npm run dev
   ```
