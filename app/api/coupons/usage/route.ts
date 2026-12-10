import { NextRequest, NextResponse } from "next/server"
import { listMergedCustomerCouponRedemptions } from "@/lib/server/commerceStore"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const identity = {
    customerKey: params.get("key")?.trim() || undefined,
    uid: params.get("uid")?.trim() || undefined,
    phone: params.get("phone")?.trim() || undefined,
    email: params.get("email")?.trim() || undefined,
  }

  if (!identity.customerKey && !identity.uid && !identity.phone && !identity.email) {
    return NextResponse.json(
      { usage: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  }

  try {
    const usage = await listMergedCustomerCouponRedemptions(identity)
    return NextResponse.json(
      { usage },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch (err: any) {
    console.error("GET /api/coupons/usage failed:", err)
    return NextResponse.json(
      { usage: [], error: err?.message || "Failed to load coupon usage" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  }
}
