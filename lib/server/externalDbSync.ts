import type {
  PaymentAndChargeSettings,
} from "@/lib/pricing"
import { normalizeGuestName } from "@/lib/constants"
import { fetchOnlineCouponsFromSupabase } from "./couponStore"
import type {
  OnlineCustomerProfileRecord,
  PaymentTransactionRecord,
  RefundRecord,
  ServerOrderRecord,
} from "./commerceStore"

const DEFAULT_RTDB_URL = "https://aia-store-40131-default-rtdb.firebaseio.com"
const DEFAULT_SUPABASE_URL = "https://fwzdgblpujqddqdlhpdr.supabase.co"
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_LsC3BfQJTZ0Ul4apZq-eQw_diJVu6Cl"

function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "").trim()
}

function getRtdbUrl(): string {
  return (
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL) || DEFAULT_RTDB_URL
  ).replace(/\/+$/, "")
}

function getSupabaseConfig(): { url: string; key: string } {
  const envUrl =
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    cleanEnv(process.env.SUPABASE_URL)
  const envKey =
    cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    cleanEnv(process.env.SUPABASE_SECRET_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

  const url = (envUrl || DEFAULT_SUPABASE_URL).replace(/\/+$/, "")
  const key = envKey || DEFAULT_SUPABASE_ANON_KEY
  if (!envUrl || !envKey) {
    console.warn(
      "[externalDbSync] Supabase env vars missing on server; using fwzdgblpujqddqdlhpdr fallback."
    )
  }
  return { url, key }
}

export function sanitizeFirebaseKey(raw: string): string {
  return String(raw || "item")
    .trim()
    .replace(/[.#$\[\]/]/g, "_")
    .slice(0, 120)
}

function newerIso(a?: string | null, b?: string | null): number {
  const ta = a ? new Date(a).getTime() : 0
  const tb = b ? new Date(b).getTime() : 0
  return (Number.isFinite(ta) ? ta : 0) - (Number.isFinite(tb) ? tb : 0)
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 3500
): Promise<{ ok: boolean; data: T | null }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    })
    if (!res.ok) return { ok: false, data: null }
    const text = await res.text()
    if (!text) return { ok: true, data: null }
    return { ok: true, data: JSON.parse(text) as T }
  } catch {
    return { ok: false, data: null }
  } finally {
    clearTimeout(timer)
  }
}

async function supabaseUpsert(
  table: string,
  onConflict: string,
  row: Record<string, unknown>
): Promise<{ ok: boolean; status?: number; errorText?: string }> {
  const sb = getSupabaseConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(
      `${sb.url}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`,
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify(row),
        signal: controller.signal,
      }
    )
    if (!res.ok) {
      const errorText = await res.text().catch(() => "")
      console.error(
        `[Supabase Server] Upsert to "${table}" failed (HTTP ${res.status}):`,
        errorText
      )
      return { ok: false, status: res.status, errorText }
    }
    return { ok: true, status: res.status }
  } catch (err) {
    console.error(`[Supabase Server] Upsert to "${table}" threw exception:`, err)
    return {
      ok: false,
      errorText: err instanceof Error ? err.message : "Network error",
    }
  } finally {
    clearTimeout(timer)
  }
}

async function supabaseSelectWithStatus<T>(
  query: string
): Promise<{ ok: boolean; data: T[] | null; error?: string }> {
  const sb = getSupabaseConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(`${sb.url}/rest/v1/${query}`, {
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
      },
      cache: "no-store",
      signal: controller.signal,
    })
    if (!res.ok) {
      const errorText = await res.text().catch(() => "")
      return {
        ok: false,
        data: null,
        error: errorText || `Supabase HTTP ${res.status}`,
      }
    }
    const text = await res.text()
    if (!text) return { ok: true, data: [] }
    const parsed = JSON.parse(text) as T[]
    return { ok: true, data: Array.isArray(parsed) ? parsed : [] }
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : "Network error",
    }
  } finally {
    clearTimeout(timer)
  }
}

async function supabaseSelect<T>(query: string): Promise<T[] | null> {
  const res = await supabaseSelectWithStatus<T>(query)
  return res.ok && Array.isArray(res.data) ? res.data : null
}

function mapSupabaseCustomerRow(
  r: Record<string, unknown>,
  fallbackKey = ""
): OnlineCustomerProfileRecord {
  const nowIso = new Date().toISOString()
  return {
    key: String(r.phone_or_key || fallbackKey || ""),
    uid: r.uid ? String(r.uid) : undefined,
    name: normalizeGuestName(String(r.name || "Kherwal Member")),
    phone: String(r.phone || ""),
    email: r.email ? String(r.email) : undefined,
    photoUrl: r.photo_url ? String(r.photo_url) : undefined,
    authProvider:
      r.auth_provider === "google" || r.auth_provider === "phone"
        ? r.auth_provider
        : undefined,
    address: String(r.address || ""),
    structuredAddress: r.structured_address
      ? (r.structured_address as OnlineCustomerProfileRecord["structuredAddress"])
      : undefined,
    savedAddresses: Array.isArray(r.saved_addresses)
      ? (r.saved_addresses as OnlineCustomerProfileRecord["savedAddresses"])
      : undefined,
    garmentSizes: r.garment_sizes
      ? (r.garment_sizes as OnlineCustomerProfileRecord["garmentSizes"])
      : undefined,
    refundPreference: r.refund_preference
      ? (r.refund_preference as OnlineCustomerProfileRecord["refundPreference"])
      : undefined,
    appLanguage:
      r.app_language === "en" ||
      r.app_language === "or" ||
      r.app_language === "sat"
        ? r.app_language
        : undefined,
    notificationPrefs: r.notification_prefs
      ? (r.notification_prefs as OnlineCustomerProfileRecord["notificationPrefs"])
      : undefined,
    walletBalance: Number(r.wallet_balance || 0),
    walletTransactions: Array.isArray(r.wallet_transactions)
      ? (r.wallet_transactions as OnlineCustomerProfileRecord["walletTransactions"])
      : [],
    blocked: Boolean(r.blocked),
    blockedAt: r.blocked_at ? String(r.blocked_at) : null,
    khataCustomerId: r.khata_customer_id ? String(r.khata_customer_id) : null,
    orderCount: Number(r.order_count || 0),
    totalSpent: Number(r.total_spent || 0),
    lastOrderAt: r.last_order_at ? String(r.last_order_at) : null,
    createdAt: r.created_at ? String(r.created_at) : nowIso,
    updatedAt: r.updated_at ? String(r.updated_at) : nowIso,
  }
}

// =============================================================================
// Customer Profiles -> Supabase online_customers only (no Firebase mirror)
// =============================================================================

export async function syncCustomerProfileToExternalDbs(
  record: OnlineCustomerProfileRecord
): Promise<{ supabaseOk: boolean; supabaseError?: string }> {
  const sbResult = await (async (): Promise<{ ok: boolean; error?: string }> => {
      try {
        const baseRow = {
          phone_or_key: record.key,
          name: record.name,
          phone: record.phone || "",
          address: record.address || "",
          updated_at: record.updatedAt,
        }
        const coreExtendedRow = {
          ...baseRow,
          uid: record.uid || null,
          email: record.email || null,
          photo_url: record.photoUrl || null,
          auth_provider: record.authProvider || null,
          structured_address: record.structuredAddress || null,
          saved_addresses: record.savedAddresses || [],
          garment_sizes: record.garmentSizes || {},
          refund_preference: record.refundPreference || {},
          app_language: record.appLanguage || "en",
          notification_prefs: record.notificationPrefs || {
            orderUpdates: true,
            offersAndPromos: true,
          },
          created_at: record.createdAt,
        }
        const extendedRow = {
          ...coreExtendedRow,
          ...(record.walletBalance !== undefined
            ? { wallet_balance: record.walletBalance }
            : {}),
          ...(record.walletTransactions !== undefined
            ? { wallet_transactions: record.walletTransactions }
            : {}),
        }
        const ext = await supabaseUpsert(
          "online_customers",
          "phone_or_key",
          extendedRow
        )
        if (ext.ok) {
          // Keep duplicate rows sharing the same uid/email updated with the latest name & contact info
          const sb = getSupabaseConfig()
          const patchBody = JSON.stringify({
            name: record.name,
            phone: record.phone || "",
            email: record.email || null,
            photo_url: record.photoUrl || null,
            address: record.address || "",
            structured_address: record.structuredAddress || null,
            saved_addresses: record.savedAddresses || [],
            updated_at: record.updatedAt,
          })
          const patchHeaders = {
            "Content-Type": "application/json",
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`,
            Prefer: "return=minimal",
          }
          if (record.uid) {
            await fetch(
              `${sb.url}/rest/v1/online_customers?uid=eq.${encodeURIComponent(record.uid)}&phone_or_key=neq.${encodeURIComponent(record.key)}`,
              { method: "PATCH", headers: patchHeaders, body: patchBody }
            ).catch(() => {})
          } else if (record.email) {
            await fetch(
              `${sb.url}/rest/v1/online_customers?email=eq.${encodeURIComponent(record.email)}&phone_or_key=neq.${encodeURIComponent(record.key)}`,
              { method: "PATCH", headers: patchHeaders, body: patchBody }
            ).catch(() => {})
          }
          return { ok: true }
        }

        // Retry with full profile & delivery address columns even if wallet columns aren't migrated yet
        if (
          record.walletBalance !== undefined ||
          record.walletTransactions !== undefined
        ) {
          const coreExt = await supabaseUpsert(
            "online_customers",
            "phone_or_key",
            coreExtendedRow
          )
          if (coreExt.ok) return { ok: true }
        }

        const fallback = await supabaseUpsert(
          "online_customers",
          "phone_or_key",
          baseRow
        )
        return {
          ok: false,
          error: fallback.errorText || ext.errorText,
        }
      } catch (err) {
        console.error("[Supabase Server] Customer sync exception:", err)
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Unknown error",
        }
      }
  })()

  return {
    supabaseOk: sbResult.ok,
    supabaseError: sbResult.error,
  }
}

export async function pullCustomerProfileFromExternalDbs(identity: {
  key?: string
  uid?: string
  email?: string
  phone?: string
}): Promise<Partial<OnlineCustomerProfileRecord> | null> {
  const cleanPhone = String(identity.phone || "").replace(/\D/g, "").slice(-10)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()
  const cleanKey = String(identity.key || "").trim()

  const queries: string[] = []
  if (cleanKey) {
    queries.push(
      `online_customers?phone_or_key=eq.${encodeURIComponent(cleanKey)}&select=*`
    )
  }
  if (cleanPhone.length === 10 && cleanPhone !== cleanKey) {
    queries.push(
      `online_customers?phone_or_key=eq.${encodeURIComponent(cleanPhone)}&select=*`
    )
  }
  if (cleanUid) {
    queries.push(
      `online_customers?uid=eq.${encodeURIComponent(cleanUid)}&select=*&order=updated_at.desc&limit=1`
    )
  }
  if (cleanEmail) {
    queries.push(
      `online_customers?email=eq.${encodeURIComponent(cleanEmail)}&select=*&order=updated_at.desc&limit=1`
    )
  }

  for (const q of queries) {
    const rows = await supabaseSelect<Record<string, unknown>>(q)
    if (rows && rows[0]) {
      return mapSupabaseCustomerRow(rows[0], cleanKey)
    }
  }

  return null
}

function mergeCustomerRecords(
  base: OnlineCustomerProfileRecord | undefined,
  incoming: OnlineCustomerProfileRecord
): OnlineCustomerProfileRecord {
  if (!base) return incoming
  const incomingIsNewer = newerIso(incoming.updatedAt, base.updatedAt) > 0
  const primary = incomingIsNewer ? incoming : base
  const secondary = incomingIsNewer ? base : incoming

  const savedAddresses =
    primary.savedAddresses && primary.savedAddresses.length > 0
      ? primary.savedAddresses
      : secondary.savedAddresses

  const txMap = new Map<string, NonNullable<OnlineCustomerProfileRecord["walletTransactions"]>[number]>()
  for (const t of secondary.walletTransactions || []) {
    if (t?.id) txMap.set(t.id, t)
  }
  for (const t of primary.walletTransactions || []) {
    if (t?.id) txMap.set(t.id, t)
  }
  const mergedTxs = Array.from(txMap.values()).sort((a, b) =>
    newerIso(b.createdAt, a.createdAt)
  )

  return {
    ...secondary,
    ...primary,
    key: primary.key || secondary.key,
    uid: primary.uid || secondary.uid,
    name:
      primary.name && primary.name !== "Guest User"
        ? primary.name
        : secondary.name || primary.name,
    phone: primary.phone || secondary.phone || "",
    email: primary.email || secondary.email,
    photoUrl: primary.photoUrl || secondary.photoUrl,
    authProvider: primary.authProvider || secondary.authProvider,
    address: primary.address || secondary.address || "",
    structuredAddress: primary.structuredAddress || secondary.structuredAddress,
    savedAddresses,
    garmentSizes:
      primary.garmentSizes && Object.values(primary.garmentSizes).some(Boolean)
        ? primary.garmentSizes
        : secondary.garmentSizes,
    refundPreference:
      primary.refundPreference &&
      (primary.refundPreference.upiId || primary.refundPreference.accountNumber)
        ? primary.refundPreference
        : secondary.refundPreference,
    appLanguage: primary.appLanguage || secondary.appLanguage,
    notificationPrefs: primary.notificationPrefs || secondary.notificationPrefs,
    walletBalance: Math.max(
      Number(primary.walletBalance || 0),
      Number(secondary.walletBalance || 0)
    ),
    walletTransactions: mergedTxs,
    blocked:
      primary.blocked !== undefined ? primary.blocked : secondary.blocked,
    blockedAt:
      primary.blockedAt !== undefined ? primary.blockedAt : secondary.blockedAt,
    orderCount: Math.max(
      Number(primary.orderCount || 0),
      Number(secondary.orderCount || 0)
    ),
    totalSpent: Math.max(
      Number(primary.totalSpent || 0),
      Number(secondary.totalSpent || 0)
    ),
    lastOrderAt: primary.lastOrderAt || secondary.lastOrderAt || null,
    createdAt:
      newerIso(base.createdAt, incoming.createdAt) <= 0
        ? base.createdAt || incoming.createdAt
        : incoming.createdAt || base.createdAt,
    updatedAt: primary.updatedAt || secondary.updatedAt,
  }
}

export async function pullCustomerProfilesFromExternalDbs(
  localCustomers: OnlineCustomerProfileRecord[]
): Promise<{
  customers: OnlineCustomerProfileRecord[]
  changed: boolean
  supabaseOk: boolean
  supabaseError?: string
}> {
  const sbRes = await supabaseSelectWithStatus<Record<string, unknown>>(
    "online_customers?select=*&order=updated_at.desc"
  )

  // Supabase online_customers is the single source of truth.
  // Never merge with or fall back to local JSON/mock customers.
  if (sbRes.ok && Array.isArray(sbRes.data)) {
    const customerMap = new Map<string, OnlineCustomerProfileRecord>()
    for (const row of sbRes.data) {
      const mapped = mapSupabaseCustomerRow(row)
      if (!mapped.key) continue
      const existing = customerMap.get(mapped.key)
      const merged = mergeCustomerRecords(existing, mapped)
      customerMap.set(mapped.key, merged)
    }

    const customers = Array.from(customerMap.values()).sort((a, b) =>
      newerIso(b.updatedAt, a.updatedAt)
    )
    const changed = JSON.stringify(customers) !== JSON.stringify(localCustomers)

    return {
      customers,
      changed,
      supabaseOk: true,
      supabaseError: sbRes.error,
    }
  }

  return {
    customers: [],
    changed: localCustomers.length > 0,
    supabaseOk: false,
    supabaseError: sbRes.error,
  }
}

export async function updateSupabaseCustomerBlocked(
  key: string,
  blocked: boolean
): Promise<{ ok: boolean; updatedCount?: number; error?: string }> {
  const sb = getSupabaseConfig()
  const nowIso = new Date().toISOString()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(
      `${sb.url}/rest/v1/online_customers?phone_or_key=eq.${encodeURIComponent(key)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`,
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          blocked,
          blocked_at: blocked ? nowIso : null,
          updated_at: nowIso,
        }),
        cache: "no-store",
        signal: controller.signal,
      }
    )
    if (!res.ok) {
      const errText = await res.text().catch(() => "")
      return { ok: false, error: errText || `HTTP ${res.status}` }
    }
    const rows = (await res.json().catch(() => [])) as unknown[]
    return { ok: Array.isArray(rows) && rows.length > 0, updatedCount: rows.length }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function deleteSupabaseCustomer(identity: {
  key: string
  phone?: string
  email?: string
  uid?: string
}): Promise<{ ok: boolean; deletedCount: number; error?: string }> {
  const sb = getSupabaseConfig()
  const cleanKey = String(identity.key || "").trim()
  const cleanPhone10 = String(identity.phone || "").replace(/\D/g, "").slice(-10)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()

  if (!cleanKey && !cleanPhone10 && !cleanEmail && !cleanUid) {
    return { ok: false, deletedCount: 0, error: "Customer key or phone is required." }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const headers = {
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      Prefer: "return=representation",
    }

    const keysToDelete = Array.from(
      new Set([cleanKey, cleanPhone10].filter(Boolean))
    )
    let deletedCount = 0

    for (const k of keysToDelete) {
      const res = await fetch(
        `${sb.url}/rest/v1/online_customers?phone_or_key=eq.${encodeURIComponent(k)}`,
        {
          method: "DELETE",
          headers,
          cache: "no-store",
          signal: controller.signal,
        }
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => "")
        return {
          ok: false,
          deletedCount,
          error: errText || `Supabase DELETE failed (HTTP ${res.status})`,
        }
      }
      const deletedRows = (await res.json().catch(() => [])) as unknown[]
      if (Array.isArray(deletedRows)) deletedCount += deletedRows.length
    }

    if (cleanPhone10) {
      const res = await fetch(
        `${sb.url}/rest/v1/online_customers?phone=eq.${encodeURIComponent(cleanPhone10)}`,
        {
          method: "DELETE",
          headers,
          cache: "no-store",
          signal: controller.signal,
        }
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => "")
        return {
          ok: false,
          deletedCount,
          error: errText || `Supabase DELETE by phone failed (HTTP ${res.status})`,
        }
      }
      const deletedRows = (await res.json().catch(() => [])) as unknown[]
      if (Array.isArray(deletedRows)) deletedCount += deletedRows.length
    }

    if (cleanUid) {
      const res = await fetch(
        `${sb.url}/rest/v1/online_customers?uid=eq.${encodeURIComponent(cleanUid)}`,
        {
          method: "DELETE",
          headers,
          cache: "no-store",
          signal: controller.signal,
        }
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => "")
        return {
          ok: false,
          deletedCount,
          error: errText || `Supabase DELETE by uid failed (HTTP ${res.status})`,
        }
      }
      const deletedRows = (await res.json().catch(() => [])) as unknown[]
      if (Array.isArray(deletedRows)) deletedCount += deletedRows.length
    }

    if (cleanEmail) {
      const res = await fetch(
        `${sb.url}/rest/v1/online_customers?email=eq.${encodeURIComponent(cleanEmail)}`,
        {
          method: "DELETE",
          headers,
          cache: "no-store",
          signal: controller.signal,
        }
      )
      if (!res.ok) {
        const errText = await res.text().catch(() => "")
        return {
          ok: false,
          deletedCount,
          error: errText || `Supabase DELETE by email failed (HTTP ${res.status})`,
        }
      }
      const deletedRows = (await res.json().catch(() => [])) as unknown[]
      if (Array.isArray(deletedRows)) deletedCount += deletedRows.length
    }

    // Confirm the record no longer exists in Supabase
    if (cleanKey) {
      const verify = await supabaseSelectWithStatus<Record<string, unknown>>(
        `online_customers?phone_or_key=eq.${encodeURIComponent(cleanKey)}&select=phone_or_key`
      )
      if (!verify.ok) {
        return {
          ok: false,
          deletedCount,
          error: verify.error || "Could not verify deletion in Supabase.",
        }
      }
      if (verify.data && verify.data.length > 0) {
        return {
          ok: false,
          deletedCount,
          error: "Deletion was blocked by Supabase RLS policy (row still exists).",
        }
      }
    }

    return { ok: true, deletedCount }
  } catch (err) {
    return {
      ok: false,
      deletedCount: 0,
      error: err instanceof Error ? err.message : "Network error",
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function clearSupabaseCustomerAddresses(identity: {
  key?: string
  phone?: string
  email?: string
  uid?: string
}): Promise<{ ok: boolean; updatedCount: number; error?: string }> {
  const sb = getSupabaseConfig()
  const cleanKey = String(identity.key || "").trim()
  const cleanPhone10 = String(identity.phone || "").replace(/\D/g, "").slice(-10)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()

  if (!cleanKey && !cleanPhone10 && !cleanEmail && !cleanUid) {
    return {
      ok: false,
      updatedCount: 0,
      error: "Authenticated customer identity is required.",
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const headers = {
      "Content-Type": "application/json",
      apikey: sb.key,
      Authorization: `Bearer ${sb.key}`,
      Prefer: "return=representation",
    }
    const patchBody = JSON.stringify({
      saved_addresses: [],
      structured_address: null,
      address: "",
      updated_at: new Date().toISOString(),
    })

    const filters: string[] = []
    if (cleanUid) {
      filters.push(`uid=eq.${encodeURIComponent(cleanUid)}`)
    }
    if (cleanEmail) {
      filters.push(`email=eq.${encodeURIComponent(cleanEmail)}`)
    }
    if (cleanPhone10.length === 10) {
      filters.push(`phone_or_key=eq.${encodeURIComponent(cleanPhone10)}`)
      filters.push(`phone=eq.${encodeURIComponent(cleanPhone10)}`)
    }
    if (cleanKey && cleanKey !== cleanPhone10) {
      filters.push(`phone_or_key=eq.${encodeURIComponent(cleanKey)}`)
    }

    let updatedCount = 0
    for (const filter of Array.from(new Set(filters))) {
      const res = await fetch(`${sb.url}/rest/v1/online_customers?${filter}`, {
        method: "PATCH",
        headers,
        body: patchBody,
        cache: "no-store",
        signal: controller.signal,
      })
      if (!res.ok) {
        const errText = await res.text().catch(() => "")
        return {
          ok: false,
          updatedCount,
          error: errText || `Supabase address clear failed (HTTP ${res.status})`,
        }
      }
      const rows = (await res.json().catch(() => [])) as unknown[]
      if (Array.isArray(rows)) updatedCount += rows.length
    }

    return { ok: true, updatedCount }
  } catch (err) {
    return {
      ok: false,
      updatedCount: 0,
      error: err instanceof Error ? err.message : "Network error",
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function deleteSupabaseAuthUser(
  uid: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanUid = String(uid || "").trim()
  if (!cleanUid) return { ok: false, error: "User ID is required." }
  const serviceKey =
    cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    cleanEnv(process.env.SUPABASE_SECRET_KEY)
  if (!serviceKey) {
    return { ok: false, error: "Service role key not configured." }
  }
  const sb = getSupabaseConfig()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(
      `${sb.url}/auth/v1/admin/users/${encodeURIComponent(cleanUid)}`,
      {
        method: "DELETE",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        cache: "no-store",
        signal: controller.signal,
      }
    )
    if (!res.ok && res.status !== 404) {
      const errText = await res.text().catch(() => "")
      return { ok: false, error: errText || `Auth delete failed (HTTP ${res.status})` }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error",
    }
  } finally {
    clearTimeout(timer)
  }
}

// =============================================================================
// Orders, Transactions & Refunds <-> Firebase online/* + Supabase
// =============================================================================

function toSupabaseOrderRow(o: ServerOrderRecord): Record<string, unknown> {
  return {
    order_id: o.orderId,
    subtotal: Math.round(o.subtotal || 0),
    product_discount: Math.round(o.productDiscount || 0),
    coupon_discount: Math.round(o.couponDiscount || 0),
    coupon_code: o.couponCode || null,
    delivery_charge: Math.round(o.deliveryCharge || 0),
    platform_fee: Math.round(o.platformFee || 0),
    packaging_fee: Math.round(o.packagingFee || 0),
    final_total: Math.round(o.finalTotal || 0),
    currency: o.currency || "INR",
    payment_method: o.paymentMode,
    payment_gateway_method: o.paymentMethod || o.paymentMode,
    advance_percentage: Math.round(o.advancePercentage || 100),
    advance_amount: Math.round(o.advanceAmount || 0),
    wallet_used: Math.round(o.walletUsed || 0),
    advance_payment_status: o.advancePaymentStatus || "PENDING",
    advance_transaction_id: o.advanceTransactionId || null,
    advance_paid_at: o.advancePaidAt || null,
    remaining_cod_amount: Math.round(o.remainingCodAmount || 0),
    cod_collected_amount: Math.round(o.codCollectedAmount || 0),
    cod_collection_method: o.codCollectionMethod || null,
    cod_collected_at: o.codCollectedAt || null,
    payment_status: o.paymentStatus || "PENDING",
    order_status: o.orderStatus || "PENDING_PAYMENT",
    items_snapshot: o.items || [],
    price_snapshot: o.priceSnapshot || {
      subtotal: o.subtotal,
      finalTotal: o.finalTotal,
      deliveryCharge: o.deliveryCharge,
      platformFee: o.platformFee,
      packagingFee: o.packagingFee,
    },
    address_snapshot: o.customer || {},
    created_at: o.createdAt,
    updated_at: o.updatedAt,
  }
}

export async function syncOrderMutationToExternalDbs(params: {
  order?: ServerOrderRecord
  transaction?: PaymentTransactionRecord | null
  refund?: RefundRecord | null
}): Promise<void> {
  const { order, transaction, refund } = params
  const rtdbUrl = getRtdbUrl()
  const tasks: Promise<unknown>[] = []

  if (order) {
    tasks.push(
      fetchJsonWithTimeout(
        `${rtdbUrl}/online/orders/${encodeURIComponent(
          sanitizeFirebaseKey(order.orderId)
        )}.json`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(order),
        }
      ),
      supabaseUpsert("orders", "order_id", toSupabaseOrderRow(order)).then(
        async (res) => {
          if (!res.ok) {
            const baseOrder = { ...toSupabaseOrderRow(order) }
            delete baseOrder.wallet_used
            await supabaseUpsert("orders", "order_id", baseOrder)
          }
        }
      )
    )
  }

  if (transaction) {
    tasks.push(
      fetchJsonWithTimeout(
        `${rtdbUrl}/online/transactions/${encodeURIComponent(
          sanitizeFirebaseKey(transaction.id)
        )}.json`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(transaction),
        }
      ),
      supabaseUpsert("payment_transactions", "id", {
        id: transaction.id,
        order_id: transaction.orderId,
        transaction_type: transaction.transactionType,
        payment_method: transaction.paymentMethod,
        gateway_transaction_id: transaction.gatewayTransactionId,
        amount_paise:
          transaction.amountPaise || Math.round(transaction.amountRupees * 100),
        currency: transaction.currency || "INR",
        status: transaction.status,
        verified_by: transaction.verifiedBy,
        created_at: transaction.createdAt,
      })
    )
  }

  if (refund) {
    tasks.push(
      fetchJsonWithTimeout(
        `${rtdbUrl}/online/refunds/${encodeURIComponent(
          sanitizeFirebaseKey(refund.id)
        )}.json`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(refund),
        }
      ),
      supabaseUpsert("refund_records", "id", {
        id: refund.id,
        order_id: refund.orderId,
        original_transaction_id: refund.originalTransactionId || null,
        refund_amount_paise:
          refund.refundAmountPaise || Math.round(refund.refundAmount * 100),
        cancellation_fee_paise: Math.round((refund.cancellationFee || 0) * 100),
        refund_transaction_id: refund.refundTransactionId,
        status: refund.status,
        reason: refund.reason,
        refunded_at: refund.refundedAt,
      })
    )
  }

  await Promise.allSettled(tasks)
}

export async function pullOrdersFromExternalDbs(localData: {
  orders: ServerOrderRecord[]
  transactions: PaymentTransactionRecord[]
  refunds: RefundRecord[]
}): Promise<{
  orders: ServerOrderRecord[]
  transactions: PaymentTransactionRecord[]
  refunds: RefundRecord[]
  changed: boolean
}> {
  const rtdbUrl = getRtdbUrl()
  const orderMap = new Map<string, ServerOrderRecord>()
  const txMap = new Map<string, PaymentTransactionRecord>()
  const refundMap = new Map<string, RefundRecord>()

  for (const o of localData.orders) orderMap.set(o.orderId, o)
  for (const t of localData.transactions) txMap.set(t.id, t)
  for (const r of localData.refunds) refundMap.set(r.id, r)

  let changed = false

  const [fbOrdersRes, fbTxRes, fbRefundsRes, sbOrders] = await Promise.all([
    fetchJsonWithTimeout<Record<string, ServerOrderRecord>>(
      `${rtdbUrl}/online/orders.json`
    ),
    fetchJsonWithTimeout<Record<string, PaymentTransactionRecord>>(
      `${rtdbUrl}/online/transactions.json`
    ),
    fetchJsonWithTimeout<Record<string, RefundRecord>>(
      `${rtdbUrl}/online/refunds.json`
    ),
    supabaseSelect<Record<string, unknown>>(
      "orders?select=*&order=created_at.desc"
    ),
  ])

  if (fbOrdersRes.ok && fbOrdersRes.data && typeof fbOrdersRes.data === "object") {
    for (const remote of Object.values(fbOrdersRes.data)) {
      if (!remote?.orderId) continue
      const existing = orderMap.get(remote.orderId)
      if (!existing || newerIso(remote.updatedAt, existing.updatedAt) > 0) {
        orderMap.set(remote.orderId, {
          ...(existing || ({} as ServerOrderRecord)),
          ...remote,
        })
        changed = true
      }
    }
  }

  if (sbOrders) {
    for (const row of sbOrders) {
      const orderId = String(row.order_id || "")
      if (!orderId) continue
      const updatedAt = String(row.updated_at || row.created_at || "")
      const existing = orderMap.get(orderId)
      if (!existing || newerIso(updatedAt, existing.updatedAt) > 0) {
        const addr = (row.address_snapshot as Record<string, unknown>) || {}
        const paymentMode = row.payment_method === "COD" ? "COD" : "ONLINE"
        const mapped: ServerOrderRecord = {
          ...(existing || ({} as ServerOrderRecord)),
          orderId,
          createdAt: String(row.created_at || existing?.createdAt || new Date().toISOString()),
          updatedAt: updatedAt || existing?.updatedAt || new Date().toISOString(),
          currency: "INR",
          items: Array.isArray(row.items_snapshot)
            ? (row.items_snapshot as ServerOrderRecord["items"])
            : existing?.items || [],
          priceSnapshot:
            (row.price_snapshot as ServerOrderRecord["priceSnapshot"]) ||
            existing?.priceSnapshot,
          subtotal: Number(row.subtotal ?? existing?.subtotal ?? 0),
          productDiscount: Number(row.product_discount ?? existing?.productDiscount ?? 0),
          couponDiscount: Number(row.coupon_discount ?? existing?.couponDiscount ?? 0),
          couponCode: row.coupon_code ? String(row.coupon_code) : null,
          deliveryCharge: Number(row.delivery_charge ?? existing?.deliveryCharge ?? 0),
          platformFee: Number(row.platform_fee ?? existing?.platformFee ?? 0),
          packagingFee: Number(row.packaging_fee ?? existing?.packagingFee ?? 0),
          finalTotal: Number(row.final_total ?? existing?.finalTotal ?? 0),
          finalTotalPaise:
            Number(row.final_total ?? existing?.finalTotal ?? 0) * 100,
          paymentMode,
          paymentMethod: String(
            row.payment_gateway_method || row.payment_method || existing?.paymentMethod || paymentMode
          ),
          advancePercentage: Number(
            row.advance_percentage ?? existing?.advancePercentage ?? (paymentMode === "COD" ? 20 : 100)
          ),
          advanceAmount: Number(row.advance_amount ?? existing?.advanceAmount ?? 0),
          advanceAmountPaise:
            Number(row.advance_amount ?? existing?.advanceAmount ?? 0) * 100,
          walletUsed: Number(row.wallet_used ?? existing?.walletUsed ?? 0),
          advancePaymentStatus:
            (row.advance_payment_status as ServerOrderRecord["advancePaymentStatus"]) ||
            existing?.advancePaymentStatus ||
            "PENDING",
          advanceTransactionId: row.advance_transaction_id
            ? String(row.advance_transaction_id)
            : existing?.advanceTransactionId || null,
          advancePaidAt: row.advance_paid_at
            ? String(row.advance_paid_at)
            : existing?.advancePaidAt || null,
          remainingCodAmount: Number(
            row.remaining_cod_amount ?? existing?.remainingCodAmount ?? 0
          ),
          codCollectedAmount: Number(
            row.cod_collected_amount ?? existing?.codCollectedAmount ?? 0
          ),
          codCollectionMethod: row.cod_collection_method
            ? String(row.cod_collection_method)
            : existing?.codCollectionMethod || null,
          codCollectedAt: row.cod_collected_at
            ? String(row.cod_collected_at)
            : existing?.codCollectedAt || null,
          paymentStatus:
            (row.payment_status as ServerOrderRecord["paymentStatus"]) ||
            existing?.paymentStatus ||
            "PENDING",
          orderStatus:
            (row.order_status as ServerOrderRecord["orderStatus"]) ||
            existing?.orderStatus ||
            "PENDING_PAYMENT",
          customer: existing?.customer
            ? {
                ...existing.customer,
                uid:
                  existing.customer.uid ||
                  (addr.uid ? String(addr.uid) : undefined),
                email:
                  existing.customer.email ||
                  (addr.email ? String(addr.email) : undefined),
              }
            : {
                name: String(addr.name || "Online Customer"),
                phone: String(addr.phone || ""),
                email: addr.email ? String(addr.email) : undefined,
                uid: addr.uid ? String(addr.uid) : undefined,
                address: String(addr.address || ""),
                addressLabel: addr.addressLabel
                  ? String(addr.addressLabel)
                  : undefined,
                structuredAddress:
                  addr.structuredAddress &&
                  typeof addr.structuredAddress === "object"
                    ? (addr.structuredAddress as ServerOrderRecord["customer"]["structuredAddress"])
                    : undefined,
                note: addr.note ? String(addr.note) : undefined,
              },
          refundRecord: existing?.refundRecord ?? null,
        }
        orderMap.set(orderId, mapped)
        changed = true
      }
    }
  }

  if (fbTxRes.ok && fbTxRes.data && typeof fbTxRes.data === "object") {
    for (const tx of Object.values(fbTxRes.data)) {
      if (tx?.id && !txMap.has(tx.id)) {
        txMap.set(tx.id, tx)
        changed = true
      }
    }
  }

  if (fbRefundsRes.ok && fbRefundsRes.data && typeof fbRefundsRes.data === "object") {
    for (const refRec of Object.values(fbRefundsRes.data)) {
      if (refRec?.id && !refundMap.has(refRec.id)) {
        refundMap.set(refRec.id, refRec)
        changed = true
      }
    }
  }

  return {
    orders: Array.from(orderMap.values()).sort((a, b) =>
      newerIso(b.createdAt, a.createdAt)
    ),
    transactions: Array.from(txMap.values()).sort((a, b) =>
      newerIso(b.createdAt, a.createdAt)
    ),
    refunds: Array.from(refundMap.values()).sort((a, b) =>
      newerIso(b.refundedAt, a.refundedAt)
    ),
    changed,
  }
}

// =============================================================================
// Settings <-> Firebase online/settings + Supabase payment_charge_settings
// =============================================================================

export async function syncSettingsToExternalDbs(
  settings: PaymentAndChargeSettings
): Promise<void> {
  const rtdbUrl = getRtdbUrl()
  await Promise.allSettled([
    fetchJsonWithTimeout(`${rtdbUrl}/online/settings.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    }),
    supabaseUpsert("payment_charge_settings", "id", {
      id: "default",
      delivery_enabled: settings.deliveryEnabled,
      standard_delivery_fee_paise: Math.round(settings.standardDeliveryFee * 100),
      free_delivery_threshold_paise: Math.round(
        settings.freeDeliveryThreshold * 100
      ),
      default_estimated_delivery: settings.defaultEstimatedDelivery,
      pin_code_rules: settings.pinCodeRules,
      platform_fee_enabled: settings.platformFeeEnabled,
      platform_fee_paise: Math.round(settings.platformFee * 100),
      packaging_fee_enabled: settings.packagingFeeEnabled,
      packaging_fee_paise: Math.round(settings.packagingFee * 100),
      cod_enabled: settings.codEnabled,
      cod_advance_percentage: settings.codAdvancePercentage,
      cod_min_order_paise: Math.round(settings.codMinOrderAmount * 100),
      cod_max_order_paise: Math.round(settings.codMaxOrderAmount * 100),
      allow_partial_cod_collection: settings.allowPartialCodCollection,
      prepaid_enabled: settings.prepaidEnabled,
      prepaid_advance_percentage: settings.prepaidAdvancePercentage,
      coupons: settings.coupons,
      refund_policy: settings.refundPolicy,
      updated_at: settings.updatedAt,
    }),
  ])
}

export async function pullSettingsFromExternalDbs(
  localSettings: PaymentAndChargeSettings
): Promise<{ settings: PaymentAndChargeSettings; updatedFromRemote: boolean }> {
  const rtdbUrl = getRtdbUrl()
  let best = localSettings
  let updatedFromRemote = false

  const [fbRes, sbRows, tableCouponsRes] = await Promise.all([
    fetchJsonWithTimeout<Partial<PaymentAndChargeSettings>>(
      `${rtdbUrl}/online/settings.json`
    ),
    supabaseSelect<Record<string, unknown>>(
      "payment_charge_settings?id=eq.default&select=*"
    ),
    fetchOnlineCouponsFromSupabase(),
  ])

  if (fbRes.ok && fbRes.data && typeof fbRes.data === "object") {
    const fb = fbRes.data
    if (newerIso(fb.updatedAt, best.updatedAt) > 0) {
      best = {
        ...best,
        ...fb,
        paytmEnabled: fb.paytmEnabled ?? best.paytmEnabled,
        manualUpiFallbackEnabled:
          fb.manualUpiFallbackEnabled ?? best.manualUpiFallbackEnabled,
        refundPolicy: {
          ...best.refundPolicy,
          ...(fb.refundPolicy || {}),
        },
      }
      updatedFromRemote = true
    }
  }

  if (sbRows && sbRows[0]) {
    const s = sbRows[0]
    const sbUpdatedAt = String(s.updated_at || "")
    if (newerIso(sbUpdatedAt, best.updatedAt) > 0) {
      best = {
        ...best,
        deliveryEnabled: Boolean(s.delivery_enabled),
        standardDeliveryFee: Math.round(
          Number(s.standard_delivery_fee_paise || 0) / 100
        ),
        freeDeliveryThreshold: Math.round(
          Number(s.free_delivery_threshold_paise || 0) / 100
        ),
        defaultEstimatedDelivery: String(
          s.default_estimated_delivery || best.defaultEstimatedDelivery
        ),
        pinCodeRules: Array.isArray(s.pin_code_rules)
          ? (s.pin_code_rules as PaymentAndChargeSettings["pinCodeRules"])
          : best.pinCodeRules,
        platformFeeEnabled: Boolean(s.platform_fee_enabled),
        platformFee: Math.round(Number(s.platform_fee_paise || 0) / 100),
        packagingFeeEnabled: Boolean(s.packaging_fee_enabled),
        packagingFee: Math.round(Number(s.packaging_fee_paise || 0) / 100),
        codEnabled: Boolean(s.cod_enabled),
        codAdvancePercentage: Number(s.cod_advance_percentage || 20),
        codMinOrderAmount: Math.round(
          Number(s.cod_min_order_paise || 0) / 100
        ),
        codMaxOrderAmount: Math.round(
          Number(s.cod_max_order_paise || 0) / 100
        ),
        allowPartialCodCollection: Boolean(s.allow_partial_cod_collection),
        prepaidEnabled: Boolean(s.prepaid_enabled),
        prepaidAdvancePercentage: Number(s.prepaid_advance_percentage || 100),
        coupons: Array.isArray(s.coupons)
          ? (s.coupons as PaymentAndChargeSettings["coupons"])
          : best.coupons,
        refundPolicy:
          s.refund_policy && typeof s.refund_policy === "object"
            ? {
                ...best.refundPolicy,
                ...(s.refund_policy as PaymentAndChargeSettings["refundPolicy"]),
              }
            : best.refundPolicy,
        updatedAt: sbUpdatedAt || best.updatedAt,
      }
      updatedFromRemote = true
    }
  }

  if (tableCouponsRes.ok) {
    const serializedPrev = JSON.stringify(best.coupons || [])
    const serializedNext = JSON.stringify(tableCouponsRes.coupons || [])
    if (serializedPrev !== serializedNext) {
      best = {
        ...best,
        coupons: tableCouponsRes.coupons,
      }
      updatedFromRemote = true
    }
  }

  return { settings: best, updatedFromRemote }
}
