import { NextRequest, NextResponse } from "next/server"
import { verifyPaytmChecksum } from "@/lib/server/paytm"
import { settleOrderWithPaytmStatus } from "@/lib/server/paytmSettlement"

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || ""
    let paytmOrderId = ""
    let checksumValid = false

    if (contentType.includes("application/json")) {
      const payload = await req.json()
      const bodyObj = payload?.body
      const headSig = String(payload?.head?.signature || "")

      if (bodyObj && typeof bodyObj === "object" && headSig) {
        checksumValid = await verifyPaytmChecksum(
          JSON.stringify(bodyObj),
          headSig
        )
        paytmOrderId = String(bodyObj.orderId || bodyObj.ORDERID || "").trim()
      } else {
        const flat: Record<string, string> = {}
        for (const [k, v] of Object.entries(payload || {})) {
          if (v !== undefined && v !== null) flat[k] = String(v)
        }
        const hash = flat.CHECKSUMHASH || ""
        delete flat.CHECKSUMHASH
        checksumValid = await verifyPaytmChecksum(flat, hash)
        paytmOrderId = (flat.ORDERID || flat.orderId || "").trim()
      }
    } else {
      const rawText = await req.text()
      const searchParams = new URLSearchParams(rawText)
      const flat: Record<string, string> = {}
      for (const [k, v] of searchParams.entries()) {
        flat[k] = v
      }
      const hash = flat.CHECKSUMHASH || ""
      delete flat.CHECKSUMHASH
      checksumValid = await verifyPaytmChecksum(flat, hash)
      paytmOrderId = (flat.ORDERID || flat.orderId || "").trim()
    }

    if (!checksumValid) {
      return NextResponse.json(
        { error: "Invalid Paytm webhook checksum." },
        { status: 401 }
      )
    }

    if (!paytmOrderId) {
      return NextResponse.json(
        { error: "Missing orderId in Paytm webhook." },
        { status: 400 }
      )
    }

    const result = await settleOrderWithPaytmStatus({
      anyOrderId: paytmOrderId,
      skipIntentSignature: true,
    })

    return NextResponse.json(
      {
        received: true,
        status: result.status,
        orderId: result.order.orderId,
      },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Paytm webhook processing failed" },
      { status: 400 }
    )
  }
}
