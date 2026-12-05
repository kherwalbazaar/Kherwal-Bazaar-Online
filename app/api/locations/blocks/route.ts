import { NextRequest, NextResponse } from "next/server"
import { districtExists, getBlocksByDistrict } from "@/lib/locations"

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
}

export async function GET(req: NextRequest) {
  try {
    const districtId = req.nextUrl.searchParams.get("districtId")?.trim()
    const q = req.nextUrl.searchParams.get("q") || undefined

    if (!districtId) {
      return NextResponse.json(
        { error: "Missing required query parameter: districtId" },
        { status: 400 }
      )
    }
    if (districtId.length > 100 || (q && q.length > 80)) {
      return NextResponse.json(
        { error: "Invalid query parameter length" },
        { status: 400 }
      )
    }
    if (!districtExists(districtId)) {
      return NextResponse.json(
        { error: `Unknown districtId: ${districtId}` },
        { status: 404 }
      )
    }

    const data = getBlocksByDistrict(districtId, q)
    return NextResponse.json(
      { data, total: data.length, districtId },
      { status: 200, headers: CACHE_HEADERS }
    )
  } catch (err) {
    console.error("Error in GET /api/locations/blocks:", err)
    return NextResponse.json(
      { error: "Failed to load blocks" },
      { status: 500 }
    )
  }
}
