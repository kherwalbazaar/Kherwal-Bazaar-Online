-- =============================================================================
-- Ensure public.online_customers schema columns, grants, and RLS policies
-- allow Firebase-authenticated & anonymous client/server writes (without requiring
-- Supabase auth.uid()) for SELECT, INSERT, UPDATE, and DELETE on phone_or_key.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.online_customers (
  phone_or_key TEXT PRIMARY KEY,
  uid TEXT,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  email TEXT,
  photo_url TEXT,
  auth_provider TEXT,
  address TEXT DEFAULT '',
  structured_address JSONB,
  saved_addresses JSONB NOT NULL DEFAULT '[]'::jsonb,
  garment_sizes JSONB NOT NULL DEFAULT '{}'::jsonb,
  refund_preference JSONB NOT NULL DEFAULT '{}'::jsonb,
  app_language TEXT NOT NULL DEFAULT 'en',
  notification_prefs JSONB NOT NULL DEFAULT jsonb_build_object(
    'orderUpdates', true,
    'offersAndPromos', true
  ),
  wallet_balance NUMERIC NOT NULL DEFAULT 0,
  wallet_transactions JSONB NOT NULL DEFAULT '[]'::jsonb,
  blocked BOOLEAN NOT NULL DEFAULT false,
  blocked_at TIMESTAMPTZ,
  khata_customer_id TEXT,
  order_count INTEGER NOT NULL DEFAULT 0,
  total_spent NUMERIC NOT NULL DEFAULT 0,
  last_order_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS uid TEXT;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS auth_provider TEXT;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS structured_address JSONB;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS saved_addresses JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS garment_sizes JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS refund_preference JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS app_language TEXT NOT NULL DEFAULT 'en';
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT jsonb_build_object('orderUpdates', true, 'offersAndPromos', true);
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS wallet_balance NUMERIC NOT NULL DEFAULT 0;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS wallet_transactions JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS blocked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.online_customers ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_online_customers_email ON public.online_customers (email);
CREATE INDEX IF NOT EXISTS idx_online_customers_uid ON public.online_customers (uid);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.online_customers TO anon, authenticated;

ALTER TABLE public.online_customers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access" ON public.online_customers;
DROP POLICY IF EXISTS "online_customers_select_policy" ON public.online_customers;
DROP POLICY IF EXISTS "online_customers_insert_policy" ON public.online_customers;
DROP POLICY IF EXISTS "online_customers_update_policy" ON public.online_customers;
DROP POLICY IF EXISTS "online_customers_delete_policy" ON public.online_customers;

CREATE POLICY "online_customers_select_policy"
  ON public.online_customers
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "online_customers_insert_policy"
  ON public.online_customers
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "online_customers_update_policy"
  ON public.online_customers
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "online_customers_delete_policy"
  ON public.online_customers
  FOR DELETE
  TO anon, authenticated
  USING (true);
