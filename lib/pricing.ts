export type PinCodeDeliveryRule = {
  pinCode: string
  region?: string
  fee: number
  available: boolean
  allowFreeDelivery: boolean
  estimatedDays?: string
}

export type CouponConfig = {
  code: string
  type: "PERCENT" | "FLAT"
  value: number
  maxDiscount?: number
  minOrderAmount?: number
  active: boolean
  description?: string
}

export type RefundPolicyConfig = {
  codAdvanceRefundable: boolean
  fullRefundWindowHours: number
  cancellationFeePercent: number
  policyNote: string
}

export type PaymentAndChargeSettings = {
  deliveryEnabled: boolean
  standardDeliveryFee: number
  freeDeliveryThreshold: number
  defaultEstimatedDelivery: string
  pinCodeRules: PinCodeDeliveryRule[]

  platformFeeEnabled: boolean
  platformFee: number

  packagingFeeEnabled: boolean
  packagingFee: number

  codEnabled: boolean
  codAdvancePercentage: number
  codMinOrderAmount: number
  codMaxOrderAmount: number
  allowPartialCodCollection: boolean

  prepaidEnabled: boolean
  prepaidAdvancePercentage: number

  paytmEnabled: boolean
  manualUpiFallbackEnabled: boolean

  coupons: CouponConfig[]
  refundPolicy: RefundPolicyConfig
  updatedAt: string
}

export const DEFAULT_PAYMENT_CHARGE_SETTINGS: PaymentAndChargeSettings = {
  deliveryEnabled: true,
  standardDeliveryFee: 49,
  freeDeliveryThreshold: 999,
  defaultEstimatedDelivery: "2-4 business days",
  pinCodeRules: [
    {
      pinCode: "757036",
      region: "Bahanada / Khunta, Mayurbhanj",
      fee: 30,
      available: true,
      allowFreeDelivery: true,
      estimatedDays: "1-2 business days",
    },
    {
      pinCode: "757001",
      region: "Baripada, Mayurbhanj",
      fee: 40,
      available: true,
      allowFreeDelivery: true,
      estimatedDays: "1-2 business days",
    },
  ],

  platformFeeEnabled: true,
  platformFee: 5,

  packagingFeeEnabled: true,
  packagingFee: 10,

  codEnabled: true,
  codAdvancePercentage: 20,
  codMinOrderAmount: 0,
  codMaxOrderAmount: 0, // 0 = no upper limit
  allowPartialCodCollection: false,

  prepaidEnabled: true,
  prepaidAdvancePercentage: 100,

  paytmEnabled: true,
  manualUpiFallbackEnabled: true,

  coupons: [
    {
      code: "KHERWAL50",
      type: "FLAT",
      value: 50,
      minOrderAmount: 299,
      active: true,
      description: "Flat ₹50 off on orders ₹299+",
    },
    {
      code: "SAVE10",
      type: "PERCENT",
      value: 10,
      maxDiscount: 150,
      minOrderAmount: 499,
      active: true,
      description: "10% off up to ₹150 on orders ₹499+",
    },
  ],

  refundPolicy: {
    codAdvanceRefundable: true,
    fullRefundWindowHours: 24,
    cancellationFeePercent: 0,
    policyNote:
      "Advance COD payments and prepaid amounts are eligible for refund upon valid cancellation prior to dispatch.",
  },

  updatedAt: "2026-01-01T00:00:00.000Z",
}

export type PricableItemInput = {
  slug: string
  name: string
  price: number
  sellingPrice?: number
  qty: number
}

export type OrderPriceBreakdown = {
  totalProductPrice: number
  productDiscount: number
  subtotalAfterProductDiscount: number
  couponDiscount: number
  appliedCouponCode: string | null
  couponMessage: string | null
  subtotalAfterDiscount: number
  deliveryCharge: number
  freeDeliveryApplied: boolean
  freeDeliveryThreshold: number
  amountForFreeDelivery: number
  estimatedDelivery: string
  deliveryAvailable: boolean
  deliveryUnavailableReason: string | null
  platformFee: number
  packagingFee: number
  finalTotal: number
  finalTotalPaise: number
  totalSavings: number

  paymentMode: "ONLINE" | "COD"
  advancePercentage: number
  advanceAmount: number
  advanceAmountPaise: number
  remainingCodAmount: number
  remainingCodAmountPaise: number

  codEligible: boolean
  codIneligibleReason: string | null
  prepaidEligible: boolean
}

export function toPaise(rupees: number): number {
  const n = Number(rupees)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.round(n * 100)
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise / 100)
}

export function calculateOrderBreakdown({
  items,
  couponCode,
  pinCode,
  paymentMode,
  settings = DEFAULT_PAYMENT_CHARGE_SETTINGS,
}: {
  items: PricableItemInput[]
  couponCode?: string | null
  pinCode?: string | null
  paymentMode: "ONLINE" | "COD"
  settings?: PaymentAndChargeSettings
}): OrderPriceBreakdown {
  let totalProductPricePaise = 0
  let subtotalAfterProductDiscountPaise = 0

  for (const item of items) {
    const qty = Math.max(0, Math.floor(Number(item.qty) || 0))
    if (qty === 0) continue

    const mrpPaise = toPaise(item.price)
    const effectiveSell =
      item.sellingPrice !== undefined &&
      item.sellingPrice !== null &&
      item.sellingPrice > 0 &&
      item.sellingPrice <= item.price
        ? item.sellingPrice
        : item.price
    const sellPaise = toPaise(effectiveSell)

    totalProductPricePaise += mrpPaise * qty
    subtotalAfterProductDiscountPaise += sellPaise * qty
  }

  const productDiscountPaise = Math.max(
    0,
    totalProductPricePaise - subtotalAfterProductDiscountPaise
  )

  // Coupon discount calculation
  let couponDiscountPaise = 0
  let appliedCouponCode: string | null = null
  let couponMessage: string | null = null

  const normalizedCoupon = couponCode?.trim().toUpperCase() || ""
  if (normalizedCoupon) {
    const matched = (settings.coupons || []).find(
      (c) => c.active && c.code.toUpperCase() === normalizedCoupon
    )
    if (!matched) {
      couponMessage = `Coupon "${normalizedCoupon}" is invalid or expired.`
    } else {
      const minPaise = toPaise(matched.minOrderAmount || 0)
      if (subtotalAfterProductDiscountPaise < minPaise) {
        couponMessage = `Minimum order ₹${matched.minOrderAmount} required for ${matched.code}.`
      } else {
        if (matched.type === "FLAT") {
          couponDiscountPaise = toPaise(matched.value)
        } else {
          couponDiscountPaise = Math.round(
            (subtotalAfterProductDiscountPaise * matched.value) / 100
          )
          if (matched.maxDiscount && matched.maxDiscount > 0) {
            couponDiscountPaise = Math.min(
              couponDiscountPaise,
              toPaise(matched.maxDiscount)
            )
          }
        }
        couponDiscountPaise = Math.min(
          couponDiscountPaise,
          subtotalAfterProductDiscountPaise
        )
        appliedCouponCode = matched.code
        couponMessage = `Coupon ${matched.code} applied (-₹${paiseToRupees(
          couponDiscountPaise
        ).toLocaleString()})`
      }
    }
  }

  const subtotalAfterDiscountPaise = Math.max(
    0,
    subtotalAfterProductDiscountPaise - couponDiscountPaise
  )

  // Delivery charges (with PIN-code rules & free-delivery threshold)
  const cleanPin = (pinCode || "").trim()
  const pinRule = cleanPin
    ? (settings.pinCodeRules || []).find((r) => r.pinCode.trim() === cleanPin)
    : undefined

  let deliveryAvailable = true
  let deliveryUnavailableReason: string | null = null
  let estimatedDelivery = settings.defaultEstimatedDelivery || "2-4 business days"

  if (pinRule) {
    if (!pinRule.available) {
      deliveryAvailable = false
      deliveryUnavailableReason = `Delivery is currently unavailable for PIN ${cleanPin}${
        pinRule.region ? ` (${pinRule.region})` : ""
      }.`
    }
    if (pinRule.estimatedDays) {
      estimatedDelivery = pinRule.estimatedDays
    }
  }

  const thresholdPaise = toPaise(settings.freeDeliveryThreshold)
  const baseDeliveryFeePaise = settings.deliveryEnabled
    ? toPaise(pinRule ? pinRule.fee : settings.standardDeliveryFee)
    : 0
  const allowFreeForPin = pinRule ? pinRule.allowFreeDelivery : true
  const eligibleForFreeDelivery =
    settings.deliveryEnabled &&
    settings.freeDeliveryThreshold > 0 &&
    allowFreeForPin &&
    subtotalAfterDiscountPaise >= thresholdPaise

  const deliveryChargePaise =
    !settings.deliveryEnabled || subtotalAfterDiscountPaise === 0
      ? 0
      : eligibleForFreeDelivery
      ? 0
      : baseDeliveryFeePaise

  const deliverySavingsPaise = eligibleForFreeDelivery ? baseDeliveryFeePaise : 0
  const amountForFreeDeliveryPaise =
    settings.deliveryEnabled &&
    allowFreeForPin &&
    settings.freeDeliveryThreshold > 0 &&
    subtotalAfterDiscountPaise < thresholdPaise
      ? thresholdPaise - subtotalAfterDiscountPaise
      : 0

  // Platform & Packaging fees (once per order, never per product)
  const hasItems = subtotalAfterProductDiscountPaise > 0
  const platformFeePaise =
    hasItems && settings.platformFeeEnabled ? toPaise(settings.platformFee) : 0
  const packagingFeePaise =
    hasItems && settings.packagingFeeEnabled ? toPaise(settings.packagingFee) : 0

  const finalTotalPaise =
    subtotalAfterDiscountPaise +
    deliveryChargePaise +
    platformFeePaise +
    packagingFeePaise

  const finalTotal = paiseToRupees(finalTotalPaise)

  // COD & Prepaid eligibility
  let codEligible = settings.codEnabled
  let codIneligibleReason: string | null = settings.codEnabled
    ? null
    : "Cash on Delivery is currently disabled by store."

  if (codEligible && settings.codMinOrderAmount > 0 && finalTotal < settings.codMinOrderAmount) {
    codEligible = false
    codIneligibleReason = `COD requires a minimum order of ₹${settings.codMinOrderAmount.toLocaleString()}.`
  }
  if (codEligible && settings.codMaxOrderAmount > 0 && finalTotal > settings.codMaxOrderAmount) {
    codEligible = false
    codIneligibleReason = `COD is available only up to ₹${settings.codMaxOrderAmount.toLocaleString()}.`
  }

  const prepaidEligible = settings.prepaidEnabled

  // Advance & Remaining COD calculations (integer paise -> rounded whole rupee advance + exact remainder)
  const rawAdvancePct =
    paymentMode === "COD"
      ? Math.min(100, Math.max(1, settings.codAdvancePercentage))
      : Math.min(100, Math.max(1, settings.prepaidAdvancePercentage || 100))

  const advanceAmount =
    paymentMode === "COD"
      ? Math.min(finalTotal, Math.round((finalTotal * rawAdvancePct) / 100))
      : finalTotal

  const remainingCodAmount =
    paymentMode === "COD" ? Math.max(0, finalTotal - advanceAmount) : 0

  const advanceAmountPaise = toPaise(advanceAmount)
  const remainingCodAmountPaise = Math.max(0, finalTotalPaise - advanceAmountPaise)

  const totalSavingsPaise =
    productDiscountPaise + couponDiscountPaise + deliverySavingsPaise

  return {
    totalProductPrice: paiseToRupees(totalProductPricePaise),
    productDiscount: paiseToRupees(productDiscountPaise),
    subtotalAfterProductDiscount: paiseToRupees(subtotalAfterProductDiscountPaise),
    couponDiscount: paiseToRupees(couponDiscountPaise),
    appliedCouponCode,
    couponMessage,
    subtotalAfterDiscount: paiseToRupees(subtotalAfterDiscountPaise),
    deliveryCharge: paiseToRupees(deliveryChargePaise),
    freeDeliveryApplied: eligibleForFreeDelivery && baseDeliveryFeePaise > 0,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
    amountForFreeDelivery: paiseToRupees(amountForFreeDeliveryPaise),
    estimatedDelivery,
    deliveryAvailable,
    deliveryUnavailableReason,
    platformFee: paiseToRupees(platformFeePaise),
    packagingFee: paiseToRupees(packagingFeePaise),
    finalTotal,
    finalTotalPaise,
    totalSavings: paiseToRupees(totalSavingsPaise),

    paymentMode,
    advancePercentage: rawAdvancePct,
    advanceAmount,
    advanceAmountPaise,
    remainingCodAmount,
    remainingCodAmountPaise,

    codEligible,
    codIneligibleReason,
    prepaidEligible,
  }
}

export function calculateEligibleRefund({
  paidAmount,
  createdAt,
  policy,
}: {
  paidAmount: number
  createdAt: string
  policy: RefundPolicyConfig
}): { eligible: boolean; refundAmount: number; feeDeducted: number; reason: string } {
  const paidPaise = toPaise(paidAmount)
  if (paidPaise <= 0) {
    return {
      eligible: false,
      refundAmount: 0,
      feeDeducted: 0,
      reason: "No online/advance amount was paid for this order.",
    }
  }

  const elapsedHours = Math.max(
    0,
    (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60)
  )
  const withinFullWindow = elapsedHours <= (policy.fullRefundWindowHours || 24)
  const feePct = withinFullWindow ? 0 : Math.min(100, Math.max(0, policy.cancellationFeePercent || 0))
  const feePaise = Math.round((paidPaise * feePct) / 100)
  const refundPaise = Math.max(0, paidPaise - feePaise)

  return {
    eligible: refundPaise > 0,
    refundAmount: paiseToRupees(refundPaise),
    feeDeducted: paiseToRupees(feePaise),
    reason: withinFullWindow
      ? `Full refund eligible within ${policy.fullRefundWindowHours}h cancellation window.`
      : feePct > 0
      ? `${feePct}% cancellation fee applied per policy.`
      : "Eligible for full refund per store cancellation policy.",
  }
}
