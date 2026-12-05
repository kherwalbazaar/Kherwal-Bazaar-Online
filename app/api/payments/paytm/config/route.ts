import { NextResponse } from "next/server"
import { getPaymentChargeSettings } from "@/lib/server/commerceStore"
import { getPublicPaytmStatus } from "@/lib/server/paytm"

export async function GET() {
  try {
    const [settings, paytm] = await Promise.all([
      getPaymentChargeSettings(),
      Promise.resolve(getPublicPaytmStatus()),
    ])

    return NextResponse.json(
      {
        configured: paytm.configured,
        environment: paytm.environment,
        host: paytm.host,
        paytmEnabled: settings.paytmEnabled,
        manualUpiFallbackEnabled: settings.manualUpiFallbackEnabled,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load Paytm gateway status" },
      { status: 500 }
    )
  }
}
