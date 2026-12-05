import { NextRequest, NextResponse } from "next/server"
import {
  assignPaytmAttemptOrderId,
  getPaymentChargeSettings,
} from "@/lib/server/commerceStore"
import { initiatePaytmTransaction } from "@/lib/server/paytm"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const orderId = String(body?.orderId || "").trim()
    const signature = String(body?.signature || "").trim()

    if (!orderId || !signature) {
      return NextResponse.json(
        { error: "Missing orderId or checkout session signature." },
        { status: 400 }
      )
    }

    const settings = await getPaymentChargeSettings()
    if (!settings.paytmEnabled) {
      return NextResponse.json(
        { error: "Paytm Payment Gateway is currently disabled by store admin." },
        { status: 403 }
      )
    }

    const { order, paytmOrderId } = await assignPaytmAttemptOrderId({
      orderId,
      signature,
    })

    const origin = req.nextUrl.origin
    const session = await initiatePaytmTransaction({
      paytmOrderId,
      amountRupees: order.advanceAmount,
      customerId: `CUST_${order.customer.phone.replace(/\D/g, "").slice(-10) || order.orderId}`,
      customerPhone: order.customer.phone,
      customerName: order.customer.name,
      origin,
    })

    return NextResponse.json(
      {
        kbzOrderId: order.orderId,
        paytmOrderId: session.orderId,
        mid: session.mid,
        txnToken: session.txnToken,
        amount: session.amount,
        host: session.host,
        callbackUrl: session.callbackUrl,
        environment: session.environment,
      },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to initiate Paytm payment" },
      { status: 400 }
    )
  }
}
