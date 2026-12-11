import {
  supabase,
  describeSupabaseError,
  getSupabaseAccessToken,
} from "@/lib/supabaseClient"
import { getFirebaseIdToken } from "@/lib/firebaseClient"
import type { SavedAddress, StructuredAddress } from "@/lib/address"
import type { PaymentAndChargeSettings } from "@/lib/pricing"
import type { AppLanguage } from "@/lib/profileTranslations"
import { normalizeGuestName } from "@/lib/constants"

export interface SupabaseCategoryRow {
  id: string
  name: string
  subtitle?: string
  color?: string
  image?: string
  updated_at?: string
}

export interface SupabaseProductRow {
  slug: string
  name: string
  price: number
  selling_price?: number | null
  category?: string | null
  image?: string
  quantity?: number | null
  updated_at?: string
}

export interface SupabaseGalleryRow {
  id: string
  url: string
  label?: string | null
  created_at?: string
}

export interface CustomerAuthSettings {
  phoneOtpEnabled: boolean
  googleSignInEnabled: boolean
  updatedAt: string
}

/**
 * Feature gate for Mobile Number / OTP login.
 * Keep false while Mobile OTP is inactive; set to true to re-enable in a future update.
 */
export const MOBILE_OTP_LOGIN_ACTIVE = false

export const DEFAULT_CUSTOMER_AUTH_SETTINGS: CustomerAuthSettings = {
  phoneOtpEnabled: true,
  googleSignInEnabled: true,
  updatedAt: "2026-01-01T00:00:00.000Z",
}

export interface SupabaseCustomerPayload {
  phone_or_key: string
  uid?: string | null
  name: string
  phone?: string
  email?: string | null
  photo_url?: string | null
  auth_provider?: string | null
  address?: string
  structured_address?: StructuredAddress | null
  saved_addresses?: SavedAddress[]
  garment_sizes?: {
    topShirt?: string
    bottomTrouser?: string
    footwear?: string
    notes?: string
  }
  refund_preference?: {
    method?: "UPI" | "BANK"
    upiId?: string
    accountHolder?: string
    accountNumber?: string
    ifsc?: string
  }
  app_language?: AppLanguage
  notification_prefs?: {
    orderUpdates?: boolean
    offersAndPromos?: boolean
  }
  wallet_balance?: number
  wallet_transactions?: Array<{
    id: string
    type: "CREDIT_REFUND" | "DEBIT_ORDER"
    amount: number
    orderId: string
    note: string
    createdAt: string
  }>
  blocked?: boolean
  blocked_at?: string | null
  khata_customer_id?: string | null
  order_count?: number
  total_spent?: number
  last_order_at?: string | null
  created_at?: string
  updated_at?: string
}

export async function fetchSupabaseCategories(): Promise<{
  data: SupabaseCategoryRow[]
  error?: string
}> {
  if (!supabase) return { data: [], error: describeSupabaseError(null) }
  const { data, error } = await supabase
    .from("online_categories")
    .select("*")
    .order("name", { ascending: true })
  if (error) return { data: [], error: describeSupabaseError(error) }
  return { data: (data || []) as SupabaseCategoryRow[] }
}

export async function upsertSupabaseCategory(
  row: SupabaseCategoryRow
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }
  const { error } = await supabase.from("online_categories").upsert(
    {
      id: row.id,
      name: row.name,
      subtitle: row.subtitle || "",
      color: row.color || "bg-indigo-500",
      image: row.image || "",
      updated_at: row.updated_at || new Date().toISOString(),
    },
    { onConflict: "id" }
  )
  if (error) return { ok: false, error: describeSupabaseError(error) }
  return { ok: true }
}

export async function deleteSupabaseCategory(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }
  const { error } = await supabase
    .from("online_categories")
    .delete()
    .eq("id", id)
  if (error) return { ok: false, error: describeSupabaseError(error) }
  return { ok: true }
}

export async function fetchSupabaseProducts(): Promise<{
  data: SupabaseProductRow[]
  error?: string
}> {
  if (!supabase) return { data: [], error: describeSupabaseError(null) }
  const { data, error } = await supabase.from("online_products").select("*")
  if (error) return { data: [], error: describeSupabaseError(error) }
  return { data: (data || []) as SupabaseProductRow[] }
}

export async function upsertSupabaseProduct(
  row: SupabaseProductRow
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }
  const { error } = await supabase.from("online_products").upsert(
    {
      slug: row.slug,
      name: row.name,
      price: row.price || 0,
      selling_price: row.selling_price ?? row.price ?? 0,
      category: row.category || null,
      image: row.image || "",
      quantity: row.quantity ?? 0,
      updated_at: row.updated_at || new Date().toISOString(),
    },
    { onConflict: "slug" }
  )
  if (error) return { ok: false, error: describeSupabaseError(error) }
  return { ok: true }
}

export async function deleteSupabaseProduct(
  slug: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }
  const { error } = await supabase
    .from("online_products")
    .delete()
    .eq("slug", slug)
  if (error) return { ok: false, error: describeSupabaseError(error) }
  return { ok: true }
}

export async function fetchSupabaseGallery(): Promise<{
  data: SupabaseGalleryRow[]
  error?: string
}> {
  if (!supabase) return { data: [], error: describeSupabaseError(null) }
  const { data, error } = await supabase
    .from("online_gallery")
    .select("*")
    .order("created_at", { ascending: false })
  if (error) return { data: [], error: describeSupabaseError(error) }
  return { data: (data || []) as SupabaseGalleryRow[] }
}

export async function upsertSupabaseGalleryImage(
  row: SupabaseGalleryRow
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }
  const { error } = await supabase.from("online_gallery").upsert(
    {
      id: row.id,
      url: row.url,
      label: row.label || null,
      created_at: row.created_at || new Date().toISOString(),
    },
    { onConflict: "url" }
  )
  if (error) return { ok: false, error: describeSupabaseError(error) }
  return { ok: true }
}

export async function deleteSupabaseGalleryImage(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }
  const { error } = await supabase.from("online_gallery").delete().eq("id", id)
  if (error) return { ok: false, error: describeSupabaseError(error) }
  return { ok: true }
}

export async function fetchSupabaseCustomers(): Promise<{
  data: SupabaseCustomerPayload[]
  error?: string
}> {
  if (!supabase) return { data: [], error: describeSupabaseError(null) }
  const { data, error } = await supabase
    .from("online_customers")
    .select("*")
    .order("updated_at", { ascending: false })
  if (error) return { data: [], error: describeSupabaseError(error) }
  return { data: (data || []) as SupabaseCustomerPayload[] }
}

export async function fetchSupabaseCustomerByIdentity(identity: {
  uid?: string
  email?: string
  phone?: string
}): Promise<SupabaseCustomerPayload | null> {
  if (!supabase) return null
  const cleanPhone = String(identity.phone || "").replace(/\D/g, "").slice(-10)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()

  try {
    if (cleanUid) {
      const { data } = await supabase
        .from("online_customers")
        .select("*")
        .eq("uid", cleanUid)
        .order("updated_at", { ascending: false })
        .limit(1)
      if (data && data[0]) {
        const row = data[0] as SupabaseCustomerPayload
        return { ...row, name: normalizeGuestName(row.name) }
      }
    }
    if (cleanPhone.length === 10) {
      const { data } = await supabase
        .from("online_customers")
        .select("*")
        .eq("phone_or_key", cleanPhone)
        .limit(1)
      if (data && data[0]) {
        const row = data[0] as SupabaseCustomerPayload
        return { ...row, name: normalizeGuestName(row.name) }
      }
    }
    if (cleanEmail) {
      const { data } = await supabase
        .from("online_customers")
        .select("*")
        .eq("email", cleanEmail)
        .order("updated_at", { ascending: false })
        .limit(1)
      if (data && data[0]) {
        const row = data[0] as SupabaseCustomerPayload
        return { ...row, name: normalizeGuestName(row.name) }
      }
    }
  } catch {
    return null
  }
  return null
}

export async function upsertSupabaseCustomer(
  payload: SupabaseCustomerPayload
): Promise<{
  ok: boolean
  fullSynced?: boolean
  error?: string
  data?: SupabaseCustomerPayload
}> {
  if (!supabase) {
    const errMsg = describeSupabaseError(null)
    console.error("[Supabase] Cannot upsert online_customers:", errMsg)
    return { ok: false, error: errMsg }
  }

  try {
    const nowIso = new Date().toISOString()
    const cleanKey = String(payload.phone_or_key || "").trim()
    const cleanName = String(payload.name || "").trim() || "Kherwal Member"
    if (!cleanKey) {
      const msg = "phone_or_key is required for online_customers upsert."
      console.error("[Supabase] Validation error:", msg, payload)
      return { ok: false, error: msg }
    }

    const coreExtended: SupabaseCustomerPayload = {
      phone_or_key: cleanKey,
      uid: payload.uid || null,
      name: cleanName,
      phone: payload.phone || "",
      email: payload.email ? payload.email.trim().toLowerCase() : null,
      photo_url: payload.photo_url || null,
      auth_provider: payload.auth_provider || null,
      address: payload.address || "",
      structured_address: payload.structured_address ?? null,
      ...(Array.isArray(payload.saved_addresses)
        ? { saved_addresses: payload.saved_addresses }
        : {}),
      garment_sizes: payload.garment_sizes ?? {},
      refund_preference: payload.refund_preference ?? {},
      app_language: payload.app_language || "en",
      notification_prefs: payload.notification_prefs ?? {
        orderUpdates: true,
        offersAndPromos: true,
      },
      updated_at: payload.updated_at || nowIso,
    }

    const extended: SupabaseCustomerPayload = {
      ...coreExtended,
      ...(payload.wallet_balance !== undefined
        ? { wallet_balance: payload.wallet_balance }
        : {}),
      ...(payload.wallet_transactions !== undefined
        ? { wallet_transactions: payload.wallet_transactions }
        : {}),
    }

    // If an existing profile row was created under an email/uid key before a phone was added,
    // migrate it in-place to the canonical phone_or_key when no row exists at cleanKey yet.
    if (payload.uid || payload.email) {
      const existingMatch = await fetchSupabaseCustomerByIdentity({
        uid: payload.uid || undefined,
        email: payload.email || undefined,
        phone: cleanKey,
      })
      if (
        existingMatch?.phone_or_key &&
        existingMatch.phone_or_key !== cleanKey
      ) {
        const { data: targetRow } = await supabase
          .from("online_customers")
          .select("phone_or_key")
          .eq("phone_or_key", cleanKey)
          .limit(1)
        if (!targetRow || targetRow.length === 0) {
          const { data: migrated, error: migrateErr } = await supabase
            .from("online_customers")
            .update(extended)
            .eq("phone_or_key", existingMatch.phone_or_key)
            .select()
            .limit(1)
          if (!migrateErr && migrated && migrated[0]) {
            return {
              ok: true,
              fullSynced: true,
              data: migrated[0] as SupabaseCustomerPayload,
            }
          }
        }
      }
    }

    const { data, error } = await supabase
      .from("online_customers")
      .upsert(extended, { onConflict: "phone_or_key" })
      .select()
      .maybeSingle()

    if (!error) {
      // Keep any duplicate rows for the same uid or email in sync so older keys never show a stale name
      const syncFields = {
        name: cleanName,
        phone: payload.phone || "",
        email: coreExtended.email,
        photo_url: coreExtended.photo_url,
        address: coreExtended.address,
        structured_address: coreExtended.structured_address,
        ...(Array.isArray(payload.saved_addresses)
          ? { saved_addresses: payload.saved_addresses }
          : {}),
        updated_at: coreExtended.updated_at,
      }
      if (payload.uid) {
        await supabase
          .from("online_customers")
          .update(syncFields)
          .eq("uid", payload.uid)
          .neq("phone_or_key", cleanKey)
      } else if (coreExtended.email) {
        await supabase
          .from("online_customers")
          .update(syncFields)
          .eq("email", coreExtended.email)
          .neq("phone_or_key", cleanKey)
      }
      return {
        ok: true,
        fullSynced: true,
        data: (data as SupabaseCustomerPayload) || extended,
      }
    }

    if (
      payload.wallet_balance !== undefined ||
      payload.wallet_transactions !== undefined
    ) {
      const coreRes = await supabase
        .from("online_customers")
        .upsert(coreExtended, { onConflict: "phone_or_key" })
        .select()
        .maybeSingle()
      if (!coreRes.error) {
        return {
          ok: true,
          fullSynced: true,
          data: (coreRes.data as SupabaseCustomerPayload) || coreExtended,
        }
      }
    }

    console.error("[Supabase] Extended upsert into online_customers failed:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      phone_or_key: cleanKey,
    })

    // Graceful fallback to base columns only if schema hasn't been migrated yet
    const baseRow = {
      phone_or_key: cleanKey,
      name: cleanName,
      phone: payload.phone || "",
      address: payload.address || "",
      updated_at: extended.updated_at,
    }

    const { data: baseData, error: baseErr } = await supabase
      .from("online_customers")
      .upsert(baseRow, { onConflict: "phone_or_key" })
      .select()
      .maybeSingle()

    if (baseErr) {
      const formatted = describeSupabaseError(baseErr)
      console.error("[Supabase] Base upsert into online_customers failed:", {
        code: baseErr.code,
        message: baseErr.message,
        details: baseErr.details,
        hint: baseErr.hint,
        phone_or_key: cleanKey,
      })
      return { ok: false, error: formatted }
    }

  return {
    ok: true,
    fullSynced: false,
    error: describeSupabaseError(error),
    data: (baseData as SupabaseCustomerPayload) || extended,
  }
  } catch (err) {
    const formatted = describeSupabaseError(err)
    console.error("[Supabase] Unexpected exception in upsertSupabaseCustomer:", err)
    return { ok: false, error: formatted }
  }
}

export async function persistCustomerProfile(input: {
  key?: string
  uid?: string
  name: string
  phone?: string
  email?: string
  photoUrl?: string
  authProvider?: "phone" | "google"
  address?: string
  structuredAddress?: StructuredAddress | null
  savedAddresses?: SavedAddress[]
  clearAddresses?: boolean
  garmentSizes?: SupabaseCustomerPayload["garment_sizes"]
  refundPreference?: SupabaseCustomerPayload["refund_preference"]
  appLanguage?: AppLanguage
  notificationPrefs?: SupabaseCustomerPayload["notification_prefs"]
}): Promise<{ ok: boolean; error?: string }> {
  const cleanName = String(input.name || "").trim() || "Kherwal Member"
  const rawPhone = String(input.phone || "").trim()
  const digits = rawPhone.replace(/\D/g, "")
  const phone10 = digits.length >= 10 ? digits.slice(-10) : digits
  const cleanEmail = input.email?.trim().toLowerCase() || undefined
  const cleanKey =
    input.key?.trim() ||
    phone10 ||
    input.uid?.trim() ||
    (cleanEmail
      ? cleanEmail.replace(/[.#$\[\]/]/g, "_").slice(0, 120)
      : "") ||
    cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_")

  const [apiRes, sbRes] = await Promise.all([
    fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: input.uid || undefined,
        name: cleanName,
        phone: phone10 || rawPhone,
        email: cleanEmail,
        photoUrl: input.photoUrl || undefined,
        authProvider: input.authProvider,
        address: input.address || "",
        structuredAddress: input.structuredAddress ?? undefined,
        savedAddresses: input.savedAddresses,
        clearAddresses: input.clearAddresses,
        garmentSizes: input.garmentSizes,
        refundPreference: input.refundPreference,
        appLanguage: input.appLanguage,
        notificationPrefs: input.notificationPrefs,
      }),
    })
      .then(async (r) => ({ ok: r.ok, json: await r.json().catch(() => null) }))
      .catch(() => ({ ok: false, json: null })),
    upsertSupabaseCustomer({
      phone_or_key: cleanKey,
      uid: input.uid || null,
      name: cleanName,
      phone: phone10 || rawPhone,
      email: cleanEmail || null,
      photo_url: input.photoUrl || null,
      auth_provider: input.authProvider || null,
      address: input.address || "",
      structured_address: input.structuredAddress ?? null,
      ...(Array.isArray(input.savedAddresses) &&
      (input.savedAddresses.length > 0 || input.clearAddresses)
        ? { saved_addresses: input.savedAddresses }
        : {}),
      garment_sizes: input.garmentSizes,
      refund_preference: input.refundPreference,
      app_language: input.appLanguage,
      notification_prefs: input.notificationPrefs,
      updated_at: new Date().toISOString(),
    }),
  ])

  const ok = Boolean(
    (sbRes.ok && sbRes.fullSynced !== false) || apiRes.json?.supabaseOk
  )
  return {
    ok,
    error: ok
      ? undefined
      : sbRes.error ||
        apiRes.json?.supabaseError ||
        "Could not save profile to Supabase.",
  }
}

export async function buildCustomerAuthHeaders(): Promise<Record<string, string> | null> {
  const [sbToken, fbToken] = await Promise.all([
    getSupabaseAccessToken(),
    getFirebaseIdToken(),
  ])
  if (!sbToken && !fbToken) return null
  return {
    "Content-Type": "application/json",
    ...(sbToken ? { Authorization: `Bearer ${sbToken}` } : {}),
    ...(fbToken ? { "x-firebase-token": fbToken } : {}),
  }
}

export async function fetchMyOrdersFromServer(): Promise<{
  ok: boolean
  orders: unknown[]
}> {
  const headers = await buildCustomerAuthHeaders()
  if (!headers) return { ok: false, orders: [] }
  try {
    const res = await fetch("/api/orders?mine=1", {
      headers,
      cache: "no-store",
    })
    if (!res.ok) return { ok: false, orders: [] }
    const json = (await res.json().catch(() => null)) as {
      orders?: unknown[]
    } | null
    return {
      ok: true,
      orders: Array.isArray(json?.orders) ? json.orders : [],
    }
  } catch {
    return { ok: false, orders: [] }
  }
}

export async function clearCustomerAddressesInDb(): Promise<{
  ok: boolean
  error?: string
}> {
  const headers = await buildCustomerAuthHeaders()
  if (!headers) {
    return {
      ok: false,
      error: "No active authenticated session found to clear addresses.",
    }
  }
  try {
    const res = await fetch("/api/customers/account", {
      method: "POST",
      headers,
      body: JSON.stringify({ action: "clear_addresses" }),
    })
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean
      error?: string
    } | null
    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        error:
          json?.error ||
          `Failed to delete saved addresses from database (HTTP ${res.status}).`,
      }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Network error while clearing saved addresses.",
    }
  }
}

export async function deleteCustomerAccountInDb(): Promise<{
  ok: boolean
  error?: string
}> {
  const headers = await buildCustomerAuthHeaders()
  if (!headers) {
    return {
      ok: false,
      error: "No active authenticated session found to delete account.",
    }
  }
  try {
    const res = await fetch("/api/customers/account", {
      method: "DELETE",
      headers,
    })
    const json = (await res.json().catch(() => null)) as {
      ok?: boolean
      error?: string
    } | null
    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        error:
          json?.error ||
          `Failed to permanently delete account from database (HTTP ${res.status}).`,
      }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Network error while deleting customer account.",
    }
  }
}

export async function fetchSupabaseSettings(
  fallback: PaymentAndChargeSettings
): Promise<PaymentAndChargeSettings> {
  if (!supabase) return fallback
  try {
    const [{ data, error }, couponsRes] = await Promise.all([
      supabase
        .from("payment_charge_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("online_coupons")
        .select("*")
        .order("created_at", { ascending: false }),
    ])

    const tableCoupons =
      !couponsRes.error && Array.isArray(couponsRes.data)
        ? couponsRes.data.map((r: Record<string, unknown>) => ({
            id: r.id ? String(r.id) : undefined,
            code: String(r.code || "").trim().toUpperCase(),
            type: (String(r.discount_type || "").toUpperCase() === "FLAT"
              ? "FLAT"
              : "PERCENT") as "PERCENT" | "FLAT",
            value: Math.max(0, Number(r.discount_value || 0)),
            minOrderAmount: Math.max(0, Number(r.min_order_amount || 0)),
            maxDiscount:
              r.max_discount_amount != null && Number(r.max_discount_amount) > 0
                ? Number(r.max_discount_amount)
                : null,
            startDate: r.start_date ? String(r.start_date) : null,
            expiresAt: r.expiry_date ? String(r.expiry_date) : null,
            usageLimit:
              r.usage_limit != null && Number(r.usage_limit) >= 1
                ? Math.floor(Number(r.usage_limit))
                : null,
            perCustomerLimit: Math.max(
              1,
              Math.floor(Number(r.per_customer_limit || 1))
            ),
            usedCount: Math.max(0, Math.floor(Number(r.used_count || 0))),
            active:
              typeof r.is_active === "boolean" ? r.is_active : true,
            description: r.description ? String(r.description) : "",
            createdAt: r.created_at ? String(r.created_at) : null,
            updatedAt: r.updated_at ? String(r.updated_at) : null,
          }))
        : null

    if (error || !data) {
      return tableCoupons ? { ...fallback, coupons: tableCoupons } : fallback
    }
    const s = data as Record<string, unknown>
    return {
      ...fallback,
      deliveryEnabled: Boolean(s.delivery_enabled),
      standardDeliveryFee: Math.round(
        Number(s.standard_delivery_fee_paise || 0) / 100
      ),
      freeDeliveryThreshold: Math.round(
        Number(s.free_delivery_threshold_paise || 0) / 100
      ),
      defaultEstimatedDelivery: String(
        s.default_estimated_delivery || fallback.defaultEstimatedDelivery
      ),
      pinCodeRules: Array.isArray(s.pin_code_rules)
        ? (s.pin_code_rules as PaymentAndChargeSettings["pinCodeRules"])
        : fallback.pinCodeRules,
      platformFeeEnabled: Boolean(s.platform_fee_enabled),
      platformFee: Math.round(Number(s.platform_fee_paise || 0) / 100),
      packagingFeeEnabled: Boolean(s.packaging_fee_enabled),
      packagingFee: Math.round(Number(s.packaging_fee_paise || 0) / 100),
      codEnabled: Boolean(s.cod_enabled),
      codAdvancePercentage: Number(s.cod_advance_percentage || 20),
      codMinOrderAmount: Math.round(Number(s.cod_min_order_paise || 0) / 100),
      codMaxOrderAmount: Math.round(Number(s.cod_max_order_paise || 0) / 100),
      allowPartialCodCollection: Boolean(s.allow_partial_cod_collection),
      prepaidEnabled: Boolean(s.prepaid_enabled),
      prepaidAdvancePercentage: Number(s.prepaid_advance_percentage || 100),
      coupons:
        tableCoupons !== null
          ? tableCoupons
          : Array.isArray(s.coupons)
          ? (s.coupons as PaymentAndChargeSettings["coupons"])
          : fallback.coupons,
      refundPolicy:
        s.refund_policy && typeof s.refund_policy === "object"
          ? {
              ...fallback.refundPolicy,
              ...(s.refund_policy as PaymentAndChargeSettings["refundPolicy"]),
            }
          : fallback.refundPolicy,
      updatedAt: String(s.updated_at || fallback.updatedAt),
    }
  } catch {
    return fallback
  }
}

export function normalizeCustomerAuthSettingsRow(
  row: Record<string, unknown> | null | undefined
): CustomerAuthSettings {
  if (!row) return DEFAULT_CUSTOMER_AUTH_SETTINGS
  return {
    phoneOtpEnabled:
      typeof row.phone_otp_enabled === "boolean"
        ? row.phone_otp_enabled
        : DEFAULT_CUSTOMER_AUTH_SETTINGS.phoneOtpEnabled,
    googleSignInEnabled:
      typeof row.google_signin_enabled === "boolean"
        ? row.google_signin_enabled
        : DEFAULT_CUSTOMER_AUTH_SETTINGS.googleSignInEnabled,
    updatedAt: row.updated_at
      ? String(row.updated_at)
      : DEFAULT_CUSTOMER_AUTH_SETTINGS.updatedAt,
  }
}

function normalizeCustomerAuthFallbackShop(shop: unknown): CustomerAuthSettings {
  if (!shop || typeof shop !== "object") return DEFAULT_CUSTOMER_AUTH_SETTINGS
  const record = shop as Record<string, unknown>
  return {
    phoneOtpEnabled:
      typeof record.phoneOtpEnabled === "boolean"
        ? record.phoneOtpEnabled
        : DEFAULT_CUSTOMER_AUTH_SETTINGS.phoneOtpEnabled,
    googleSignInEnabled:
      typeof record.googleSignInEnabled === "boolean"
        ? record.googleSignInEnabled
        : DEFAULT_CUSTOMER_AUTH_SETTINGS.googleSignInEnabled,
    updatedAt: record.updatedAt
      ? String(record.updatedAt)
      : DEFAULT_CUSTOMER_AUTH_SETTINGS.updatedAt,
  }
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const code = "code" in error ? String((error as { code?: unknown }).code || "") : ""
  const msg = "message" in error ? String((error as { message?: unknown }).message || "") : ""
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("Could not find the table") ||
    msg.toLowerCase().includes("does not exist")
  )
}

export async function fetchSupabaseCustomerAuthSettings(
  fallback: CustomerAuthSettings = DEFAULT_CUSTOMER_AUTH_SETTINGS
): Promise<CustomerAuthSettings> {
  if (!supabase) return fallback
  try {
    const { data, error } = await supabase
      .from("online_auth_settings")
      .select("id, phone_otp_enabled, google_signin_enabled, updated_at")
      .eq("id", "default")
      .maybeSingle()

    if (!error) {
      return data
        ? normalizeCustomerAuthSettingsRow(data as Record<string, unknown>)
        : fallback
    }

    if (!isMissingTableError(error)) {
      return fallback
    }

    const { data: fbData, error: fbError } = await supabase
      .from("shop_settings")
      .select("id, shop")
      .eq("id", "online_auth")
      .maybeSingle()

    if (fbError || !fbData) return fallback
    return normalizeCustomerAuthFallbackShop(fbData.shop)
  } catch {
    return fallback
  }
}

export function subscribeStorefrontRealtime(handlers: {
  onProductsChange?: () => void
  onCategoriesChange?: () => void
  onOrdersChange?: () => void
  onSettingsChange?: () => void
  onAuthSettingsChange?: (settings?: CustomerAuthSettings) => void
  onCustomersChange?: () => void
}): () => void {
  if (!supabase) return () => {}

  const channel = supabase
    .channel("kherwal-storefront-realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "online_products" },
      () => handlers.onProductsChange?.()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "online_categories" },
      () => handlers.onCategoriesChange?.()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "orders" },
      () => handlers.onOrdersChange?.()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "payment_charge_settings" },
      () => handlers.onSettingsChange?.()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "online_coupons" },
      () => handlers.onSettingsChange?.()
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "online_auth_settings",
        filter: "id=eq.default",
      },
      (payload) => {
        if (payload.eventType === "DELETE") {
          handlers.onAuthSettingsChange?.(DEFAULT_CUSTOMER_AUTH_SETTINGS)
          return
        }
        if (payload.new && typeof payload.new === "object") {
          handlers.onAuthSettingsChange?.(
            normalizeCustomerAuthSettingsRow(
              payload.new as Record<string, unknown>
            )
          )
          return
        }
        handlers.onAuthSettingsChange?.()
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "shop_settings",
        filter: "id=eq.online_auth",
      },
      (payload) => {
        if (payload.eventType === "DELETE") {
          handlers.onAuthSettingsChange?.(DEFAULT_CUSTOMER_AUTH_SETTINGS)
          return
        }
        if (payload.new && typeof payload.new === "object") {
          const row = payload.new as Record<string, unknown>
          handlers.onAuthSettingsChange?.(
            normalizeCustomerAuthFallbackShop(row.shop)
          )
          return
        }
        handlers.onAuthSettingsChange?.()
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "online_customers" },
      () => handlers.onCustomersChange?.()
    )
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}
