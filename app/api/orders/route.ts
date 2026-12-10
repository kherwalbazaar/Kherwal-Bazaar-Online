import { NextRequest, NextResponse } from "next/server"
import { createPendingOrder, listOrders } from "@/lib/server/commerceStore"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(req: NextRequest) {
  try {
    const idsParam = req.nextUrl.searchParams.get("ids")
    const filterIds = idsParam
      ? idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined

    const data = await listOrders(filterIds)
    return NextResponse.json(data, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    })
  } catch (err: any) {
    console.error("GET /api/orders failed:", err)
    return NextResponse.json(
      { error: err?.message || "Failed to load orders" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const paymentMode = body?.paymentMode === "COD" ? "COD" : "ONLINE"
    const paymentMethod = String(
      body?.paymentMethod ||
        (paymentMode === "COD" ? "Cash on Delivery" : "UPI / Online Prepaid")
    )
    const customer = body?.customer || {}

    if (!String(customer.name || "").trim()) {
      return NextResponse.json(
        { error: "Customer full name is required." },
        { status: 400 }
      )
    }
    if (String(customer.phone || "").replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { error: "Valid 10-digit mobile number is required." },
        { status: 400 }
      )
    }
    if (!String(customer.address || "").trim()) {
      return NextResponse.json(
        { error: "Delivery address is required." },
        { status: 400 }
      )
    }

    const result = await createPendingOrder({
      items: body?.items || [],
      couponCode: body?.couponCode || null,
      paymentMode,
      paymentMethod,
      customer,
      existingPendingOrderId: body?.existingPendingOrderId || null,
      useWallet: Boolean(body?.useWallet),
      customerKey:
        typeof body?.customerKey === "string" ? body.customerKey : undefined,
    })

    return NextResponse.json(result, { status: 201 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to create order" },
      { status: 400 }
    )
  }
}
