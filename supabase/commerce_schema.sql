-- =============================================================================
-- Cart Price Breakdown, Payment & Charge Settings, Partial COD Orders,
-- Payment Transactions, COD Collection & Refund Records Schema
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.payment_charge_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  delivery_enabled BOOLEAN NOT NULL DEFAULT true,
  standard_delivery_fee_paise INTEGER NOT NULL DEFAULT 4900,
  free_delivery_threshold_paise INTEGER NOT NULL DEFAULT 99900,
  default_estimated_delivery TEXT NOT NULL DEFAULT '2-4 business days',
  pin_code_rules JSONB NOT NULL DEFAULT '[]'::jsonb,

  platform_fee_enabled BOOLEAN NOT NULL DEFAULT true,
  platform_fee_paise INTEGER NOT NULL DEFAULT 500,

  packaging_fee_enabled BOOLEAN NOT NULL DEFAULT true,
  packaging_fee_paise INTEGER NOT NULL DEFAULT 1000,

  cod_enabled BOOLEAN NOT NULL DEFAULT true,
  cod_advance_percentage INTEGER NOT NULL DEFAULT 20,
  cod_min_order_paise INTEGER NOT NULL DEFAULT 0,
  cod_max_order_paise INTEGER NOT NULL DEFAULT 0,
  allow_partial_cod_collection BOOLEAN NOT NULL DEFAULT false,

  prepaid_enabled BOOLEAN NOT NULL DEFAULT true,
  prepaid_advance_percentage INTEGER NOT NULL DEFAULT 100,

  coupons JSONB NOT NULL DEFAULT '[]'::jsonb,
  refund_policy JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  order_id TEXT PRIMARY KEY,
  subtotal INTEGER NOT NULL,
  product_discount INTEGER NOT NULL DEFAULT 0,
  coupon_discount INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT,
  delivery_charge INTEGER NOT NULL DEFAULT 0,
  platform_fee INTEGER NOT NULL DEFAULT 0,
  packaging_fee INTEGER NOT NULL DEFAULT 0,
  final_total INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',

  payment_method TEXT NOT NULL, -- 'ONLINE' | 'COD'
  payment_gateway_method TEXT,
  advance_percentage INTEGER NOT NULL,
  advance_amount INTEGER NOT NULL,
  advance_payment_status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED'
  advance_transaction_id TEXT UNIQUE,
  advance_paid_at TIMESTAMPTZ,

  remaining_cod_amount INTEGER NOT NULL DEFAULT 0,
  cod_collected_amount INTEGER NOT NULL DEFAULT 0,
  cod_collection_method TEXT,
  cod_collected_at TIMESTAMPTZ,

  payment_status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING' | 'PARTIAL_PAID' | 'PAID' | 'FULLY_PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED'
  order_status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT', -- 'PENDING_PAYMENT' | 'CONFIRMED' | 'PACKED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED'

  items_snapshot JSONB NOT NULL,
  price_snapshot JSONB NOT NULL,
  address_snapshot JSONB NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(order_id) ON DELETE RESTRICT,
  transaction_type TEXT NOT NULL, -- 'PREPAID_FULL' | 'COD_ADVANCE' | 'COD_COLLECTION'
  payment_method TEXT NOT NULL,
  gateway_transaction_id TEXT UNIQUE,
  amount_paise INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL, -- 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED'
  verified_by TEXT NOT NULL, -- 'SERVER_VERIFY' | 'SIGNED_WEBHOOK' | 'ADMIN_COLLECTION'
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.refund_records (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(order_id) ON DELETE RESTRICT,
  original_transaction_id TEXT,
  refund_amount_paise INTEGER NOT NULL,
  cancellation_fee_paise INTEGER NOT NULL DEFAULT 0,
  refund_transaction_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL, -- 'PROCESSED' | 'PENDING'
  reason TEXT,
  refunded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhook_events (
  event_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (order_status, payment_status);
CREATE INDEX IF NOT EXISTS idx_tx_order_id ON public.payment_transactions (order_id);
CREATE INDEX IF NOT EXISTS idx_refund_order_id ON public.refund_records (order_id);
