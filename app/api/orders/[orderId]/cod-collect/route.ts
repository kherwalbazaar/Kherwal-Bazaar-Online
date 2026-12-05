import { NextRequest, NextResponse } from "next/server"
import { collectCodRemaining } from "@/lib/server/commerceStore"
import { requireAdminRequest } from "@/lib/server/adminGuard"

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const denied = requireAdminRequest(req)
  if (denied) return denied

  try {
    const { orderId } = await context.params
    const body = await req.json()
    const collectedAmount = Number(body?.collectedAmount)
    const collectionMethod = body?.collectionMethod === "UPI" ? "UPI" : "Cash"
    const note = typeof body?.note === "string" ? body.note : undefined

    const result = await collectCodRemaining({
      orderId,
      collectedAmount,
      collectionMethod,
      note,
    })

    return NextResponse.json(result, { status: 200 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to record COD collection" },
      { status: 400 }
    )
  }
}
