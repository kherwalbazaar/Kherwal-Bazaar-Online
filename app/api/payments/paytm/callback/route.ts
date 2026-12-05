import { NextRequest, NextResponse } from "next/server"
import { verifyPaytmChecksum } from "@/lib/server/paytm"
import { settleOrderWithPaytmStatus } from "@/lib/server/paytmSettlement"

function buildOrdersRedirect(
  req: NextRequest,
  params: Record<string, string | undefined>
) {
  const url = new URL("/orders", req.nextUrl.origin)
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value)
  }
  return NextResponse.redirect(url, { status: 303 })
}

export async function GET(req: NextRequest) {
  return buildOrdersRedirect(req, {
    paytmStatus: req.nextUrl.searchParams.get("paytmStatus") || undefined,
    orderId: req.nextUrl.searchParams.get("orderId") || undefined,
  })
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || ""
    const paytmParams: Record<string, string> = {}

    if (contentType.includes("application/json")) {
      const json = await req.json()
      for (const [k, v] of Object.entries(json || {})) {
        if (v !== undefined && v !== null) paytmParams[k] = String(v)
      }
    } else {
      const formData = await req.formData()
      for (const [k, v] of formData.entries()) {
        paytmParams[k] = String(v)
      }
    }

    const checksumHash = paytmParams.CHECKSUMHASH || ""
    delete paytmParams.CHECKSUMHASH

    const paytmOrderId = (paytmParams.ORDERID || "").trim()
    if (!paytmOrderId) {
      return buildOrdersRedirect(req, {
        paytmStatus: "failed",
        reason: "Missing ORDERID in Paytm callback.",
      })
    }

    const validChecksum = await verifyPaytmChecksum(paytmParams, checksumHash)
    if (!validChecksum) {
      return buildOrdersRedirect(req, {
        paytmStatus: "failed",
        orderId: paytmOrderId,
        reason: "Paytm security checksum mismatch.",
      })
    }

    const settled = await settleOrderWithPaytmStatus({
      anyOrderId: paytmOrderId,
      skipIntentSignature: true,
    })

    return buildOrdersRedirect(req, {
      paytmStatus:
        settled.status === "PAID"
          ? "success"
          : settled.status === "PENDING"
          ? "pending"
          : "failed",
      orderId: settled.order.orderId,
      reason:
        settled.status === "PAID"
          ? undefined
          : settled.paytmStatus.resultMsg || paytmParams.RESPMSG,
    })
  } catch (err: any) {
    return buildOrdersRedirect(req, {
      paytmStatus: "failed",
      reason: err?.message || "Paytm callback verification error",
    })
  }
}
