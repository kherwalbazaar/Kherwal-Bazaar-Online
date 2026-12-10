import {
  getCouponAutomatedStatus,
  type CouponConfig,
} from "@/lib/pricing"
import type { CouponRedemption } from "@/lib/coupons"

const DEFAULT_SUPABASE_URL = "https://fwzdgblpujqddqdlhpdr.supabase.co"
const DEFAULT_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ3emRnYmxwdWpxZGRxZGxocGRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0NzQwODEsImV4cCI6MjExMjA1MDA4MX0.dRcRSBCyp7MmV7qxBa3ruCo2w8aPtPbOU_smbmyZtGo"

function getSupabaseRestConfig(): { url: string; key: string } {
  const envUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim()
  const envKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim()

  return {
    url: (envUrl || DEFAULT_SUPABASE_URL).replace(/\/+$/, ""),
    key: envKey || DEFAULT_SUPABASE_ANON_KEY,
  }
}

export function normalizeCouponPhone10(raw?: string | null): string {
  const digits = String(raw || "").replace(/\D/g, "")
  return digits.length >= 10 ? digits.slice(-10) : digits
}

export function mapOnlineCouponRow(row: Record<string, unknown>): CouponConfig {
  const type =
    String(row.discount_type || row.type || "").toUpperCase() === "FLAT"
      ? "FLAT"
      : "PERCENT"
  const rawMax = row.max_discount_amount ?? row.maxDiscount
  const maxDiscount =
    type === "PERCENT" && rawMax !== null && rawMax !== undefined && Number(rawMax) > 0
      ? Number(rawMax)
      : null
  const rawLimit = row.usage_limit ?? row.usageLimit
  const usageLimit =
    rawLimit !== null && rawLimit !== undefined && Number(rawLimit) >= 1
      ? Math.floor(Number(rawLimit))
      : null

  return {
    id: row.id ? String(row.id) : undefined,
    code: String(row.code || "").trim().toUpperCase(),
    type,
    value: Math.max(0, Number(row.discount_value ?? row.value ?? 0)),
    minOrderAmount: Math.max(
      0,
      Number(row.min_order_amount ?? row.minOrderAmount ?? 0)
    ),
    maxDiscount,
    startDate:
      row.start_date != null
        ? String(row.start_date)
        : row.startDate != null
        ? String(row.startDate)
        : null,
    expiresAt:
      row.expiry_date != null
        ? String(row.expiry_date)
        : row.expiresAt != null
        ? String(row.expiresAt)
        : null,
    usageLimit,
    perCustomerLimit: Math.max(
      1,
      Math.floor(Number(row.per_customer_limit ?? row.perCustomerLimit ?? 1))
    ),
    usedCount: Math.max(0, Math.floor(Number(row.used_count ?? row.usedCount ?? 0))),
    active:
      typeof row.is_active === "boolean"
        ? row.is_active
        : row.active !== undefined
        ? Boolean(row.active)
        : true,
    description: row.description ? String(row.description) : "",
    createdAt: row.created_at ? String(row.created_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  }
}

async function callSupabaseRest<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 5000
): Promise<{ ok: boolean; status: number; data: T | null; errorText?: string }> {
  const sb = getSupabaseRestConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${sb.url}/rest/v1/${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        ...(init.headers || {}),
      },
      signal: controller.signal,
    })
    const text = await res.text()
    if (!res.ok) {
      return { ok: false, status: res.status, data: null, errorText: text }
    }
    if (!text) return { ok: true, status: res.status, data: null }
    return { ok: true, status: res.status, data: JSON.parse(text) as T }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      errorText: err instanceof Error ? err.message : "Supabase request failed",
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchOnlineCouponsFromSupabase(): Promise<{
  ok: boolean
  coupons: CouponConfig[]
}> {
  const res = await callSupabaseRest<Array<Record<string, unknown>>>(
    "online_coupons?select=*&order=created_at.desc"
  )
  if (!res.ok || !Array.isArray(res.data)) {
    return { ok: false, coupons: [] }
  }
  return {
    ok: true,
    coupons: res.data.map(mapOnlineCouponRow).filter((c) => Boolean(c.code)),
  }
}

export async function fetchCustomerCouponRedemptionsFromSupabase(identity: {
  customerKey?: string
  uid?: string
  phone?: string
  email?: string
}): Promise<{ ok: boolean; redemptions: CouponRedemption[] }> {
  const key = String(identity.customerKey || "").trim()
  const uid = String(identity.uid || "").trim()
  const phone10 = normalizeCouponPhone10(identity.phone)
  const email = String(identity.email || "").trim().toLowerCase()
  if (!key && !uid && !phone10 && !email) {
    return { ok: true, redemptions: [] }
  }

  const res = await callSupabaseRest<Array<Record<string, unknown>>>(
    "rpc/get_customer_coupon_redemptions",
    {
      method: "POST",
      body: JSON.stringify({
        p_customer_key: key,
        p_customer_uid: uid,
        p_customer_phone: phone10,
        p_customer_email: email,
      }),
    }
  )

  if (!res.ok || !Array.isArray(res.data)) {
    return { ok: false, redemptions: [] }
  }

  return {
    ok: true,
    redemptions: res.data.map((r) => ({
      couponId: r.coupon_id ? String(r.coupon_id) : undefined,
      code: String(r.coupon_code || "").trim().toUpperCase(),
      orderId: String(r.order_id || "").trim(),
      redeemedAt: String(r.redeemed_at || new Date().toISOString()),
      discountAmount:
        r.discount_amount !== undefined ? Number(r.discount_amount) : undefined,
      orderTotal:
        r.order_total !== undefined ? Number(r.order_total) : undefined,
    })),
  }
}

export async function validateCouponUsageForCustomer({
  couponCode,
  coupons,
  subtotalRupees,
  customer,
  redemptions,
}: {
  couponCode?: string | null
  coupons: CouponConfig[]
  subtotalRupees: number
  customer?: {
    customerKey?: string
    uid?: string
    phone?: string
    email?: string
  } | null
  redemptions?: CouponRedemption[]
}): Promise<{ ok: true; coupon: CouponConfig | null } | { ok: false; error: string }> {
  const code = String(couponCode || "").trim().toUpperCase()
  if (!code) return { ok: true, coupon: null }

  const matched = coupons.find((c) => c.code.toUpperCase() === code)
  if (!matched) {
    return { ok: false, error: `Coupon "${code}" is invalid or unavailable.` }
  }

  const status = getCouponAutomatedStatus(matched)
  if (status === "INACTIVE") {
    return { ok: false, error: `Coupon "${matched.code}" is currently inactive.` }
  }
  if (status === "SCHEDULED") {
    return {
      ok: false,
      error: matched.startDate
        ? `Coupon "${matched.code}" is valid starting ${matched.startDate}.`
        : `Coupon "${matched.code}" is not active yet.`,
    }
  }
  if (status === "EXPIRED") {
    return { ok: false, error: `Coupon "${matched.code}" has expired.` }
  }
  if (status === "USAGE_LIMIT_REACHED") {
    return {
      ok: false,
      error: `Coupon "${matched.code}" usage limit has been reached.`,
    }
  }

  const minOrder = Number(matched.minOrderAmount || 0)
  if (subtotalRupees < minOrder) {
    return {
      ok: false,
      error: `Minimum order ₹${minOrder} required for ${matched.code}.`,
    }
  }

  const perLimit = Math.max(1, Number(matched.perCustomerLimit || 1))
  const hasCustomerIdentity = Boolean(
    customer?.customerKey ||
      customer?.uid ||
      normalizeCouponPhone10(customer?.phone) ||
      customer?.email
  )
  if (hasCustomerIdentity && Array.isArray(redemptions)) {
    const usedByCustomer = redemptions.filter(
      (r) => r.code.toUpperCase() === matched.code.toUpperCase()
    ).length
    if (usedByCustomer >= perLimit) {
      return {
        ok: false,
        error:
          perLimit === 1
            ? `You have already redeemed coupon "${matched.code}".`
            : `You have reached the per-customer limit (${perLimit}) for "${matched.code}".`,
      }
    }
  }

  return { ok: true, coupon: matched }
}

export async function redeemCouponAtomicallyInSupabase({
  couponCode,
  orderId,
  customerKey,
  customerUid,
  customerName,
  customerPhone,
  customerEmail,
  subtotalAmount,
  discountAmount,
  orderTotal,
}: {
  couponCode: string
  orderId: string
  customerKey?: string
  customerUid?: string
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  subtotalAmount: number
  discountAmount: number
  orderTotal: number
}): Promise<{
  ok: boolean
  skippedMissingRpc?: boolean
  error?: string
  usedCount?: number
}> {
  const cleanCode = couponCode.trim().toUpperCase()
  if (!cleanCode) return { ok: true }

  const res = await callSupabaseRest<{
    ok?: boolean
    error?: string
    usedCount?: number
  }>("rpc/redeem_online_coupon_atomic", {
    method: "POST",
    body: JSON.stringify({
      p_coupon_code: cleanCode,
      p_order_id: orderId,
      p_customer_key: customerKey || "",
      p_customer_uid: customerUid || "",
      p_customer_name: customerName || "",
      p_customer_phone: normalizeCouponPhone10(customerPhone) || customerPhone || "",
      p_customer_email: (customerEmail || "").trim().toLowerCase(),
      p_subtotal_amount: Math.max(0, subtotalAmount),
      p_discount_amount: Math.max(0, discountAmount),
      p_order_total: Math.max(0, orderTotal),
    }),
  })

  if (!res.ok) {
    // Migration 20261210000002 may not be executed on Supabase yet
    if (
      res.status === 404 ||
      (res.errorText || "").includes("Could not find the function")
    ) {
      return { ok: true, skippedMissingRpc: true }
    }
    return {
      ok: false,
      error: res.errorText || "Failed to record coupon redemption.",
    }
  }

  if (res.data && res.data.ok === false) {
    return {
      ok: false,
      error: res.data.error || `Coupon "${cleanCode}" is no longer eligible.`,
    }
  }

  return {
    ok: true,
    usedCount:
      typeof res.data?.usedCount === "number" ? res.data.usedCount : undefined,
  }
}

export async function releaseCouponRedemptionInSupabase(
  orderId: string
): Promise<boolean> {
  if (!orderId.trim()) return false
  const res = await callSupabaseRest<boolean>(
    "rpc/release_online_coupon_redemption",
    {
      method: "POST",
      body: JSON.stringify({ p_order_id: orderId.trim() }),
    }
  )
  return Boolean(res.ok && res.data)
}

export async function adminUpsertOnlineCouponInSupabase(
  adminEmail: string,
  coupon: Partial<CouponConfig> & { code: string }
): Promise<{ ok: boolean; coupon?: CouponConfig; error?: string }> {
  const code = String(coupon.code || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
  if (!code) {
    return { ok: false, error: "Coupon code is required." }
  }

  const res = await callSupabaseRest<Record<string, unknown>>(
    "rpc/admin_upsert_online_coupon",
    {
      method: "POST",
      body: JSON.stringify({
        p_admin_email: adminEmail.trim().toLowerCase(),
        p_id: coupon.id || null,
        p_code: code,
        p_discount_type: coupon.type === "FLAT" ? "FLAT" : "PERCENT",
        p_discount_value: Number(coupon.value || 0),
        p_min_order_amount: Number(coupon.minOrderAmount || 0),
        p_max_discount_amount:
          coupon.type === "PERCENT" &&
          coupon.maxDiscount != null &&
          Number(coupon.maxDiscount) > 0
            ? Number(coupon.maxDiscount)
            : null,
        p_start_date: coupon.startDate ? String(coupon.startDate).trim() : null,
        p_expiry_date: coupon.expiresAt ? String(coupon.expiresAt).trim() : null,
        p_usage_limit:
          coupon.usageLimit != null && Number(coupon.usageLimit) >= 1
            ? Math.floor(Number(coupon.usageLimit))
            : null,
        p_per_customer_limit: Math.max(
          1,
          Math.floor(Number(coupon.perCustomerLimit || 1))
        ),
        p_description: coupon.description ? String(coupon.description).trim() : "",
        p_is_active: coupon.active !== undefined ? Boolean(coupon.active) : true,
      }),
    }
  )

  if (!res.ok || !res.data) {
    let message = res.errorText || "Failed to save coupon in Supabase."
    try {
      const parsed = JSON.parse(message) as { message?: string }
      if (parsed?.message) message = parsed.message
    } catch {
      /* keep raw */
    }
    return { ok: false, error: message }
  }

  return { ok: true, coupon: mapOnlineCouponRow(res.data) }
}

export async function adminToggleOnlineCouponInSupabase(
  adminEmail: string,
  idOrCode: string,
  active: boolean
): Promise<{ ok: boolean; coupon?: CouponConfig; error?: string }> {
  const res = await callSupabaseRest<Record<string, unknown>>(
    "rpc/admin_set_online_coupon_active",
    {
      method: "POST",
      body: JSON.stringify({
        p_admin_email: adminEmail.trim().toLowerCase(),
        p_id: idOrCode,
        p_is_active: active,
      }),
    }
  )

  if (!res.ok || !res.data) {
    return {
      ok: false,
      error: res.errorText || "Failed to update coupon status in Supabase.",
    }
  }
  return { ok: true, coupon: mapOnlineCouponRow(res.data) }
}

export async function adminDeleteOnlineCouponInSupabase(
  adminEmail: string,
  idOrCode: string
): Promise<{ ok: boolean; error?: string }> {
  const res = await callSupabaseRest<boolean>(
    "rpc/admin_delete_online_coupon",
    {
      method: "POST",
      body: JSON.stringify({
        p_admin_email: adminEmail.trim().toLowerCase(),
        p_id: idOrCode,
      }),
    }
  )

  if (!res.ok) {
    return {
      ok: false,
      error: res.errorText || "Failed to delete coupon in Supabase.",
    }
  }
  return { ok: true }
}
