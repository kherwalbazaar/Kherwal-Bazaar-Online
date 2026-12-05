import { NextRequest, NextResponse } from "next/server"
import { getCountries } from "@/lib/locations"

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
}

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q") || undefined
    if (q && q.length > 80) {
      return NextResponse.json(
        { error: "Search query is too long" },
        { status: 400 }
      )
    }

    const data = getCountries(q)
    return NextResponse.json(
      { data, total: data.length },
      { status: 200, headers: CACHE_HEADERS }
    )
  } catch (err) {
    console.error("Error in GET /api/locations/countries:", err)
    return NextResponse.json(
      { error: "Failed to load countries" },
      { status: 500 }
    )
  }
}
