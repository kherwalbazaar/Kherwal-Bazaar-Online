"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  MapPin,
  Zap,
  Lock,
  PackageCheck,
  Tag,
  X,
  LogIn,
  Loader2,
} from "lucide-react"
import { useApp } from "@/components/AppProvider"
import AddressLabelBadge from "@/components/AddressLabelBadge"
import PriceBreakdownCard from "@/components/PriceBreakdownCard"
import {
  calculateOrderBreakdown,
  getCouponAutomatedStatus,
} from "@/lib/pricing"

export default function CartPage() {
  const {
    cart,
    cartCount,
    orders,
    savedAddresses,
    couponCode,
    setCouponCode,
    paymentSettings,
    refreshPaymentSettings,
    updateQty,
    removeFromCart,
    clearCart,
    setCheckoutItems,
    requireProfileForAction,
    profile,
    isAuthenticated,
    hydrated,
    setAuthDialogOpen,
  } = useApp()

  const [couponInput, setCouponInput] = useState(couponCode)

  useEffect(() => {
    refreshPaymentSettings()
  }, [refreshPaymentSettings])

  useEffect(() => {
    setCouponInput(couponCode)
  }, [couponCode])

  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null
  const activePinCode =
    defaultAddr?.structuredAddress?.pinCode ||
    profile.structuredAddress?.pinCode ||
    ""

  const breakdown = useMemo(
    () =>
      calculateOrderBreakdown({
        items: cart,
        couponCode,
        pinCode: activePinCode,
        paymentMode: "ONLINE",
        settings: paymentSettings,
      }),
    [cart, couponCode, activePinCode, paymentSettings]
  )

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault()
    setCouponCode(couponInput.trim().toUpperCase())
  }

  const activeCoupons = (paymentSettings.coupons || []).filter(
    (c) => getCouponAutomatedStatus(c) === "ACTIVE"
  )

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Top Brand Header */}
      <div className="px-4 pt-4 pb-5 flex items-center text-white">
        <div>
          <h1 className="text-lg font-bold leading-tight">My Cart</h1>
          <p className="text-xs text-white/80">
            {!hydrated
              ? "Loading..."
              : isAuthenticated
                ? `${cartCount} ${cartCount === 1 ? "item" : "items"} in bag`
                : "Sign in to manage your cart"}
          </p>
        </div>
      </div>

      {/* White Rounded Sheet */}
      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] flex flex-col">
        {!hydrated ? (
          <div className="py-16 flex items-center justify-center my-auto">
            <Loader2 className="w-6 h-6 animate-spin text-[#173B65]" />
          </div>
        ) : !isAuthenticated ? (
          <div className="py-16 text-center space-y-3 my-auto">
            <div className="w-16 h-16 mx-auto rounded-full bg-white border border-[#E5E7EB] text-[#173B65] flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-[#252B35]">
              Your cart is empty
            </h2>
            <p className="text-xs text-[#6B7280] max-w-[250px] mx-auto leading-relaxed">
              Sign in with Google to add items to your cart and place orders.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setAuthDialogOpen(true)}
                className="inline-flex items-center gap-1.5 bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-sm transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Login / Sign Up
              </button>
              <Link
                href="/bazaar"
                className="inline-flex items-center gap-1.5 bg-white border border-[#E5E7EB] hover:bg-[#F3F6F9] text-[#173B65] text-xs font-semibold px-5 py-2.5 rounded-full shadow-xs transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Start Shopping
              </Link>
            </div>
          </div>
        ) : (
        <>
        {/* Recent Placed Orders Shortcut */}
        {orders.length > 0 && (
          <Link
            href="/orders"
            className="mb-3 rounded-2xl bg-[#E6F4EF] border border-[#087F5B]/20 px-3.5 py-2.5 flex items-center justify-between text-xs text-[#087F5B] hover:bg-[#E6F4EF]/80 transition"
          >
            <span className="flex items-center gap-2 font-semibold">
              <PackageCheck className="w-4 h-4 text-[#087F5B]" />
              {orders.length} {orders.length === 1 ? "Order" : "Orders"} in My Orders
            </span>
            <span className="text-[11px] font-bold text-[#087F5B]">
              View Details →
            </span>
          </Link>
        )}

        {cart.length === 0 ? (
          <div className="py-16 text-center space-y-3 my-auto">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#F3F6F9] text-[#173B65] flex items-center justify-center">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-[#252B35]">
              Your cart is empty
            </h2>
            <p className="text-xs text-[#6B7280] max-w-[240px] mx-auto leading-relaxed">
              Browse our garments collection and add items to place an order.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              <Link
                href="/bazaar"
                className="inline-flex items-center gap-1.5 bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-sm transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Start Shopping
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Delivery Address Card */}
            <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-3 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#173B65] shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-[#252B35] truncate">
                      {defaultAddr ? defaultAddr.recipientName : profile.name}
                    </span>
                    {defaultAddr && <AddressLabelBadge label={defaultAddr.label} />}
                  </div>
                  <div className="text-[10px] text-[#6B7280] leading-relaxed">
                    {defaultAddr ? defaultAddr.formattedAddress : profile.address}
                    {(defaultAddr?.phone || profile.phone)
                      ? ` • ${defaultAddr?.phone || profile.phone}`
                      : ""}
                  </div>
                </div>
              </div>
              <Link
                href="/profile"
                className="text-[11px] font-semibold text-[#173B65] shrink-0 hover:underline"
              >
                {savedAddresses.length > 0 ? "Manage" : "Add"}
              </Link>
            </div>

            {/* Cart Items List */}
            <div className="space-y-2.5">
              {cart.map((item) => {
                const unitPrice = item.sellingPrice ?? item.price
                return (
                  <div
                    key={item.slug}
                    className="flex items-start gap-3 bg-[#F3F6F9] border border-[#E5E7EB] rounded-2xl p-2.5 shadow-xs"
                  >
                    <Link
                      href={`/product/${item.slug}`}
                      className="w-[72px] h-[72px] rounded-xl overflow-hidden bg-white shrink-0 border border-[#E5E7EB]"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/product/${item.slug}`}
                        className="text-xs font-bold text-[#252B35] line-clamp-2 hover:text-[#173B65]"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-sm font-extrabold text-[#173B65]">
                          ₹{(unitPrice * item.qty).toLocaleString()}
                        </span>
                        {item.sellingPrice && item.sellingPrice < item.price && (
                          <span className="text-[10px] text-[#6B7280] line-through">
                            ₹{(item.price * item.qty).toLocaleString()}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQty(item.slug, item.qty - 1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#252B35] hover:bg-gray-50 active:scale-95 transition"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold w-5 text-center text-[#252B35]">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.slug, item.qty + 1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#252B35] hover:bg-gray-50 active:scale-95 transition"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setCheckoutItems([item])}
                          className="inline-flex items-center gap-1 bg-[#173B65] hover:bg-[#122E50] text-white text-[11px] font-semibold px-3 py-1.5 rounded-xl shadow-sm transition active:scale-95"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          Buy Now
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.slug)}
                      className="p-2 text-[#6B7280] hover:text-red-600 transition self-start"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )
              })}
            </div>

            {/* Coupon Code Box */}
            <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3.5 space-y-2 shadow-xs">
              <div className="text-xs font-bold text-[#252B35] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#087F5B]" />
                Apply Coupon
              </div>
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] uppercase font-semibold placeholder:normal-case placeholder:font-normal placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] outline-none"
                />
                {couponCode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCouponCode("")
                      setCouponInput("")
                    }}
                    className="px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Remove
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold transition"
                  >
                    Apply
                  </button>
                )}
              </form>

              {breakdown.couponMessage && (
                <div
                  className={`text-[11px] font-medium ${
                    breakdown.appliedCouponCode
                      ? "text-[#087F5B]"
                      : "text-red-600"
                  }`}
                >
                  {breakdown.couponMessage}
                </div>
              )}

              {!couponCode && activeCoupons.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {activeCoupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setCouponInput(c.code)
                        setCouponCode(c.code)
                      }}
                      className="text-[10px] px-2 py-1 rounded-lg bg-[#E6F4EF] border border-[#087F5B]/20 text-[#087F5B] font-semibold hover:bg-[#087F5B] hover:text-white transition"
                      title={c.description}
                    >
                      Use {c.code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Complete Cart Price Details */}
            <PriceBreakdownCard breakdown={breakdown} itemCount={cartCount} />

            {/* Checkout Action Buttons */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={clearCart}
                className="px-4 py-3 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#6B7280] hover:bg-[#F3F6F9] transition"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() =>
                  requireProfileForAction(
                    "Complete your profile to proceed to Checkout",
                    () => setCheckoutItems(cart)
                  )
                }
                className="flex-1 bg-[#173B65] hover:bg-[#122E50] text-white font-bold text-sm py-3 rounded-xl flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
              >
                <Lock className="w-4 h-4" />
                Proceed to Checkout • ₹{breakdown.finalTotal.toLocaleString()}
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </div>
    </div>
  )
}
