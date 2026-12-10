import { NextRequest, NextResponse } from "next/server"
import {
  getPaymentChargeSettings,
  updatePaymentChargeSettings,
} from "@/lib/server/commerceStore"
import { requireAdminRequest } from "@/lib/server/adminGuard"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  try {
    const settings = await getPaymentChargeSettings()
    return NextResponse.json(
      { data: settings },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch (err: any) {
    console.error("GET /api/settings/payment-charges failed:", err)
    return NextResponse.json(
      { error: err?.message || "Failed to load payment settings" },
      { status: 500 }
    )
  }
}

export async function PUT(req: NextRequest) {
  const denied = requireAdminRequest(req)
  if (denied) return denied

  try {
    const body = await req.json()
    const updated = await updatePaymentChargeSettings(body || {})
    return NextResponse.json({ data: updated }, { status: 200 })
  } catch (err: any) {
    console.error("PUT /api/settings/payment-charges failed:", err)
    return NextResponse.json(
      { error: err?.message || "Failed to update payment settings" },
      { status: 400 }
    )
  }
}
