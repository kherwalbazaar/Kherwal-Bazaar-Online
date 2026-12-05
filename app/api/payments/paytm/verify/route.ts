import { NextRequest, NextResponse } from "next/server"
import { settleOrderWithPaytmStatus } from "@/lib/server/paytmSettlement"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const orderId = String(body?.paytmOrderId || body?.orderId || "").trim()
    const signature = String(body?.signature || "").trim()

    if (!orderId || !signature) {
      return NextResponse.json(
        { error: "Missing orderId or payment session signature." },
        { status: 400 }
      )
    }

    const result = await settleOrderWithPaytmStatus({
      anyOrderId: orderId,
      signature,
      skipIntentSignature: false,
    })

    return NextResponse.json(
      {
        status: result.status,
        order: result.order,
        paytmStatus: {
          resultStatus: result.paytmStatus.resultStatus,
          resultCode: result.paytmStatus.resultCode,
          resultMsg: result.paytmStatus.resultMsg,
          txnId: result.paytmStatus.txnId,
          paymentMode: result.paytmStatus.paymentMode,
        },
      },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to verify Paytm transaction" },
      { status: 400 }
    )
  }
}
