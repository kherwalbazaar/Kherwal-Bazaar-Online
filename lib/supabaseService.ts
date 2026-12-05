import { supabase, describeSupabaseError } from "@/lib/supabaseClient"
import type { SavedAddress, StructuredAddress } from "@/lib/address"
import type { PaymentAndChargeSettings } from "@/lib/pricing"
import type { AppLanguage } from "@/lib/profileTranslations"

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
        .maybeSingle()
      if (data) return data as SupabaseCustomerPayload
    }
    if (cleanPhone.length === 10) {
      const { data } = await supabase
        .from("online_customers")
        .select("*")
        .eq("phone_or_key", cleanPhone)
        .maybeSingle()
      if (data) return data as SupabaseCustomerPayload
    }
    if (cleanEmail) {
      const { data } = await supabase
        .from("online_customers")
        .select("*")
        .eq("email", cleanEmail)
        .maybeSingle()
      if (data) return data as SupabaseCustomerPayload
    }
  } catch {
    return null
  }
  return null
}

export async function upsertSupabaseCustomer(
  payload: SupabaseCustomerPayload
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: describeSupabaseError(null) }

  const extended = {
    ...payload,
    updated_at: payload.updated_at || new Date().toISOString(),
  }

  const { error } = await supabase
    .from("online_customers")
    .upsert(extended, { onConflict: "phone_or_key" })

  if (!error) return { ok: true }

  // Graceful fallback to base schema if new columns aren't migrated yet
  const { error: baseErr } = await supabase.from("online_customers").upsert(
    {
      phone_or_key: payload.phone_or_key,
      name: payload.name,
      phone: payload.phone || "",
      address: payload.address || "",
      updated_at: extended.updated_at,
    },
    { onConflict: "phone_or_key" }
  )
  if (baseErr) return { ok: false, error: describeSupabaseError(baseErr) }
  return { ok: true }
}

export async function fetchSupabaseSettings(
  fallback: PaymentAndChargeSettings
): Promise<PaymentAndChargeSettings> {
  if (!supabase) return fallback
  try {
    const { data, error } = await supabase
      .from("payment_charge_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle()
    if (error || !data) return fallback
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
      coupons: Array.isArray(s.coupons)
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

export function subscribeStorefrontRealtime(handlers: {
  onProductsChange?: () => void
  onCategoriesChange?: () => void
  onOrdersChange?: () => void
  onSettingsChange?: () => void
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
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}
