/*
 * CINEVERSE Supabase Permissions & Row Level Security (RLS) Migration
 * Grants schema, table, and RPC privileges to service_role while keeping
 * RLS enabled and restricting anon/authenticated from direct table access.
 * Run once in Supabase Dashboard -> SQL Editor.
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
