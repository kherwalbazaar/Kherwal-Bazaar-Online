import { NextRequest, NextResponse } from "next/server"
import {
  updateOrderDeliveryStatus,
  type OrderStatus,
} from "@/lib/server/commerceStore"
import { requireAdminRequest } from "@/lib/server/adminGuard"

const VALID_STATUSES = new Set<OrderStatus>([
  "PENDING_PAYMENT",
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
])

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const denied = requireAdminRequest(req)
  if (denied) return denied

  try {
    const { orderId } = await context.params
    const body = await req.json()
    const status = String(body?.orderStatus || "") as OrderStatus
    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Invalid order status." },
        { status: 400 }
      )
    }

    const order = await updateOrderDeliveryStatus({
      orderId,
      orderStatus: status,
    })
    return NextResponse.json({ order }, { status: 200 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update order status" },
      { status: 400 }
    )
  }
}
