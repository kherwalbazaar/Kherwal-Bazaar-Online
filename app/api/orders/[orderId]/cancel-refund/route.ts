import { NextRequest, NextResponse } from "next/server"
import { cancelAndRefundOrder } from "@/lib/server/commerceStore"

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params
    const body = await req.json().catch(() => ({}))
    const reason = typeof body?.reason === "string" ? body.reason : undefined

    const result = await cancelAndRefundOrder({ orderId, reason })
    return NextResponse.json(result, { status: 200 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to cancel/refund order" },
      { status: 400 }
    )
  }
}
