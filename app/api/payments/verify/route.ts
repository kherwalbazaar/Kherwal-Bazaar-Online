import { NextRequest, NextResponse } from "next/server"
import { verifyAndProcessPayment } from "@/lib/server/commerceStore"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const orderId = String(body?.orderId || "").trim()
    const transactionId =
      typeof body?.transactionId === "string" ? body.transactionId : undefined
    const amountPaise = Number(body?.amountPaise)
    const currency = String(body?.currency || "INR")
    const signature = String(body?.signature || "")
    const outcome =
      body?.outcome === "FAILED" || body?.outcome === "CANCELLED"
        ? body.outcome
        : "SUCCESS"
    const failureReason =
      typeof body?.failureReason === "string" ? body.failureReason : undefined

    if (!orderId) {
      return NextResponse.json(
        { error: "Missing required orderId." },
        { status: 400 }
      )
    }
    if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount in paise." },
        { status: 400 }
      )
    }

    const result = await verifyAndProcessPayment({
      orderId,
      transactionId,
      amountPaise,
      currency,
      signature,
      outcome,
      failureReason,
      verifiedBy: "SERVER_VERIFY",
    })

    return NextResponse.json(result, { status: 200 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Payment verification failed" },
      { status: 400 }
    )
  }
}
