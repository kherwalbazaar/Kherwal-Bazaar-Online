"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  ShoppingBag,
  Sparkles,
  Ticket,
  XCircle,
} from "lucide-react"
import { useApp } from "@/components/AppProvider"
import {
  buildCouponListings,
  formatCouponDate,
  getCouponOfferLabel,
  type CouponListing,
  type CouponRedemption,
  type CouponStatus,
} from "@/lib/coupons"

const TABS: Array<{ id: CouponStatus; label: string }> = [
  { id: "available", label: "Available" },
  { id: "used", label: "Used" },
  { id: "expired", label: "Expired" },
]

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to the legacy copy path.
    }
  }

  if (typeof document === "undefined") return false

  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.setAttribute("readonly", "")
  textarea.style.position = "fixed"
  textarea.style.top = "-9999px"
  textarea.style.left = "-9999px"
  document.body.appendChild(textarea)
  textarea.select()
  textarea.setSelectionRange(0, textarea.value.length)

  try {
    const copied = document.execCommand("copy")
    document.body.removeChild(textarea)
    return copied
  } catch {
    document.body.removeChild(textarea)
    return false
  }
}

function couponCodeKey(code?: string | null): string {
  return String(code || "").trim().toUpperCase()
}

function getCouponSavingsEstimate(coupon: CouponListing["coupon"]): number {
  const value = Number(coupon.value || 0)
  if (!Number.isFinite(value) || value <= 0) return 0
  if (coupon.type === "FLAT") return value

  const minOrder = Number(coupon.minOrderAmount || 0)
  const purchaseBase = minOrder > 0 ? minOrder : 1000
  const percentSavings = (value / 100) * purchaseBase
  const maxDiscount = Number(coupon.maxDiscount || 0)
  return maxDiscount > 0 ? Math.min(percentSavings, maxDiscount) : percentSavings
}

function CouponCard({
  listing,
  copied,
  isBestOffer,
  onCopy,
}: {
  listing: CouponListing
  copied: boolean
  isBestOffer: boolean
  onCopy: (code: string) => void
}) {
  const { coupon, status, redeemedAt, expiresAt } = listing
  const isPercent = coupon.type === "PERCENT"
  const value = Number(coupon.value || 0)
  const minOrder = Number(coupon.minOrderAmount || 0)
  const maxDiscount = Number(coupon.maxDiscount || 0)
  const offerLabel = getCouponOfferLabel(coupon)
  const primaryValue = isPercent
    ? value.toLocaleString("en-IN")
    : `₹${value.toLocaleString("en-IN")}`
  const expiryLabel = formatCouponDate(expiresAt)
  const redeemedLabel = formatCouponDate(redeemedAt)
  const latestOrderId = listing.redemptions[0]?.orderId
  const normalizedDescription = String(coupon.description || "").trim()
  const generatedSummary = `Get ${offerLabel} on ${
    minOrder > 0 ? `orders above ₹${minOrder.toLocaleString("en-IN")}` : "your order"
  }`
  const compactCopy = (text: string) =>
    text.toLowerCase().replace(/[^a-z0-9]/g, "")
  const showDescription =
    normalizedDescription.length > 0 &&
    compactCopy(normalizedDescription) !== compactCopy(generatedSummary)

  const isAvailable = status === "available"

  const panelClass =
    status === "available"
      ? "from-pink-500 via-rose-500 to-fuchsia-600"
      : status === "used"
        ? "from-[#173B65] via-[#1E4E80] to-[#0F2A4A]"
        : "from-slate-400 via-slate-500 to-slate-600"

  const cardBorderClass =
    status === "available"
      ? "border-pink-100"
      : status === "used"
        ? "border-blue-100"
        : "border-slate-200"

  const dashedBorderClass =
    status === "available"
      ? "border-pink-300/90"
      : status === "used"
        ? "border-blue-200"
        : "border-slate-300"

  const StatusIcon =
    status === "available" ? Sparkles : status === "used" ? CheckCircle2 : XCircle
  const statusLabel =
    status === "available" ? "Active" : status === "used" ? "Used" : "Expired"
  const statusTextClass =
    status === "available"
      ? "text-emerald-600"
      : status === "used"
        ? "text-[#173B65]"
        : "text-rose-600"
  const statusBadgeClass =
    status === "available"
      ? "bg-emerald-500"
      : status === "used"
        ? "bg-[#173B65]"
        : "bg-rose-500"

  const dateLabel =
    status === "used"
      ? "Redeemed On:"
      : status === "expired"
        ? "Expired On:"
        : "Expiry Date:"
  const dateValue = status === "used" ? redeemedLabel : expiryLabel
  const dateToneClass =
    status === "available"
      ? "text-rose-600"
      : status === "used"
        ? "text-[#173B65]"
        : "text-rose-600"

  const tagline =
    status === "available"
      ? "Shop More, Save More!"
      : status === "used"
        ? "Thanks for shopping with us!"
        : "This offer has ended."

  const canCopy = status !== "expired"

  return (
    <article className="relative w-full">
      {isBestOffer && isAvailable && (
        <div className="absolute -top-3.5 left-4 z-20 flex -rotate-6 items-center gap-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-fuchsia-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-md">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Best Offer</span>
        </div>
      )}

      <div
        className={`relative rounded-3xl border bg-white p-2 shadow-lg transition hover:shadow-xl sm:p-4 ${cardBorderClass}`}
      >
        <div className={`rounded-2xl border-2 border-dashed p-2 sm:p-4 ${dashedBorderClass}`}>
          <div className="flex flex-row items-stretch gap-2.5 sm:gap-5">
            <div
              className={`coupon-scallop-right relative flex w-[88px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br p-2.5 text-center text-white shadow-inner sm:w-36 sm:p-5 md:w-44 lg:w-48 ${panelClass}`}
            >
              <div className="pointer-events-none absolute -left-8 -top-8 h-20 w-20 rounded-full bg-white/15 blur-xl sm:h-28 sm:w-28" />

              <div className="relative z-10 flex items-start font-black leading-none">
                <span
                  className={`tracking-tight ${
                    primaryValue.length > 3
                      ? "text-2xl sm:text-4xl"
                      : "text-3xl sm:text-6xl"
                  }`}
                >
                  {primaryValue}
                </span>
                {isPercent && (
                  <span className="ml-0.5 mt-0.5 text-base sm:mt-1 sm:text-3xl">
                    %
                  </span>
                )}
              </div>

              <div className="relative z-10 mt-1 text-xl font-black tracking-wide text-yellow-300 drop-shadow-sm sm:text-4xl">
                OFF
              </div>

              <div className="relative z-10 mt-1.5 flex flex-col items-center sm:mt-2">
                <span className="block h-1 w-10 -rotate-3 rounded-full bg-yellow-300 sm:w-16" />
                <div className="mt-1.5 flex items-center gap-1.5 text-white sm:mt-2">
                  <span className="hidden flex-col gap-1 sm:flex">
                    <span className="h-0.5 w-3 rounded bg-white/80" />
                    <span className="h-0.5 w-4 rounded bg-white/80" />
                  </span>
                  <ShoppingBag
                    className="h-5 w-5 sm:h-7 sm:w-7"
                    strokeWidth={1.8}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between py-0.5 sm:py-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <div className="relative inline-flex shrink-0 items-center justify-center self-start rounded-xl bg-sky-100/90 px-2.5 py-1.5 sm:rounded-2xl sm:px-5 sm:py-2.5">
                  <span className="mr-2.5 hidden flex-col gap-1.5 sm:flex">
                    <span className="h-0.5 w-3 -rotate-12 rounded bg-sky-400" />
                    <span className="h-0.5 w-3 rotate-12 rounded bg-sky-400" />
                  </span>
                  <span className="select-all text-base font-black tracking-wide text-blue-950 sm:text-2xl sm:tracking-wider">
                    {coupon.code}
                  </span>
                  <span className="ml-2.5 hidden flex-col gap-1.5 sm:flex">
                    <span className="h-0.5 w-3 rotate-12 rounded bg-blue-500" />
                    <span className="h-0.5 w-3 -rotate-12 rounded bg-blue-500" />
                  </span>
                </div>

                <div className="text-slate-800">
                  <p className="text-xs font-semibold leading-snug sm:text-lg">
                    Get{" "}
                    <span className="font-extrabold italic text-slate-900">
                      {offerLabel}
                    </span>{" "}
                    {minOrder > 0 ? "on orders above" : "on your order"}
                  </p>
                  {minOrder > 0 && (
                    <p className="text-[11px] font-bold text-slate-800 sm:text-base">
                      <span className="text-base font-black text-rose-600 sm:text-2xl">
                        ₹{minOrder.toLocaleString("en-IN")}
                      </span>
                      {isPercent && maxDiscount > 0 && (
                        <span className="ml-1 font-semibold text-slate-700">
                          (Max ₹{maxDiscount.toLocaleString("en-IN")} OFF)
                        </span>
                      )}
                    </p>
                  )}
                  {minOrder <= 0 && isPercent && maxDiscount > 0 && (
                    <p className="text-[11px] font-semibold text-slate-700 sm:text-base">
                      (Max ₹{maxDiscount.toLocaleString("en-IN")} OFF)
                    </p>
                  )}
                  {showDescription && (
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500 sm:text-xs">
                      {normalizedDescription}
                    </p>
                  )}
                </div>
              </div>

              <hr className="my-2 border-slate-200 sm:my-3" />

              <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600 sm:h-8 sm:w-8">
                    <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <div className="leading-tight">
                    <div className="text-[10px] font-medium text-slate-500 sm:text-xs">
                      {dateLabel}
                    </div>
                    <div className={`text-xs font-bold sm:text-base ${dateToneClass}`}>
                      {dateValue || "No expiry"}
                    </div>
                  </div>
                </div>

                {status === "used" && latestOrderId && (
                  <span className="rounded-full bg-[#EEF3F8] px-2.5 py-1 text-[10px] font-semibold text-[#173B65]">
                    Order #{latestOrderId}
                  </span>
                )}

                {isAvailable &&
                  Number(coupon.perCustomerLimit || 1) > 1 &&
                  listing.remainingForCustomer != null && (
                    <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[10px] font-semibold text-[#92400E]">
                      {listing.remainingForCustomer} of {coupon.perCustomerLimit} uses
                      left
                    </span>
                  )}

                <div className="hidden h-7 w-px bg-slate-200 sm:block" />

                <div
                  className={`flex items-center gap-1.5 text-xs font-bold sm:text-base ${statusTextClass}`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-xs text-white sm:h-6 sm:w-6 ${statusBadgeClass}`}
                  >
                    <StatusIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </span>
                  <span>{statusLabel}</span>
                </div>
              </div>

              <div className="mt-3 flex flex-col items-stretch justify-between gap-2 sm:mt-4 sm:flex-row sm:items-center sm:gap-3">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2 sm:gap-2.5 sm:px-4 sm:py-2.5">
                  <Gift className="h-4 w-4 shrink-0 text-sky-600 sm:h-5 sm:w-5" />
                  <span className="text-xs font-extrabold italic text-slate-900 sm:text-base">
                    {tagline}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onCopy(coupon.code)}
                  disabled={!canCopy}
                  aria-label={`Copy coupon code ${coupon.code}`}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-md transition active:scale-[0.98] sm:px-5 sm:py-3 sm:text-base ${
                    canCopy
                      ? copied
                        ? "bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-700"
                        : "bg-gradient-to-r from-blue-600 to-blue-700 shadow-blue-600/25 hover:from-blue-700 hover:to-blue-800"
                      : "cursor-not-allowed bg-slate-300 text-slate-600 shadow-none"
                  }`}
                >
                  {copied ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <Copy className="h-5 w-5" />
                  )}
                  <span>{copied ? "Copied!" : canCopy ? "Copy Code" : "Expired"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function EmptyState({
  tab,
  isAuthenticated,
  onSignIn,
}: {
  tab: CouponStatus
  isAuthenticated: boolean
  onSignIn: () => void
}) {
  const needsSignIn = tab === "used" && !isAuthenticated

  const content = needsSignIn
    ? {
        icon: Clock,
        title: "Sign in to see your used coupons",
        description:
          "Coupons you redeem on successful orders will appear here with their redemption date.",
      }
    : tab === "available"
      ? {
          icon: Ticket,
          title: "No coupons available right now",
          description:
            "New offers are added regularly. Check back soon to grab a fresh discount.",
        }
      : tab === "used"
        ? {
            icon: CheckCircle2,
            title: "You haven't used any coupons yet",
            description:
              "Apply a coupon code at checkout to save on your next order. Your redeemed coupons will be tracked here.",
          }
        : {
            icon: XCircle,
            title: "No expired coupons",
            description:
              "You're all caught up. Expired offers will show up here when they pass their expiry date.",
          }

  const Icon = content.icon

  return (
    <div className="rounded-3xl border border-dashed border-[#D7DEE7] bg-white px-6 py-10 text-center shadow-sm">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#EEF3F8] via-white to-[#FCE7F3] shadow-inner">
        <Icon className="h-7 w-7 text-[#173B65]" />
      </div>
      <h3 className="mt-4 text-base font-bold text-[#252B35]">
        {content.title}
      </h3>
      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B7280]">
        {content.description}
      </p>

      {needsSignIn ? (
        <button
          type="button"
          onClick={onSignIn}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#173B65] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#122E50]"
        >
          Sign In
        </button>
      ) : (
        <Link
          href="/bazaar"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#173B65] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#122E50]"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Browse Products
        </Link>
      )}
    </div>
  )
}

export default function CouponsPage() {
  const {
    paymentSettings,
    refreshPaymentSettings,
    profile,
    authSession,
    isAuthenticated,
    hydrated,
    setAuthDialogOpen,
  } = useApp()

  const [activeTab, setActiveTab] = useState<CouponStatus>("available")
  const [redemptions, setRedemptions] = useState<CouponRedemption[]>([])
  const [usageLoading, setUsageLoading] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const identity = useMemo(() => {
    const phone = String(profile.phone || authSession?.phone || "").trim()
    const digits = phone.replace(/\D/g, "")
    const phone10 = digits.length >= 10 ? digits.slice(-10) : digits
    const uid = String(profile.uid || authSession?.uid || "").trim()
    const email = String(profile.email || authSession?.email || "").trim()
    const emailKey = email
      ? email.toLowerCase().replace(/[.#$\[\]/]/g, "_").slice(0, 120)
      : ""
    const key = phone10 || uid || emailKey
    return { phone, phone10, uid, email, key }
  }, [profile.phone, profile.uid, profile.email, authSession])

  useEffect(() => {
    void refreshPaymentSettings()
  }, [refreshPaymentSettings])

  useEffect(() => {
    let cancelled = false

    const loadUsage = () => {
      if (!hydrated || !isAuthenticated) {
        setRedemptions([])
        setUsageLoading(false)
        return
      }

      const params = new URLSearchParams()
      if (identity.key) params.set("key", identity.key)
      if (identity.uid) params.set("uid", identity.uid)
      if (identity.phone) params.set("phone", identity.phone)
      if (identity.email) params.set("email", identity.email)

      if (!params.toString()) {
        setRedemptions([])
        setUsageLoading(false)
        return
      }

      setUsageLoading(true)
      fetch(`/api/coupons/usage?${params.toString()}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (cancelled) return
          setRedemptions(Array.isArray(json?.usage) ? json.usage : [])
        })
        .catch(() => {
          if (!cancelled) setRedemptions([])
        })
        .finally(() => {
          if (!cancelled) setUsageLoading(false)
        })
    }

    loadUsage()
    const onFocus = () => loadUsage()
    window.addEventListener("focus", onFocus)

    return () => {
      cancelled = true
      window.removeEventListener("focus", onFocus)
    }
  }, [
    hydrated,
    isAuthenticated,
    identity.key,
    identity.uid,
    identity.phone,
    identity.email,
    paymentSettings.coupons,
  ])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const listings = useMemo(
    () =>
      buildCouponListings({
        coupons: paymentSettings.coupons,
        redemptions,
        now,
      }),
    [paymentSettings.coupons, redemptions, now]
  )

  const counts = useMemo(() => {
    return listings.reduce(
      (acc, listing) => {
        acc[listing.status] += 1
        return acc
      },
      { available: 0, used: 0, expired: 0 } as Record<CouponStatus, number>
    )
  }, [listings])

  const visibleListings = useMemo(() => {
    const filtered = listings.filter((listing) => listing.status === activeTab)
    if (activeTab !== "available") return filtered
    return [...filtered].sort(
      (a, b) =>
        getCouponSavingsEstimate(b.coupon) - getCouponSavingsEstimate(a.coupon)
    )
  }, [listings, activeTab])

  const bestOfferCode = useMemo(() => {
    let best: CouponListing | null = null
    let bestEstimate = -1

    for (const listing of listings) {
      if (listing.status !== "available") continue
      const estimate = getCouponSavingsEstimate(listing.coupon)
      if (estimate > bestEstimate) {
        best = listing
        bestEstimate = estimate
      }
    }

    return best ? couponCodeKey(best.coupon.code) : null
  }, [listings])

  const handleCopy = async (code: string) => {
    const copied = await copyToClipboard(code)
    if (!copied) {
      setToast("Could not copy. Please copy the code manually.")
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      toastTimerRef.current = setTimeout(() => setToast(null), 2400)
      return
    }

    setCopiedCode(couponCodeKey(code))
    setToast("Coupon code copied successfully!")

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      setCopiedCode((current) =>
        current === couponCodeKey(code) ? null : current
      )
    }, 1800)

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToast(null), 2400)
  }

  const availableCount = counts.available

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col brand-header-bg shadow-xl md:max-w-3xl">
      <div className="flex items-center gap-3 px-4 pb-4 pt-4 text-white">
        <Link
          href="/bazaar"
          aria-label="Back to Shop"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/25"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>

        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-tight">My Coupon Code</h1>
          <p className="text-xs text-white/80">
            Unlock exclusive savings on your orders
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
          <Ticket className="h-5 w-5 text-white" />
        </div>
      </div>

      <div className="flex-1 rounded-t-[28px] bg-[#F3F6F9] px-4 pb-28 pt-5 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {availableCount > 0 && (
          <div className="rounded-2xl bg-gradient-to-r from-[#173B65] via-[#14507C] to-[#087F5B] p-4 text-white shadow-md">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/70">
              Available savings
            </p>
            <div className="mt-1 flex items-end justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold leading-snug">
                  {availableCount} coupon{availableCount === 1 ? "" : "s"} ready
                  to use
                </p>
                <p className="mt-0.5 text-[11px] text-white/80">
                  Copy a code and apply it at checkout.
                </p>
              </div>
              <Gift className="h-9 w-9 shrink-0 text-white/70" />
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-1 rounded-2xl border border-[#E5E7EB] bg-white p-1 shadow-sm">
          {TABS.map((tab) => {
            const active = activeTab === tab.id
            const count = counts[tab.id]
            const countClass = active
              ? "bg-white/20 text-white"
              : tab.id === "expired"
                ? "bg-[#FCE7F3] text-[#BE185D]"
                : tab.id === "used"
                  ? "bg-[#EEF3F8] text-[#173B65]"
                  : "bg-[#E6F4EF] text-[#087F5B]"

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={active}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[11px] font-bold transition ${
                  active
                    ? "bg-[#173B65] text-white shadow"
                    : "text-[#6B7280] hover:bg-[#F3F6F9]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`min-w-[18px] rounded-full px-1 py-0.5 text-center text-[9px] font-extrabold leading-none ${countClass}`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-4">
          {activeTab === "used" && usageLoading ? (
            <div className="rounded-3xl border border-[#E5E7EB] bg-white px-6 py-10 text-center shadow-sm">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E5E7EB] border-t-[#173B65]" />
              <p className="mt-3 text-xs font-medium text-[#6B7280]">
                Checking your redeemed coupons...
              </p>
            </div>
          ) : visibleListings.length === 0 ? (
            <EmptyState
              tab={activeTab}
              isAuthenticated={isAuthenticated}
              onSignIn={() => setAuthDialogOpen(true)}
            />
          ) : (
            <div className="space-y-6 pt-2">
              {visibleListings.map((listing) => (
                <CouponCard
                  key={listing.coupon.code}
                  listing={listing}
                  copied={copiedCode === couponCodeKey(listing.coupon.code)}
                  isBestOffer={couponCodeKey(listing.coupon.code) === bestOfferCode}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          )}
        </div>

        <p className="mt-5 px-1 text-center text-[10px] leading-relaxed text-[#6B7280]">
          Coupons are applied at checkout after meeting the minimum order value.
          Each discount is capped at the maximum amount shown on the coupon.
        </p>
      </div>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-4">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-full bg-[#087F5B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            {toast.startsWith("Could not") ? (
              <XCircle className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
