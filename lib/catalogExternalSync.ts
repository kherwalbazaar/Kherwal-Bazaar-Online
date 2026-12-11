import type { Product } from "@/lib/getProducts"

const DEFAULT_RTDB_URL = "https://aia-store-40131-default-rtdb.firebaseio.com"
const DEFAULT_SUPABASE_URL = "https://fwzdgblpujqddqdlhpdr.supabase.co"
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_LsC3BfQJTZ0Ul4apZq-eQw_diJVu6Cl"

function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "").trim()
}

function getPublicRtdbUrl(): string {
  return (
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL) || DEFAULT_RTDB_URL
  ).replace(/\/+$/, "")
}

function getPublicSupabaseConfig(): { url: string; key: string } {
  const url = (
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
    cleanEnv(process.env.SUPABASE_URL) ||
    DEFAULT_SUPABASE_URL
  ).replace(/\/+$/, "")
  const key =
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
    DEFAULT_SUPABASE_ANON_KEY
  return { url, key }
}

async function fetchJsonQuick<T>(
  url: string,
  headers?: Record<string, string>,
  timeoutMs = 3000
): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      headers,
      cache: "no-store",
      signal: controller.signal,
    })
    if (!res.ok) return null
    const text = await res.text()
    return text ? (JSON.parse(text) as T) : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function pullExternalProducts(): Promise<Product[]> {
  const rtdbUrl = getPublicRtdbUrl()
  const sb = getPublicSupabaseConfig()
  const bySlug = new Map<string, Product>()

  const [fbData, sbRows] = await Promise.all([
    fetchJsonQuick<Record<string, Product>>(`${rtdbUrl}/online/products.json`),
    sb
      ? fetchJsonQuick<Record<string, unknown>[]>(
          `${sb.url}/rest/v1/online_products?select=*`,
          { apikey: sb.key, Authorization: `Bearer ${sb.key}` }
        )
      : Promise.resolve(null),
  ])

  if (fbData && typeof fbData === "object") {
    for (const p of Object.values(fbData)) {
      if (!p?.slug || !p?.name) continue
      const price = Number(p.price) || 0
      const sellingPrice = p.sellingPrice ? Number(p.sellingPrice) : undefined
      const discountPercent =
        price > 0 && sellingPrice
          ? Math.round(((price - sellingPrice) / price) * 100)
          : 0
      bySlug.set(p.slug, {
        ...p,
        price,
        sellingPrice,
        discountPercent,
      })
    }
  }

  if (Array.isArray(sbRows)) {
    for (const row of sbRows) {
      const slug = String(row.slug || "").trim()
      if (!slug || bySlug.has(slug)) continue
      const price = Number(row.price || 0)
      const sellingPrice = row.selling_price
        ? Number(row.selling_price)
        : undefined
      const discountPercent =
        price > 0 && sellingPrice
          ? Math.round(((price - sellingPrice) / price) * 100)
          : 0
      bySlug.set(slug, {
        slug,
        name: String(row.name || slug),
        price,
        sellingPrice,
        discountPercent,
        image: String(row.image || ""),
        quantity:
          row.quantity !== null && row.quantity !== undefined
            ? Number(row.quantity)
            : undefined,
        category: row.category ? String(row.category) : undefined,
      })
    }
  }

  return Array.from(bySlug.values())
}

export async function pullExternalCategories(): Promise<
  Array<{ category: string; image?: string; title?: string; slug?: string }>
> {
  const rtdbUrl = getPublicRtdbUrl()
  const sb = getPublicSupabaseConfig()
  const byName = new Map<
    string,
    { category: string; image?: string; title?: string; slug?: string }
  >()

  const [fbData, sbRows] = await Promise.all([
    fetchJsonQuick<
      Record<
        string,
        { id?: string; name?: string; subtitle?: string; image?: string }
      >
    >(`${rtdbUrl}/online/categories.json`),
    sb
      ? fetchJsonQuick<Record<string, unknown>[]>(
          `${sb.url}/rest/v1/online_categories?select=*`,
          { apikey: sb.key, Authorization: `Bearer ${sb.key}` }
        )
      : Promise.resolve(null),
  ])

  if (fbData && typeof fbData === "object") {
    for (const c of Object.values(fbData)) {
      const name = String(c?.name || "").trim()
      if (!name) continue
      byName.set(name.toLowerCase(), {
        category: name,
        title: name,
        slug: c.id || name.toLowerCase(),
        image: c.image || "",
      })
    }
  }

  if (Array.isArray(sbRows)) {
    for (const row of sbRows) {
      const name = String(row.name || "").trim()
      if (!name || byName.has(name.toLowerCase())) continue
      byName.set(name.toLowerCase(), {
        category: name,
        title: name,
        slug: row.id ? String(row.id) : name.toLowerCase(),
        image: row.image ? String(row.image) : "",
      })
    }
  }

  return Array.from(byName.values())
}
