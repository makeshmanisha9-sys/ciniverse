/*
 * CINEVERSE Supabase PostgreSQL Schema & Atomic Seat Reservation RPCs
 * Run once in Supabase Dashboard -> SQL Editor
 */

CREATE TABLE IF NOT EXISTS public.cineverse_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_movies (
  id TEXT PRIMARY KEY,
  external_id TEXT,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'now_showing',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_cinemas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Chennai',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_screens (
  id TEXT PRIMARY KEY,
  cinema_id TEXT REFERENCES public.cineverse_cinemas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_audio_profiles (
  id TEXT PRIMARY KEY,
  cinema_id TEXT REFERENCES public.cineverse_cinemas(id) ON DELETE CASCADE,
  screen_id TEXT UNIQUE REFERENCES public.cineverse_screens(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_shows (
  id TEXT PRIMARY KEY,
  movie_id TEXT REFERENCES public.cineverse_movies(id) ON DELETE CASCADE,
  cinema_id TEXT REFERENCES public.cineverse_cinemas(id) ON DELETE CASCADE,
  screen_id TEXT REFERENCES public.cineverse_screens(id) ON DELETE CASCADE,
  date TEXT,
  start_time TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_food_products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  availability BOOLEAN NOT NULL DEFAULT TRUE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_booking_sessions (
  id TEXT PRIMARY KEY,
  session_id TEXT UNIQUE NOT NULL,
  user_id TEXT,
  show_id TEXT REFERENCES public.cineverse_shows(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_bookings (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES public.cineverse_users(id) ON DELETE CASCADE,
  show_id TEXT REFERENCES public.cineverse_shows(id) ON DELETE SET NULL,
  booking_reference TEXT UNIQUE NOT NULL,
  booking_session_id TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_food_orders (
  id TEXT PRIMARY KEY,
  booking_session_id TEXT UNIQUE,
  booking_id TEXT,
  user_id TEXT,
  status TEXT NOT NULL DEFAULT 'in_session',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_coupons (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cineverse_sync_logs (
  id TEXT PRIMARY KEY,
  mode TEXT,
  status TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_cv_movies_status ON public.cineverse_movies(status);
CREATE INDEX IF NOT EXISTS idx_cv_screens_cinema ON public.cineverse_screens(cinema_id);
CREATE INDEX IF NOT EXISTS idx_cv_shows_lookup ON public.cineverse_shows(movie_id, date, cinema_id);
CREATE INDEX IF NOT EXISTS idx_cv_bookings_user ON public.cineverse_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_cv_food_category ON public.cineverse_food_products(category);

/* Atomic Seat Hold RPC (Row-Level FOR UPDATE Locking prevents double holds) */
CREATE OR REPLACE FUNCTION public.cineverse_hold_seats_atomic(
  p_show_id TEXT,
  p_seats TEXT[],
  p_session_id TEXT,
  p_user_id TEXT,
  p_expires_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.cineverse_shows%ROWTYPE;
  v_inventory JSONB;
  v_booked JSONB;
  v_unavail JSONB;
  v_held JSONB;
  v_clean_held JSONB := '[]'::jsonb;
  v_elem JSONB;
  v_seat TEXT;
  v_conflict BOOLEAN := FALSE;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_row
  FROM public.cineverse_shows
  WHERE id = p_show_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'reason', 'not_found');
  END IF;

  v_inventory := COALESCE(v_row.data->'inventory', '{}'::jsonb);
  v_booked := COALESCE(v_inventory->'bookedSeats', '[]'::jsonb);
  v_unavail := COALESCE(v_inventory->'unavailableSeats', '[]'::jsonb);
  v_held := COALESCE(v_inventory->'heldSeats', '[]'::jsonb);

  -- Filter out expired holds and any previous holds owned by this sessionId
  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_held) LOOP
    IF (v_elem->>'sessionId') <> p_session_id
       AND (v_elem->>'expiresAt')::timestamptz > v_now THEN
      v_clean_held := v_clean_held || jsonb_build_array(v_elem);
    END IF;
  END LOOP;

  -- Check requested seats against bookedSeats, unavailableSeats, and active holds by others
  FOREACH v_seat IN ARRAY p_seats LOOP
    IF v_booked ? v_seat OR v_unavail ? v_seat THEN
      v_conflict := TRUE;
      EXIT;
    END IF;
    FOR v_elem IN SELECT * FROM jsonb_array_elements(v_clean_held) LOOP
      IF (v_elem->>'seatId') = v_seat THEN
        v_conflict := TRUE;
        EXIT;
      END IF;
    END LOOP;
    IF v_conflict THEN
      EXIT;
    END IF;
  END LOOP;

  IF v_conflict THEN
    RETURN jsonb_build_object('ok', FALSE, 'reason', 'conflict');
  END IF;

  -- Append new holds
  FOREACH v_seat IN ARRAY p_seats LOOP
    v_clean_held := v_clean_held || jsonb_build_array(
      jsonb_build_object(
        'seatId', v_seat,
        'sessionId', p_session_id,
        'userId', NULLIF(p_user_id, ''),
        'expiresAt', to_char(p_expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      )
    );
  END LOOP;

  v_inventory := jsonb_set(v_inventory, '{heldSeats}', v_clean_held, TRUE);
  v_row.data := jsonb_set(v_row.data, '{inventory}', v_inventory, TRUE);
  v_row.data := jsonb_set(v_row.data, '{updatedAt}', to_jsonb(to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), TRUE);

  UPDATE public.cineverse_shows
  SET data = v_row.data,
      updated_at = v_now
  WHERE id = p_show_id;

  RETURN jsonb_build_object('ok', TRUE, 'show', v_row.data);
END;
$$;

/* Atomic Seat Booking Confirmation RPC (Row-Level FOR UPDATE Locking) */
CREATE OR REPLACE FUNCTION public.cineverse_confirm_seats_atomic(
  p_show_id TEXT,
  p_seats TEXT[],
  p_session_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.cineverse_shows%ROWTYPE;
  v_inventory JSONB;
  v_booked JSONB;
  v_held JSONB;
  v_clean_held JSONB := '[]'::jsonb;
  v_elem JSONB;
  v_seat TEXT;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_row
  FROM public.cineverse_shows
  WHERE id = p_show_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', FALSE, 'reason', 'not_found');
  END IF;

  v_inventory := COALESCE(v_row.data->'inventory', '{}'::jsonb);
  v_booked := COALESCE(v_inventory->'bookedSeats', '[]'::jsonb);
  v_held := COALESCE(v_inventory->'heldSeats', '[]'::jsonb);

  FOREACH v_seat IN ARRAY p_seats LOOP
    IF v_booked ? v_seat THEN
      RETURN jsonb_build_object('ok', FALSE, 'reason', 'conflict');
    END IF;
  END LOOP;

  FOREACH v_seat IN ARRAY p_seats LOOP
    v_booked := v_booked || to_jsonb(v_seat);
  END LOOP;

  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_held) LOOP
    IF (v_elem->>'sessionId') <> p_session_id THEN
      v_clean_held := v_clean_held || jsonb_build_array(v_elem);
    END IF;
  END LOOP;

  v_inventory := jsonb_set(v_inventory, '{bookedSeats}', v_booked, TRUE);
  v_inventory := jsonb_set(v_inventory, '{heldSeats}', v_clean_held, TRUE);
  v_row.data := jsonb_set(v_row.data, '{inventory}', v_inventory, TRUE);
  v_row.data := jsonb_set(v_row.data, '{updatedAt}', to_jsonb(to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), TRUE);

  UPDATE public.cineverse_shows
  SET data = v_row.data,
      updated_at = v_now
  WHERE id = p_show_id;

  RETURN jsonb_build_object('ok', TRUE, 'show', v_row.data);
END;
$$;

/*
 * Permissions & Row Level Security (RLS)
 * Keeps RLS enabled on all tables, revokes direct anon/authenticated table access,
 * and grants backend CRUD + RPC execute privileges to service_role.
 */
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

DO $$
DECLARE
  tbl TEXT;
  tables TEXT[] := ARRAY[
    'cineverse_users',
    'cineverse_movies',
    'cineverse_cinemas',
    'cineverse_screens',
    'cineverse_audio_profiles',
    'cineverse_shows',
    'cineverse_food_products',
    'cineverse_booking_sessions',
    'cineverse_bookings',
    'cineverse_food_orders',
    'cineverse_coupons',
    'cineverse_sync_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO service_role;', tbl);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "service_role_full_access" ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY "service_role_full_access" ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true);',
      tbl
    );
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.cineverse_hold_seats_atomic(TEXT, TEXT[], TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cineverse_hold_seats_atomic(TEXT, TEXT[], TEXT, TEXT, TIMESTAMPTZ) TO service_role;

REVOKE ALL ON FUNCTION public.cineverse_confirm_seats_atomic(TEXT, TEXT[], TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cineverse_confirm_seats_atomic(TEXT, TEXT[], TEXT) TO service_role;
