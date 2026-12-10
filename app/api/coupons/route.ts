import { NextRequest, NextResponse } from "next/server"
import { requireAdminRequest } from "@/lib/server/adminGuard"
import {
  getPaymentChargeSettings,
  updatePaymentChargeSettings,
} from "@/lib/server/commerceStore"
import {
  adminDeleteOnlineCouponInSupabase,
  adminToggleOnlineCouponInSupabase,
  adminUpsertOnlineCouponInSupabase,
  fetchOnlineCouponsFromSupabase,
} from "@/lib/server/couponStore"
import type { CouponConfig } from "@/lib/pricing"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  try {
    const sb = await fetchOnlineCouponsFromSupabase()
    if (sb.ok) {
      return NextResponse.json(
        { coupons: sb.coupons },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      )
    }
    const settings = await getPaymentChargeSettings()
    return NextResponse.json(
      { coupons: settings.coupons || [] },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    )
  } catch (err: any) {
    return NextResponse.json(
      { coupons: [], error: err?.message || "Failed to load coupons" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    )
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdminRequest(req)
  if (denied) return denied

  try {
    const adminEmail = req.headers.get("x-admin-email") || ""
    const body = (await req.json()) as Partial<CouponConfig> & { code: string }
    const sbRes = await adminUpsertOnlineCouponInSupabase(adminEmail, body)
    if (!sbRes.ok) {
      return NextResponse.json({ error: sbRes.error }, { status: 400 })
    }
    const refreshed = await fetchOnlineCouponsFromSupabase()
    const coupons = refreshed.ok ? refreshed.coupons : sbRes.coupon ? [sbRes.coupon] : []
    if (refreshed.ok) {
      await updatePaymentChargeSettings({ coupons })
    }
    return NextResponse.json({ coupon: sbRes.coupon, coupons }, { status: 200 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save coupon" },
      { status: 400 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  const denied = requireAdminRequest(req)
  if (denied) return denied

  try {
    const adminEmail = req.headers.get("x-admin-email") || ""
    const body = (await req.json()) as { id?: string; code?: string; active: boolean }
    const idOrCode = body.id || body.code || ""
    if (!idOrCode) {
      return NextResponse.json({ error: "Coupon ID or code is required." }, { status: 400 })
    }
    const sbRes = await adminToggleOnlineCouponInSupabase(
      adminEmail,
      idOrCode,
      Boolean(body.active)
    )
    if (!sbRes.ok) {
      return NextResponse.json({ error: sbRes.error }, { status: 400 })
    }
    const refreshed = await fetchOnlineCouponsFromSupabase()
    if (refreshed.ok) {
      await updatePaymentChargeSettings({ coupons: refreshed.coupons })
    }
    return NextResponse.json(
      { coupon: sbRes.coupon, coupons: refreshed.ok ? refreshed.coupons : [] },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to toggle coupon" },
      { status: 400 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requireAdminRequest(req)
  if (denied) return denied

  try {
    const adminEmail = req.headers.get("x-admin-email") || ""
    const idOrCode =
      req.nextUrl.searchParams.get("id") ||
      req.nextUrl.searchParams.get("code") ||
      ""
    if (!idOrCode) {
      return NextResponse.json({ error: "Coupon ID or code is required." }, { status: 400 })
    }
    const sbRes = await adminDeleteOnlineCouponInSupabase(adminEmail, idOrCode)
    if (!sbRes.ok) {
      return NextResponse.json({ error: sbRes.error }, { status: 400 })
    }
    const refreshed = await fetchOnlineCouponsFromSupabase()
    if (refreshed.ok) {
      await updatePaymentChargeSettings({ coupons: refreshed.coupons })
    }
    return NextResponse.json(
      { deleted: true, coupons: refreshed.ok ? refreshed.coupons : [] },
      { status: 200 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete coupon" },
      { status: 400 }
    )
  }
}
