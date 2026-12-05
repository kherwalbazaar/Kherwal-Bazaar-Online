import { NextRequest, NextResponse } from "next/server"
import { getCustomerWallet } from "@/lib/server/commerceStore"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams
    const wallet = await getCustomerWallet({
      key: sp.get("key") || undefined,
      uid: sp.get("uid") || undefined,
      email: sp.get("email") || undefined,
      phone: sp.get("phone") || undefined,
    })
    return NextResponse.json(wallet, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    })
  } catch (err) {
    console.error("GET /api/wallet failed:", err)
    const message =
      err instanceof Error ? err.message : "Failed to load wallet balance"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
