"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Check,
  Copy,
  Globe,
  MapPin,
  PackageSearch,
  Phone,
  Search,
  Tag,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useApp } from "@/components/AppProvider"
import WhatsAppIcon from "@/components/WhatsAppIcon"
import { LANGUAGE_OPTIONS, type AppLanguage } from "@/lib/profileTranslations"
import { getCouponAutomatedStatus } from "@/lib/pricing"
import type { ServerOrderRecord } from "@/lib/server/commerceStore"

export type InfoPolicyTopic =
  | "contact"
  | "about"
  | "refund"
  | "privacy"
  | "terms"
  | null

const TOP_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"]
const BOTTOM_SIZES = ["28", "30", "32", "34", "36", "38", "40", "Free Size"]
const FOOTWEAR_SIZES = ["UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"]

export function TrackOrderDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { orders, isAuthenticated } = useApp()
  const [queryId, setQueryId] = useState("")
  const [searching, setSearching] = useState(false)
  const [lookupResult, setLookupResult] = useState<ServerOrderRecord | null>(null)
  const [lookupError, setLookupError] = useState<string | null>(null)

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanId = queryId.trim().toUpperCase()
    setLookupError(null)
    setLookupResult(null)
    if (!cleanId) {
      setLookupError("Please enter an Order ID (e.g. KB-1001).")
      return
    }
    setSearching(true)
    try {
      const res = await fetch(`/api/orders?ids=${encodeURIComponent(cleanId)}`, {
        cache: "no-store",
      })
      const json = res.ok ? await res.json() : null
      const found = Array.isArray(json?.orders) ? json.orders[0] : null
      if (!found) {
        setLookupError(`No order found for ID "${cleanId}".`)
      } else {
        setLookupResult(found)
      }
    } catch {
      setLookupError("Unable to check order status right now.")
    } finally {
      setSearching(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#173B65] flex items-center gap-2">
            <PackageSearch className="w-4 h-4" />
            Track Order
          </DialogTitle>
          <DialogDescription>
            Check live order status by Order ID or view your recent shipments.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleLookup} className="flex gap-2">
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="Enter Order ID (e.g. KB-...)"
            aria-label="Order ID"
            className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-3.5 py-2 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{searching ? "..." : "Track"}</span>
          </button>
        </form>

        {lookupError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {lookupError}
          </div>
        )}

        {lookupResult && (
          <div className="rounded-2xl border border-[#173B65]/25 bg-[#EEF3F8] p-3 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#173B65]">{lookupResult.orderId}</span>
              <span className="px-2 py-0.5 rounded-full bg-white text-[#087F5B] font-bold text-[10px]">
                {lookupResult.orderStatus.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-[#252B35]">
              {lookupResult.items.length} item(s) • ₹
              {lookupResult.finalTotal.toLocaleString()}
            </p>
            <p className="text-[11px] text-[#6B7280]">
              Payment: {lookupResult.paymentMode} ({lookupResult.paymentStatus})
            </p>
          </div>
        )}

        {isAuthenticated && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#252B35]">
                Recent Orders ({orders.length})
              </span>
              <Link
                href="/orders"
                onClick={() => onOpenChange(false)}
                className="text-[11px] font-semibold text-[#173B65] hover:underline"
              >
                View All Orders
              </Link>
            </div>

            {orders.length === 0 ? (
              <p className="text-xs text-[#6B7280] bg-[#F3F6F9] rounded-xl p-3">
                No orders placed yet. Enter an Order ID above to look up any order.
              </p>
            ) : (
              <div className="space-y-2">
                {orders.slice(0, 3).map((order) => (
                  <Link
                    key={order.orderId}
                    href="/orders"
                    onClick={() => onOpenChange(false)}
                    className="block rounded-xl border border-[#E5E7EB] p-2.5 hover:border-[#173B65] transition text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#252B35]">{order.orderId}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B]">
                        {order.orderStatus.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">
                      {order.items.length} item(s) • ₹{order.finalTotal.toLocaleString()}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function SizesAndFitDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { garmentSizes, updateGarmentSizes } = useApp()
  const [topShirt, setTopShirt] = useState(garmentSizes.topShirt)
  const [bottomTrouser, setBottomTrouser] = useState(garmentSizes.bottomTrouser)
  const [footwear, setFootwear] = useState(garmentSizes.footwear)
  const [notes, setNotes] = useState(garmentSizes.notes)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setTopShirt(garmentSizes.topShirt)
      setBottomTrouser(garmentSizes.bottomTrouser)
      setFootwear(garmentSizes.footwear)
      setNotes(garmentSizes.notes)
    }
    onOpenChange(nextOpen)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    updateGarmentSizes({ topShirt, bottomTrouser, footwear, notes: notes.trim() })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#173B65]">My Sizes &amp; Fit</DialogTitle>
          <DialogDescription>
            Save your preferred garment &amp; footwear sizes for faster shopping and
            tailoring.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
              Top / Shirt / Kurti Size
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TOP_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setTopShirt((curr) => (curr === size ? "" : size))}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    topShirt === size
                      ? "bg-[#173B65] text-white border-[#173B65]"
                      : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB]"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
              Bottom / Trouser Waist
            </span>
            <div className="flex flex-wrap gap-1.5">
              {BOTTOM_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() =>
                    setBottomTrouser((curr) => (curr === size ? "" : size))
                  }
                  className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    bottomTrouser === size
                      ? "bg-[#173B65] text-white border-[#173B65]"
                      : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB]"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
              Footwear Size
            </span>
            <div className="flex flex-wrap gap-1.5">
              {FOOTWEAR_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFootwear((curr) => (curr === size ? "" : size))}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
                    footwear === size
                      ? "bg-[#173B65] text-white border-[#173B65]"
                      : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB]"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="fit-notes"
              className="block text-[11px] font-semibold text-[#252B35] mb-1"
            >
              Fit / Tailoring Note (optional)
            </label>
            <input
              id="fit-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Regular fit, sleeve length 24 in"
              className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition"
          >
            Save Size Preferences
          </button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function CouponsOffersDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { paymentSettings, couponCode, setCouponCode } = useApp()
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const activeCoupons = (paymentSettings.coupons || []).filter(
    (c) => getCouponAutomatedStatus(c) === "ACTIVE"
  )

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      setTimeout(() => setCopiedCode(null), 1500)
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#173B65] flex items-center gap-2">
            <Tag className="w-4 h-4" />
            Coupons &amp; Offers
          </DialogTitle>
          <DialogDescription>
            Active promo codes &amp; delivery offers for Kherwal Bazaar orders.
          </DialogDescription>
        </DialogHeader>

        {paymentSettings.freeDeliveryThreshold > 0 && (
          <div className="rounded-2xl bg-[#E6F4EF] border border-[#087F5B]/20 p-3 text-xs text-[#087F5B] font-medium">
            Free standard delivery on prepaid orders ₹
            {paymentSettings.freeDeliveryThreshold.toLocaleString()}+
          </div>
        )}

        {activeCoupons.length === 0 ? (
          <p className="text-xs text-[#6B7280] bg-[#F3F6F9] rounded-xl p-3">
            No active coupon codes available right now. Check back soon!
          </p>
        ) : (
          <div className="space-y-2.5">
            {activeCoupons.map((coupon) => {
              const isApplied =
                couponCode.trim().toUpperCase() === coupon.code.toUpperCase()
              return (
                <div
                  key={coupon.code}
                  className="rounded-2xl border border-[#E5E7EB] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#EEF3F8] border border-dashed border-[#173B65]/40 text-xs font-extrabold tracking-wider text-[#173B65]">
                      {coupon.code}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(coupon.code)}
                        className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] text-[11px] font-semibold text-[#252B35] hover:bg-[#F3F6F9] inline-flex items-center gap-1"
                      >
                        {copiedCode === coupon.code ? (
                          <>
                            <Check className="w-3 h-3 text-[#087F5B]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCouponCode(isApplied ? "" : coupon.code)
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                          isApplied
                            ? "bg-[#087F5B] text-white"
                            : "bg-[#173B65] hover:bg-[#122E50] text-white"
                        }`}
                      >
                        {isApplied ? "Applied" : "Apply"}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#6B7280]">
                    {coupon.description ||
                      (coupon.type === "FLAT"
                        ? `Flat ₹${coupon.value} off`
                        : `${coupon.value}% off`)}
                  </p>
                </div>
              )
            })}
          </div>
        )}

        <Link
          href="/cart"
          onClick={() => onOpenChange(false)}
          className="block w-full text-center bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-xs transition"
        >
          Go to Cart
        </Link>
      </DialogContent>
    </Dialog>
  )
}

export function RefundPreferenceDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const {
    refundPreference,
    updateRefundPreference,
    walletTransactions,
    refreshWallet,
    isAuthenticated,
  } = useApp()
  const [method, setMethod] = useState<"UPI" | "BANK">(refundPreference.method)
  const [upiId, setUpiId] = useState(refundPreference.upiId)
  const [accountHolder, setAccountHolder] = useState(
    refundPreference.accountHolder
  )
  const [accountNumber, setAccountNumber] = useState(
    refundPreference.accountNumber
  )
  const [ifsc, setIfsc] = useState(refundPreference.ifsc)
  const [error, setError] = useState<string | null>(null)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setMethod(refundPreference.method)
      setUpiId(refundPreference.upiId)
      setAccountHolder(refundPreference.accountHolder)
      setAccountNumber(refundPreference.accountNumber)
      setIfsc(refundPreference.ifsc)
      setError(null)
    }
    onOpenChange(nextOpen)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (method === "UPI") {
      if (upiId.trim() && !upiId.includes("@")) {
        setError("Please enter a valid UPI ID (e.g. name@upi).")
        return
      }
    } else if (
      (accountNumber.trim() || ifsc.trim() || accountHolder.trim()) &&
      (!accountHolder.trim() || !accountNumber.trim() || !ifsc.trim())
    ) {
      setError("Please complete Account Holder, Account Number, and IFSC.")
      return
    }

    updateRefundPreference({
      method,
      upiId: upiId.trim(),
      accountHolder: accountHolder.trim(),
      accountNumber: accountNumber.trim(),
      ifsc: ifsc.trim().toUpperCase(),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#173B65]">
            Refund UPI / Bank Details
          </DialogTitle>
          <DialogDescription>
            Save your preferred refund destination and view your refund &amp;
            wallet transaction history.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3F6F9] p-1">
            {(["UPI", "BANK"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setMethod(opt)
                  setError(null)
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  method === opt
                    ? "bg-white text-[#173B65] shadow-xs"
                    : "text-[#6B7280]"
                }`}
              >
                {opt === "UPI" ? "UPI ID" : "Bank Account"}
              </button>
            ))}
          </div>

          {method === "UPI" ? (
            <div>
              <label
                htmlFor="refund-upi"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                UPI ID
              </label>
              <input
                id="refund-upi"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. 9876543210@ybl"
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
              />
            </div>
          ) : (
            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="refund-holder"
                  className="block text-[11px] font-semibold text-[#252B35] mb-1"
                >
                  Account Holder Name
                </label>
                <input
                  id="refund-holder"
                  type="text"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value)}
                  placeholder="Account holder name"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="refund-account"
                  className="block text-[11px] font-semibold text-[#252B35] mb-1"
                >
                  Bank Account Number
                </label>
                <input
                  id="refund-account"
                  type="text"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Account number"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="refund-ifsc"
                  className="block text-[11px] font-semibold text-[#252B35] mb-1"
                >
                  IFSC Code
                </label>
                <input
                  id="refund-ifsc"
                  type="text"
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                  placeholder="e.g. SBIN0001234"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition"
          >
            Save Refund Preference
          </button>
        </form>

        <div className="border-t border-[#E5E7EB] pt-3.5 mt-1">
          <TransactionHistorySection
            title="Transaction History"
            transactions={walletTransactions}
            isAuthenticated={isAuthenticated}
            onRefresh={refreshWallet}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function LanguageDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { appLanguage, setAppLanguage } = useApp()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-[#173B65]">App Language</DialogTitle>
          <DialogDescription>
            Choose your preferred language for the Profile screen.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {LANGUAGE_OPTIONS.map((lang) => {
            const active = appLanguage === lang.code
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  setAppLanguage(lang.code as AppLanguage)
                  onOpenChange(false)
                }}
                className={`w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between text-left text-xs font-semibold transition ${
                  active
                    ? "bg-[#EEF3F8] border-[#173B65] text-[#173B65]"
                    : "bg-white border-[#E5E7EB] text-[#252B35] hover:bg-[#F3F6F9]"
                }`}
              >
                <span>{lang.nativeLabel}</span>
                {active && <Check className="w-4 h-4 text-[#087F5B]" />}
              </button>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function NotificationsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { notificationPrefs, updateNotificationPrefs } = useApp()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-[#173B65]">
            Notification Preferences
          </DialogTitle>
          <DialogDescription>
            Manage how you receive order status alerts and store offers.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] p-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#252B35]">
                Order &amp; Delivery Updates
              </div>
              <div className="text-[11px] text-[#6B7280]">
                Confirmation, dispatch, and refund status alerts
              </div>
            </div>
            <input
              type="checkbox"
              checked={notificationPrefs.orderUpdates}
              onChange={(e) =>
                updateNotificationPrefs({ orderUpdates: e.target.checked })
              }
              className="h-4 w-4 rounded border-[#E5E7EB] text-[#173B65] focus:ring-[#173B65]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] p-3 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-[#252B35]">
                Offers &amp; New Arrivals
              </div>
              <div className="text-[11px] text-[#6B7280]">
                Festive coupons, discounts, and new collection drops
              </div>
            </div>
            <input
              type="checkbox"
              checked={notificationPrefs.offersAndPromos}
              onChange={(e) =>
                updateNotificationPrefs({ offersAndPromos: e.target.checked })
              }
              className="h-4 w-4 rounded border-[#E5E7EB] text-[#173B65] focus:ring-[#173B65]"
            />
          </label>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function InfoPolicyDialog({
  topic,
  onClose,
}: {
  topic: InfoPolicyTopic
  onClose: () => void
}) {
  const { paymentSettings } = useApp()

  const titles: Record<Exclude<InfoPolicyTopic, null>, string> = {
    contact: "Contact Us",
    about: "About Kherwal Bazaar",
    refund: "Return, Refund & Cancellation Policy",
    privacy: "Privacy Policy",
    terms: "Terms & Conditions",
  }

  return (
    <Dialog open={Boolean(topic)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#173B65]">
            {topic ? titles[topic] : ""}
          </DialogTitle>
        </DialogHeader>

        <div className="text-xs text-[#4B5563] leading-relaxed space-y-2.5">
          {topic === "contact" && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-3.5 space-y-2">
                <p className="font-extrabold text-sm text-[#173B65]">
                  KHERWAL BAZAAR
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#173B65] shrink-0 mt-0.5" />
                  <span>
                    Bahanada Lamp Chhaka, Bahanada, Khunta, Mayurbhanj, Odisha -
                    757104
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#173B65] shrink-0" />
                  <a
                    href="tel:+919583252256"
                    className="font-semibold text-[#173B65] hover:underline"
                  >
                    +91 95832 52256
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#173B65] shrink-0" />
                  <a
                    href="https://kherwalbazaar.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#173B65] hover:underline"
                  >
                    kherwalbazaar.in
                  </a>
                </p>
              </div>
              <a
                href="https://wa.me/919583252256?text=Hello%20KHERWAL%20BAZAAR%2C%20I%20need%20help%20with%20my%20order."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-10 rounded-xl bg-[#087F5B] hover:bg-[#066749] text-white font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          )}

          {topic === "about" && (
            <>
              <p>
                <strong>KHERWAL BAZAAR</strong> is your online garments,
                fashion, tailoring &amp; printing hub based at Bahanada Lamp
                Chhaka, Bahanada, Khunta, Mayurbhanj, Odisha - 757104.
              </p>
              <p>
                We offer curated traditional handloom wear, casual T-shirts,
                ethnic blouses, bags, footwear, and printing services with fast
                local delivery and WhatsApp support.
              </p>
            </>
          )}

          {topic === "refund" && (
            <>
              <p>{paymentSettings.refundPolicy.policyNote}</p>
              <p>
                Full refund window:{" "}
                <strong>
                  {paymentSettings.refundPolicy.fullRefundWindowHours} hours
                </strong>{" "}
                from order confirmation. Cancellation fee after window:{" "}
                <strong>
                  {paymentSettings.refundPolicy.cancellationFeePercent}%
                </strong>
                .
              </p>
              <p>
                Approved refunds are processed to your original payment method
                or saved Refund UPI / Bank account. For returns, keep tags and
                packaging intact and contact us at +91 95832 52256.
              </p>
            </>
          )}

          {topic === "privacy" && (
            <>
              <p>
                <strong>KHERWAL BAZAAR</strong> stores your profile, saved
                delivery addresses, garment size preferences, and cart/wishlist
                in your browser (and linked account when signed in) solely to
                process orders and speed up checkout.
              </p>
              <p>
                Order and payment verification records are used strictly for
                fulfillment, delivery coordination, and customer support. We do
                not sell personal contact details to third parties.
              </p>
            </>
          )}

          {topic === "terms" && (
            <>
              <p>
                Orders can be placed via Online Payment (Free Delivery above
                qualifying thresholds) or Cash on Delivery (20% COD handling,
                platform &amp; GST charges payable upfront) at Kherwal Bazaar,
                Bahanada, Khunta, Mayurbhanj.
              </p>
              <p>
                Product availability, pricing, and delivery timelines depend on
                serviceable PIN codes and stock status.
              </p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function TransactionHistorySection({
  title,
  transactions,
  isAuthenticated,
  onRefresh,
}: {
  title: string
  transactions: ReturnType<typeof useApp>["walletTransactions"]
  isAuthenticated: boolean
  onRefresh: () => Promise<void>
}) {
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await onRefresh()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold text-[#252B35]">
          {title} ({transactions.length})
        </div>
        {isAuthenticated && (
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1 rounded-full bg-[#F3F6F9] hover:bg-[#E5EEF6] border border-[#E5E7EB] px-2.5 py-1 text-[10px] font-semibold text-[#173B65] transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        )}
      </div>

      {transactions.length === 0 ? (
        <div className="rounded-2xl bg-[#F3F6F9] border border-dashed border-[#E5E7EB] p-4 text-center text-xs text-[#6B7280]">
          No transactions yet. If you cancel a paid order, your eligible refund
          is credited to your wallet and logged here.
        </div>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
          {transactions.map((tx) => {
            const isCredit = tx.type === "CREDIT_REFUND"
            return (
              <div
                key={tx.id}
                className="rounded-xl border border-[#E5E7EB] bg-white p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isCredit
                        ? "bg-[#E6F4EF] text-[#087F5B]"
                        : "bg-[#EEF3F8] text-[#173B65]"
                    }`}
                  >
                    {isCredit ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#252B35] truncate">
                      {tx.note}
                    </div>
                    <div className="text-[10px] text-[#6B7280]">
                      Order {tx.orderId} •{" "}
                      {new Date(tx.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-extrabold shrink-0 ${
                    isCredit ? "text-[#087F5B]" : "text-[#173B65]"
                  }`}
                >
                  {isCredit ? "+" : "-"}₹{tx.amount.toLocaleString()}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function WalletDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { walletBalance, walletTransactions, refreshWallet, isAuthenticated } =
    useApp()
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await refreshWallet()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#173B65] flex items-center gap-2">
            <Wallet className="w-5 h-5" />
            <span>Kherwal Wallet</span>
          </DialogTitle>
          <DialogDescription>
            Refunds from cancelled paid orders are credited here and can be reused
            automatically on your next purchase.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-2xl brand-header-bg p-4 text-white flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] text-white/80 font-medium">
                Available Balance
              </div>
              <div className="text-2xl font-extrabold mt-0.5">
                ₹{walletBalance.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || !isAuthenticated}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-[11px] font-semibold transition disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {!isAuthenticated && (
            <div className="rounded-xl bg-[#F3F6F9] border border-[#E5E7EB] p-3 text-xs text-[#6B7280]">
              Sign in to view and reuse your Wallet refund balance across devices.
            </div>
          )}

          <TransactionHistorySection
            title="Wallet Transactions"
            transactions={walletTransactions}
            isAuthenticated={isAuthenticated}
            onRefresh={refreshWallet}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
