import { NextRequest, NextResponse } from "next/server"
import { getProducts, invalidateProductsCache } from "@/lib/getProducts"
import { getCategories, invalidateCategoriesCache } from "@/lib/googleSheet"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const refresh = req.nextUrl.searchParams.get("refresh") === "1"
    if (refresh) {
      invalidateProductsCache()
      invalidateCategoriesCache()
    }

    const [products, categories] = await Promise.all([
      getProducts(refresh),
      getCategories(),
    ])

    return NextResponse.json(
      { products, categories },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load catalog"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
