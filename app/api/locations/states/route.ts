import { NextRequest, NextResponse } from "next/server"
import { countryExists, getStatesByCountry } from "@/lib/locations"

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
}

export async function GET(req: NextRequest) {
  try {
    const countryId = req.nextUrl.searchParams.get("countryId")?.trim()
    const q = req.nextUrl.searchParams.get("q") || undefined

    if (!countryId) {
      return NextResponse.json(
        { error: "Missing required query parameter: countryId" },
        { status: 400 }
      )
    }
    if (countryId.length > 80 || (q && q.length > 80)) {
      return NextResponse.json(
        { error: "Invalid query parameter length" },
        { status: 400 }
      )
    }
    if (!countryExists(countryId)) {
      return NextResponse.json(
        { error: `Unknown countryId: ${countryId}` },
        { status: 404 }
      )
    }

    const data = getStatesByCountry(countryId, q)
    return NextResponse.json(
      { data, total: data.length, countryId },
      { status: 200, headers: CACHE_HEADERS }
    )
  } catch (err) {
    console.error("Error in GET /api/locations/states:", err)
    return NextResponse.json(
      { error: "Failed to load states" },
      { status: 500 }
    )
  }
}
