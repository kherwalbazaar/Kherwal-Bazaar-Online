import { NextRequest, NextResponse } from "next/server"
import { getDistrictsByState, stateExists } from "@/lib/locations"

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
}

export async function GET(req: NextRequest) {
  try {
    const stateId = req.nextUrl.searchParams.get("stateId")?.trim()
    const q = req.nextUrl.searchParams.get("q") || undefined

    if (!stateId) {
      return NextResponse.json(
        { error: "Missing required query parameter: stateId" },
        { status: 400 }
      )
    }
    if (stateId.length > 100 || (q && q.length > 80)) {
      return NextResponse.json(
        { error: "Invalid query parameter length" },
        { status: 400 }
      )
    }
    if (!stateExists(stateId)) {
      return NextResponse.json(
        { error: `Unknown stateId: ${stateId}` },
        { status: 404 }
      )
    }

    const data = getDistrictsByState(stateId, q)
    return NextResponse.json(
      { data, total: data.length, stateId },
      { status: 200, headers: CACHE_HEADERS }
    )
  } catch (err) {
    console.error("Error in GET /api/locations/districts:", err)
    return NextResponse.json(
      { error: "Failed to load districts" },
      { status: 500 }
    )
  }
}
