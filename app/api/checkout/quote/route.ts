import { NextRequest, NextResponse } from "next/server"
import { computeServerQuote } from "@/lib/server/commerceStore"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const items = Array.isArray(body?.items) ? body.items : []
    const couponCode =
      typeof body?.couponCode === "string" ? body.couponCode : null
    const pinCode = typeof body?.pinCode === "string" ? body.pinCode : null
    const paymentMode = body?.paymentMode === "COD" ? "COD" : "ONLINE"

    const customer =
      body?.customer && typeof body.customer === "object"
        ? {
            customerKey:
              typeof body.customer.customerKey === "string"
                ? body.customer.customerKey
                : undefined,
            uid:
              typeof body.customer.uid === "string"
                ? body.customer.uid
                : undefined,
            phone:
              typeof body.customer.phone === "string"
                ? body.customer.phone
                : undefined,
            email:
              typeof body.customer.email === "string"
                ? body.customer.email
                : undefined,
          }
        : null

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Cart items are required to calculate quote." },
        { status: 400 }
      )
    }

    const { breakdown, resolvedItems, settings } = await computeServerQuote({
      items,
      couponCode,
      pinCode,
      paymentMode,
      customer,
    })

    return NextResponse.json(
      {
        breakdown,
        items: resolvedItems,
        settings: {
          codEnabled: settings.codEnabled,
          prepaidEnabled: settings.prepaidEnabled,
          codAdvancePercentage: settings.codAdvancePercentage,
          freeDeliveryThreshold: settings.freeDeliveryThreshold,
          refundPolicy: settings.refundPolicy,
        },
      },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to compute price breakdown" },
      { status: 400 }
    )
  }
}
