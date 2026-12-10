import type { CouponConfig } from "./pricing"
import { getCouponAutomatedStatus, isCouponExpired } from "./pricing"

export type CouponStatus = "available" | "used" | "expired"

export type CouponRedemption = {
  id?: string
  couponId?: string
  code: string
  orderId: string
  redeemedAt: string
  discountAmount?: number
  orderTotal?: number
}

export type CouponListing = {
  coupon: CouponConfig
  status: CouponStatus
  redeemedAt: string | null
  expiresAt: string | null
  startDate: string | null
  usedByCustomerCount: number
  remainingForCustomer: number | null
  redemptions: CouponRedemption[]
}

export function normalizeCouponCode(code?: string | null): string {
  return String(code || "").trim().toUpperCase()
}

/**
 * Classifies each coupon for a customer's "My Coupon Code" view:
 * - Redeemed coupons always appear in "Used" (latest redemption info included).
 * - If perCustomerLimit > usedByCustomerCount AND the coupon is still ACTIVE, it also remains "Available".
 * - Expired coupons not fully exhausted into "Used" move automatically to "Expired".
 * - Inactive, Scheduled, or globally Usage-Limit-Reached coupons are hidden from "Available".
 */
export function buildCouponListings({
  coupons,
  redemptions = [],
  now = new Date(),
}: {
  coupons: CouponConfig[] | null | undefined
  redemptions?: CouponRedemption[]
  now?: Date
}): CouponListing[] {
  const redemptionsByCode = new Map<string, CouponRedemption[]>()
  for (const redemption of redemptions) {
    const code = normalizeCouponCode(redemption.code)
    if (!code) continue
    const list = redemptionsByCode.get(code) || []
    list.push(redemption)
    redemptionsByCode.set(code, list)
  }

  for (const [code, list] of redemptionsByCode.entries()) {
    list.sort(
      (a, b) =>
        new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime()
    )
    redemptionsByCode.set(code, list)
  }

  const listings: CouponListing[] = []
  for (const coupon of coupons || []) {
    const code = normalizeCouponCode(coupon.code)
    if (!code) continue

    const customerRedemptions = redemptionsByCode.get(code) || []
    const usedByCustomerCount = customerRedemptions.length
    const perCustomerLimit = Math.max(1, Number(coupon.perCustomerLimit || 1))
    const remainingForCustomer = Math.max(0, perCustomerLimit - usedByCustomerCount)
    const automatedStatus = getCouponAutomatedStatus(coupon, now)

    if (usedByCustomerCount > 0) {
      listings.push({
        coupon,
        status: "used",
        redeemedAt: customerRedemptions[0]?.redeemedAt || null,
        expiresAt: coupon.expiresAt || null,
        startDate: coupon.startDate || null,
        usedByCustomerCount,
        remainingForCustomer,
        redemptions: customerRedemptions,
      })

      // If multi-use per customer and still active, also keep it available to apply
      if (automatedStatus === "ACTIVE" && remainingForCustomer > 0) {
        listings.push({
          coupon,
          status: "available",
          redeemedAt: customerRedemptions[0]?.redeemedAt || null,
          expiresAt: coupon.expiresAt || null,
          startDate: coupon.startDate || null,
          usedByCustomerCount,
          remainingForCustomer,
          redemptions: customerRedemptions,
        })
      }
      continue
    }

    if (isCouponExpired(coupon.expiresAt, now)) {
      listings.push({
        coupon,
        status: "expired",
        redeemedAt: null,
        expiresAt: coupon.expiresAt || null,
        startDate: coupon.startDate || null,
        usedByCustomerCount: 0,
        remainingForCustomer,
        redemptions: [],
      })
      continue
    }

    if (automatedStatus !== "ACTIVE") {
      continue
    }

    listings.push({
      coupon,
      status: "available",
      redeemedAt: null,
      expiresAt: coupon.expiresAt || null,
      startDate: coupon.startDate || null,
      usedByCustomerCount: 0,
      remainingForCustomer,
      redemptions: [],
    })
  }

  return listings
}

export function getCouponOfferLabel(coupon: CouponConfig): string {
  return coupon.type === "FLAT"
    ? `₹${coupon.value.toLocaleString()} OFF`
    : `${coupon.value}% OFF`
}

export function getCouponMinOrderLabel(coupon: CouponConfig): string {
  const min = Number(coupon.minOrderAmount || 0)
  return min > 0 ? `Min. purchase ₹${min.toLocaleString()}` : "No minimum purchase"
}

export function getCouponMaxDiscountLabel(coupon: CouponConfig): string | null {
  const max = Number(coupon.maxDiscount || 0)
  if (coupon.type === "PERCENT" && max > 0) {
    return `Up to ₹${max.toLocaleString()} OFF`
  }
  return null
}

export function formatCouponDate(value?: string | null): string {
  const raw = String(value || "").trim()
  if (!raw) return ""
  let parsed: Date
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split("-").map(Number)
    parsed = new Date(year, (month || 1) - 1, day || 1)
  } else {
    parsed = new Date(raw)
  }
  if (!Number.isFinite(parsed.getTime())) return ""
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}
