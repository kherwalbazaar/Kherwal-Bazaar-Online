"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  PackageCheck,
  ShoppingBag,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  LogIn,
  Loader2,
  Sparkles,
} from "lucide-react"
import { useApp } from "@/components/AppProvider"
import MiniHeader from "@/components/MiniHeader"
import OrderPlacedCard from "@/components/OrderPlacedCard"

export default function OrdersPage() {
  const {
    orders,
    refreshOrders,
    recordCustomerOrder,
    isAuthenticated,
    hydrated,
    setAuthDialogOpen,
  } = useApp()
  const [paytmBanner, setPaytmBanner] = useState<{
    status: "success" | "pending" | "failed"
    orderId?: string
    reason?: string
  } | null>(null)

  useEffect(() => {
    if (!hydrated || !isAuthenticated) return
    void refreshOrders()
  }, [hydrated, isAuthenticated, refreshOrders])

  useEffect(() => {
    if (typeof window === "undefined" || !hydrated || !isAuthenticated) return
    const params = new URLSearchParams(window.location.search)
    const status = params.get("paytmStatus")
    const orderId = params.get("orderId") || undefined
    const reason = params.get("reason") || undefined

    if (status === "success" || status === "pending" || status === "failed") {
      setPaytmBanner({ status, orderId, reason })
      if (orderId) {
        fetch(`/api/orders?ids=${encodeURIComponent(orderId)}`, {
          cache: "no-store",
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => {
            const found = Array.isArray(json?.orders) ? json.orders[0] : null
            if (found) recordCustomerOrder(found)
          })
          .catch(() => {})
      }
    }
  }, [hydrated, isAuthenticated, recordCustomerOrder])

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader
        title="My Orders"
        subtitle={
          !hydrated
            ? "Loading..."
            : isAuthenticated
              ? `${orders.length} ${orders.length === 1 ? "order" : "orders"}`
              : "Sign in to view your orders"
        }
        backHref="/profile"
      />

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] space-y-5">
        {!hydrated ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#173B65]" />
          </div>
        ) : !isAuthenticated ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-white border border-[#E5E7EB] text-[#173B65] flex items-center justify-center shadow-xs">
              <PackageCheck className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-[#252B35]">
              Sign in to view your orders
            </h2>
            <p className="text-xs text-[#6B7280] max-w-[250px] mx-auto leading-relaxed">
              Login with your Google account to view your order history and track deliveries.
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
        {paytmBanner && (
          <div
            className={`rounded-2xl border p-3.5 flex items-start gap-2.5 text-xs ${
              paytmBanner.status === "success"
                ? "bg-[#E6F4EF] border-[#087F5B]/25 text-[#087F5B]"
                : paytmBanner.status === "pending"
                ? "bg-[#F3F6F9] border-[#173B65]/25 text-[#173B65]"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {paytmBanner.status === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#087F5B]" />
            ) : paytmBanner.status === "pending" ? (
              <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#173B65]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            )}
            <div className="flex-1">
              <div className="font-bold">
                {paytmBanner.status === "success"
                  ? `Paytm Payment Verified${paytmBanner.orderId ? ` (${paytmBanner.orderId})` : ""}`
                  : paytmBanner.status === "pending"
                  ? `Paytm Payment Pending${paytmBanner.orderId ? ` (${paytmBanner.orderId})` : ""}`
                  : `Paytm Payment Not Completed${paytmBanner.orderId ? ` (${paytmBanner.orderId})` : ""}`}
              </div>
              {paytmBanner.reason && (
                <p className="mt-0.5 opacity-90">{paytmBanner.reason}</p>
              )}
            </div>
          </div>
        )}

        {orders.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => refreshOrders()}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#173B65] hover:underline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Status
            </button>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#F3F6F9] text-[#173B65] flex items-center justify-center">
              <PackageCheck className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-[#252B35]">
              No orders placed yet
            </h2>
            <p className="text-xs text-[#6B7280] max-w-[240px] mx-auto leading-relaxed">
              Add garments to your cart and pay online or 20% advance COD to view your order details here.
            </p>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1.5 bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-sm transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Go to Cart
            </Link>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.orderId}
              className="pb-6 border-b border-[#E5E7EB] last:border-b-0 last:pb-0"
            >
              <OrderPlacedCard
                order={order}
                onOrderUpdated={(updated) => recordCustomerOrder(updated)}
              />
            </div>
          ))
        )}
        </>
        )}
      </div>
    </div>
  )
}
