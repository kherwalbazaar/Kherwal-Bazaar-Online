// lib/googleSheet.ts
import { getProducts as getCachedProducts } from "./getProducts"
import { pullExternalCategories } from "./catalogExternalSync"

const CATEGORY_API =
    "https://script.google.com/macros/s/AKfycbxl_sPUPD2HbHulR2_PzMmZ7kbGfzqZIxoWJCYk1L-jrmFNIWotnX9O8cQ-6RfAy6T0iQ/exec?type=category"

const CACHE_TTL_MS = 60 * 1000 // 60 seconds
let cachedCategories: any[] | null = null
let cachedCategoriesAt = 0
let inFlightCategories: Promise<any[]> | null = null

export function invalidateCategoriesCache() {
    cachedCategories = null
    cachedCategoriesAt = 0
    inFlightCategories = null
}

// Get Categories (cached + deduplicated)
export async function getCategories() {
    const now = Date.now()
    if (cachedCategories && now - cachedCategoriesAt < CACHE_TTL_MS) {
        return cachedCategories
    }
    if (inFlightCategories) {
        return inFlightCategories
    }

    inFlightCategories = (async () => {
        try {
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), 5000)

            const res = await fetch(CATEGORY_API, {
                next: { revalidate: 60 },
                signal: controller.signal,
            })
            clearTimeout(timer)

            if (!res.ok) {
                console.error(`Failed to fetch categories: ${res.status} ${res.statusText}`)
                return cachedCategories ?? []
            }

            const text = await res.text()
            try {
                const data = JSON.parse(text)
                const sheetList = Array.isArray(data) ? data : []
                const externalList = await pullExternalCategories()
                const merged = new Map<string, any>()
                for (const item of sheetList) {
                    const key = String(item?.category || item?.title || "").trim().toLowerCase()
                    if (key) merged.set(key, item)
                }
                for (const ext of externalList) {
                    const key = String(ext.category || "").trim().toLowerCase()
                    if (key && !merged.has(key)) merged.set(key, ext)
                }
                const list = Array.from(merged.values())
                cachedCategories = list
                cachedCategoriesAt = Date.now()
                return list
            } catch (e) {
                console.error("Google Sheet API returned non-JSON for categories:", text)
                return cachedCategories ?? (await pullExternalCategories().catch(() => []))
            }
        } catch (error) {
            console.error("Error fetching categories:", error)
            return cachedCategories ?? (await pullExternalCategories().catch(() => []))
        } finally {
            inFlightCategories = null
        }
    })()

    return inFlightCategories
}

// Get Products (reuses cached products loader)
export async function getProducts() {
    return getCachedProducts()
}
