# CINEVERSE

> **Beyond watching movies. Experience the cinema.**

Full-stack Cinema Booking & 3D Entertainment Platform built with React, Vite, Tailwind CSS, Framer Motion, Three.js / React Three Fiber / Drei, Node.js, Express, and MongoDB / Mongoose.

## Architecture
- `client/` — React frontend (Vite, React Router, Tailwind CSS, Framer Motion, R3F + Drei)
- `server/` — Express REST API, Mongoose models, JWT auth, seat hold engine, Razorpay/Demo payment verification, seed data

## Setup
1. Copy `.env.example` to `.env` in `server/` and `client/` (defaults work out-of-the-box in demo mode with local persistent MongoDB fallback).
2. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
3. Run development servers:
   ```bash
   # Terminal 1 (Backend)
   cd server && npm run dev

   # Terminal 2 (Frontend)
   cd client && npm run dev
   ```
