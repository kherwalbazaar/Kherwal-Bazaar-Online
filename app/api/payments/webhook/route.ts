import { NextRequest, NextResponse } from "next/server"
import { verifyWebhookSignature } from "@/lib/server/paymentCrypto"
import { processSignedWebhook } from "@/lib/server/commerceStore"

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text()
    const signatureHeader = req.headers.get("x-kb-signature")

    if (!verifyWebhookSignature(rawBody, signatureHeader)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      )
    }

    const payload = JSON.parse(rawBody)
    const eventId = String(payload?.eventId || "").trim()
    const orderId = String(payload?.orderId || "").trim()
    const transactionId =
      typeof payload?.transactionId === "string"
        ? payload.transactionId
        : undefined
    const amountPaise = Number(payload?.amountPaise)
    const currency = String(payload?.currency || "INR")
    const outcome =
      payload?.outcome === "FAILED" || payload?.outcome === "CANCELLED"
        ? payload.outcome
        : "SUCCESS"
    const failureReason =
      typeof payload?.failureReason === "string"
        ? payload.failureReason
        : undefined

    const result = await processSignedWebhook({
      eventId,
      orderId,
      transactionId,
      amountPaise,
      currency,
      outcome,
      failureReason,
    })

    return NextResponse.json(result, { status: 200 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Webhook processing failed" },
      { status: 400 }
    )
  }
}
