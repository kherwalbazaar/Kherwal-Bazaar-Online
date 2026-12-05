"use client"

import { useState } from "react"
import Link from "next/link"
import {
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  MapPin,
  Phone,
  User,
  Receipt,
  Clock,
  Package,
  Truck,
  XCircle,
  RotateCcw,
  ShoppingBag,
} from "lucide-react"
import type { ServerOrderRecord } from "@/lib/server/commerceStore"
import { buildOrderReceiptWhatsAppUrl } from "@/lib/orderLink"
import { useApp, type CartItem } from "./AppProvider"
import AddressLabelBadge from "./AddressLabelBadge"
import WhatsAppIcon from "./WhatsAppIcon"

export default function OrderPlacedCard({
  order,
  onDone,
  showContinue = false,
  onOrderUpdated,
}: {
  order: ServerOrderRecord
  onDone?: () => void
  showContinue?: boolean
  onOrderUpdated?: (updated: ServerOrderRecord) => void
}) {
  const {
    addToCart,
    setCartOpen,
    setCheckoutItems,
    setLatestPlacedOrder,
    requireProfileForAction,
    refreshWallet,
  } = useApp()
  const [copied, setCopied] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const copyOrderId = async () => {
    try {
      await navigator.clipboard.writeText(order.orderId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  const formatDate = (iso?: string | null) => {
    if (!iso) return "—"
    try {
      return new Date(iso).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return iso
    }
  }

  const isCod = order.paymentMode === "COD"
  const isCancelled = order.orderStatus === "CANCELLED"
  const canReorder =
    isCancelled ||
    order.orderStatus === "PENDING_PAYMENT" ||
    order.orderStatus === "DELIVERED"

  const toCartItems = (): CartItem[] =>
    order.items.map((item) => ({
      slug: item.slug,
      name: item.name,
      price: item.price,
      sellingPrice: item.sellingPrice,
      image: item.image,
      qty: item.qty,
      category: item.category,
    }))

  const handleReorderNow = () => {
    const items = toCartItems()
    if (items.length === 0) return
    requireProfileForAction("Complete your profile to reorder these items", () => {
      setLatestPlacedOrder(null)
      setCheckoutItems(items)
    })
  }

  const handleAddOrderToCart = () => {
    const items = toCartItems()
    if (items.length === 0) return
    for (const item of items) {
      addToCart(
        {
          slug: item.slug,
          name: item.name,
          price: item.price,
          sellingPrice: item.sellingPrice,
          image: item.image,
          category: item.category,
        },
        item.qty
      )
    }
    setLatestPlacedOrder(null)
    setCartOpen(true)
  }

  const paidSoFar =
    (order.advancePaymentStatus === "PAID"
      ? order.advanceAmount + (order.walletUsed || 0)
      : 0) + (order.codCollectedAmount || 0)
  const paidPct =
    order.finalTotal > 0
      ? Math.min(100, Math.round((paidSoFar / order.finalTotal) * 100))
      : 0
  const remainingPct = Math.max(0, 100 - paidPct)

  const statusRank: Record<string, number> = {
    PENDING_PAYMENT: 0,
    CONFIRMED: 1,
    PACKED: 2,
    OUT_FOR_DELIVERY: 3,
    DELIVERED: 4,
    CANCELLED: -1,
  }
  const currentRank = statusRank[order.orderStatus] ?? 0

  const steps = [
    { label: "Confirmed", icon: CheckCircle2, rank: 1 },
    { label: "Packed", icon: Package, rank: 2 },
    { label: "Out for Delivery", icon: Truck, rank: 3 },
    { label: "Delivered", icon: CheckCircle2, rank: 4 },
  ]

  const handleCancelOrder = async () => {
    setActionError(null)
    setCancelling(true)
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.orderId)}/cancel-refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by customer from My Orders" }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to cancel order")
      if (json.order && onOrderUpdated) {
        onOrderUpdated(json.order)
      }
      if (json.refund) {
        void refreshWallet()
      }
    } catch (e: any) {
      setActionError(e?.message || "Unable to cancel order")
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="space-y-3.5">
      {/* Header Banner */}
      <div
        className={`rounded-2xl border p-4 text-center shadow-sm ${
          isCancelled
            ? "bg-red-50 border-red-200"
            : order.orderStatus === "PENDING_PAYMENT"
            ? "bg-[#F3F6F9] border-[#E5E7EB]"
            : "bg-[#E6F4EF] border-[#087F5B]/25"
        }`}
      >
        <div
          className={`w-12 h-12 mx-auto rounded-full text-white flex items-center justify-center shadow-md ${
            isCancelled
              ? "bg-red-600"
              : order.orderStatus === "PENDING_PAYMENT"
              ? "bg-[#173B65]"
              : "bg-[#087F5B]"
          }`}
        >
          {isCancelled ? (
            <XCircle className="w-7 h-7" />
          ) : order.orderStatus === "PENDING_PAYMENT" ? (
            <Clock className="w-6 h-6" />
          ) : (
            <CheckCircle2 className="w-7 h-7" />
          )}
        </div>

        <h3 className="text-base font-extrabold text-gray-900 mt-2.5">
          {isCancelled
            ? "Order Cancelled"
            : order.orderStatus === "PENDING_PAYMENT"
            ? "Payment Pending"
            : "Order Confirmed!"}
        </h3>
        <p className="text-[11px] text-gray-500 mt-0.5">
          {isCod ? "Cash on Delivery" : "Online Prepaid"} •{" "}
          {formatDate(order.createdAt)}
        </p>

        <div className="mt-3 inline-flex items-center gap-2 bg-white border border-[#E5E7EB] rounded-full px-3 py-1 shadow-xs">
          <span className="text-[11px] font-bold text-[#173B65] tracking-wide">
            {order.orderId}
          </span>
          <button
            type="button"
            onClick={copyOrderId}
            className="text-[#6B7280] hover:text-[#173B65] transition"
            aria-label="Copy Order ID"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#087F5B]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Delivery Progress Timeline */}
      {!isCancelled && (
        <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3.5 shadow-sm">
          <div className="flex items-center justify-between text-[11px] mb-2.5">
            <span className="font-bold text-[#252B35]">Delivery Status</span>
            <span className="font-bold text-[#173B65]">
              {order.orderStatus.replace(/_/g, " ")}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 text-center">
            {steps.map((s) => {
              const Icon = s.icon
              const active = currentRank >= s.rank
              return (
                <div key={s.label} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center ${
                      active
                        ? "bg-[#087F5B] text-white shadow-sm"
                        : "bg-[#F3F6F9] text-[#6B7280]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[10px] leading-tight ${
                      active
                        ? "font-bold text-[#087F5B]"
                        : "font-medium text-[#6B7280]"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Payment & COD Progress Details */}
      <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#252B35] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#173B65]" />
            Payment Details
          </span>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
              order.paymentStatus === "PAID" ||
              order.paymentStatus === "FULLY_PAID"
                ? "bg-[#E6F4EF] text-[#087F5B]"
                : order.paymentStatus === "REFUNDED"
                ? "bg-[#EEF3F8] text-[#173B65]"
                : order.paymentStatus === "PARTIAL_PAID"
                ? "bg-[#EEF3F8] text-[#173B65]"
                : "bg-red-100 text-red-700"
            }`}
          >
            {order.paymentStatus.replace(/_/g, " ")}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div>
            <div className="text-[#6B7280]">Payment Method</div>
            <div className="font-semibold text-[#252B35] mt-0.5">
              {isCod ? "Cash on Delivery" : "Online Prepaid"}
            </div>
          </div>
          <div>
            <div className="text-[#6B7280]">Total Order Amount</div>
            <div className="font-bold text-[#252B35] mt-0.5">
              ₹{order.finalTotal.toLocaleString()}
            </div>
          </div>
        </div>

        {isCod ? (
          <div className="rounded-xl bg-white border border-[#E5E7EB] p-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B7280]">
                Advance Payment ({order.advancePercentage}%)
              </span>
              <span className="font-bold text-[#087F5B]">
                ₹{order.advanceAmount.toLocaleString()} —{" "}
                {order.advancePaymentStatus}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B7280]">Remaining COD</span>
              <span
                className={`font-bold ${
                  order.remainingCodAmount === 0
                    ? "text-[#087F5B]"
                    : "text-[#173B65]"
                }`}
              >
                ₹{order.remainingCodAmount.toLocaleString()} —{" "}
                {order.remainingCodAmount === 0 ? "FULLY PAID" : "TO BE PAID"}
              </span>
            </div>

            {/* Payment Progress Bar */}
            <div>
              <div className="w-full h-2 rounded-full bg-[#F3F6F9] overflow-hidden">
                <div
                  className="h-full bg-[#087F5B] transition-all"
                  style={{ width: `${paidPct}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] font-semibold text-[#6B7280]">
                <span>{paidPct}% Paid</span>
                <span>{remainingPct}% Remaining</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E5E7EB] text-[10px]">
              <div>
                <div className="text-[#6B7280]">Advance Txn ID</div>
                <div className="font-semibold text-[#173B65] break-all">
                  {order.advanceTransactionId || "—"}
                </div>
              </div>
              <div>
                <div className="text-[#6B7280]">Advance Paid Date</div>
                <div className="font-semibold text-[#252B35]">
                  {formatDate(order.advancePaidAt)}
                </div>
              </div>
            </div>

            {order.codCollectedAmount > 0 && (
              <div className="pt-1 border-t border-[#E5E7EB] text-[10px] text-[#087F5B] font-medium">
                Collected at Delivery: ₹{order.codCollectedAmount.toLocaleString()}{" "}
                via {order.codCollectionMethod} ({formatDate(order.codCollectedAt)})
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-white border border-[#E5E7EB] p-2.5 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Paid Amount</span>
              <span className="font-bold text-[#087F5B]">
                ₹{paidSoFar.toLocaleString()}
              </span>
            </div>
            {(order.walletUsed || 0) > 0 && (
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Paid via Wallet</span>
                <span className="font-bold text-[#173B65]">
                  ₹{(order.walletUsed || 0).toLocaleString()}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Remaining Amount</span>
              <span className="font-bold text-[#252B35]">₹0</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-[#E5E7EB]">
              <span className="text-[#6B7280]">Transaction ID</span>
              <span className="font-semibold text-[#173B65]">
                {order.advanceTransactionId || "—"}
              </span>
            </div>
          </div>
        )}

        {/* Refund Info if Cancelled & Refunded */}
        {order.refundRecord && (
          <div className="rounded-xl bg-[#EEF3F8] border border-[#173B65]/20 p-2.5 text-[11px] space-y-1">
            <div className="font-bold text-[#173B65] flex items-center justify-between gap-1.5">
              <span className="flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" />
                Refund {order.refundRecord.status}
              </span>
              <span className="rounded-full bg-[#E6F4EF] text-[#087F5B] px-2 py-0.5 text-[9px] font-bold uppercase">
                Added to Wallet
              </span>
            </div>
            <div className="flex justify-between text-[#252B35]">
              <span>Refund Amount</span>
              <span className="font-bold">
                ₹{order.refundRecord.refundAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-[#6B7280] text-[10px]">
              <span>Refund Txn ID</span>
              <span className="font-semibold text-[#173B65]">
                {order.refundRecord.refundTransactionId}
              </span>
            </div>
            <div className="text-[10px] text-[#6B7280]">
              {order.refundRecord.reason} •{" "}
              {formatDate(order.refundRecord.refundedAt)}
            </div>
          </div>
        )}
      </div>

      {/* Delivery Details */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3.5 space-y-1.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="text-xs font-bold text-[#252B35]">
            Delivery Information
          </div>
          {order.customer.addressLabel && (
            <AddressLabelBadge label={order.customer.addressLabel} />
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-[#252B35]">
          <User className="w-3.5 h-3.5 text-[#173B65] shrink-0" />
          <span className="font-semibold">{order.customer.name}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#6B7280]">
          <Phone className="w-3.5 h-3.5 text-[#173B65] shrink-0" />
          <span>{order.customer.phone}</span>
        </div>
        <div className="flex items-start gap-2 text-xs text-[#6B7280]">
          <MapPin className="w-3.5 h-3.5 text-[#173B65] shrink-0 mt-0.5" />
          <span>{order.customer.address}</span>
        </div>
        {order.customer.structuredAddress && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[
              order.customer.structuredAddress.village &&
                `Village: ${order.customer.structuredAddress.village}`,
              order.customer.structuredAddress.blockName &&
                `Block: ${order.customer.structuredAddress.blockName}`,
              order.customer.structuredAddress.districtName &&
                `District: ${order.customer.structuredAddress.districtName}`,
              order.customer.structuredAddress.stateName &&
                `State: ${order.customer.structuredAddress.stateName}`,
              order.customer.structuredAddress.countryName &&
                `Country: ${order.customer.structuredAddress.countryName}`,
              order.customer.structuredAddress.pinCode &&
                `PIN: ${order.customer.structuredAddress.pinCode}`,
            ]
              .filter(Boolean)
              .map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-[#F3F6F9] border border-[#E5E7EB] text-[#173B65] font-medium"
                >
                  {tag}
                </span>
              ))}
          </div>
        )}
        {order.customer.note && (
          <div className="text-[11px] text-[#6B7280] bg-[#F3F6F9] rounded-lg px-2.5 py-1.5 mt-1">
            Note: {order.customer.note}
          </div>
        )}
      </div>

      {/* Itemized Price Breakdown Snapshot */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB] p-3.5 space-y-2.5 shadow-sm">
        <div className="text-xs font-bold text-[#252B35] flex items-center gap-1.5">
          <Receipt className="w-4 h-4 text-[#173B65]" />
          Order Summary ({order.items.length}{" "}
          {order.items.length === 1 ? "item" : "items"})
        </div>

        <div className="divide-y divide-[#E5E7EB]">
          {order.items.map((item) => {
            const unitPrice = item.sellingPrice ?? item.price
            return (
              <div
                key={item.slug}
                className="py-2 flex items-center gap-2.5 first:pt-0 last:pb-0"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-11 h-11 rounded-lg object-cover bg-[#F3F6F9] shrink-0 border border-[#E5E7EB]"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#252B35] line-clamp-1">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-[#6B7280]">
                    ₹{unitPrice.toLocaleString()} × {item.qty}
                  </div>
                </div>
                <div className="text-xs font-bold text-[#252B35] shrink-0">
                  ₹{(unitPrice * item.qty).toLocaleString()}
                </div>
              </div>
            )
          })}
        </div>

        <div className="pt-2 border-t border-[#E5E7EB] space-y-1 text-xs">
          <div className="flex justify-between text-[#6B7280]">
            <span>Product Price</span>
            <span>₹{order.subtotal.toLocaleString()}</span>
          </div>
          {order.productDiscount > 0 && (
            <div className="flex justify-between text-[#087F5B] font-medium">
              <span>Product Discount</span>
              <span>-₹{order.productDiscount.toLocaleString()}</span>
            </div>
          )}
          {order.couponDiscount > 0 && (
            <div className="flex justify-between text-[#087F5B] font-medium">
              <span>Coupon Discount ({order.couponCode})</span>
              <span>-₹{order.couponDiscount.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between text-[#6B7280]">
            <span>Delivery Charges</span>
            {order.deliveryCharge === 0 ? (
              <span className="text-[#087F5B] font-medium">Free</span>
            ) : (
              <span>₹{order.deliveryCharge.toLocaleString()}</span>
            )}
          </div>
          {order.platformFee > 0 && (
            <div className="flex justify-between text-[#6B7280]">
              <span>Platform Fee</span>
              <span>₹{order.platformFee.toLocaleString()}</span>
            </div>
          )}
          {order.packagingFee > 0 && (
            <div className="flex justify-between text-[#6B7280]">
              <span>Packaging / Handling Fee</span>
              <span>₹{order.packagingFee.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between pt-1.5 border-t border-dashed border-[#E5E7EB] text-sm font-extrabold text-[#173B65]">
            <span>Final Total</span>
            <span>₹{order.finalTotal.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
          {actionError}
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2 pt-1">
        <a
          href={buildOrderReceiptWhatsAppUrl(order)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-[#087F5B] hover:bg-[#066749] text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
        >
          <WhatsAppIcon className="w-4 h-4" />
          Send Order Receipt on WhatsApp
        </a>

        {!showContinue && canReorder && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleReorderNow}
              className="py-2.5 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reorder Now
            </button>
            <button
              type="button"
              onClick={handleAddOrderToCart}
              className="py-2.5 rounded-xl border border-[#173B65] text-[#173B65] hover:bg-[#F3F6F9] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Add to Cart
            </button>
          </div>
        )}

        {!showContinue &&
          !isCancelled &&
          order.orderStatus !== "DELIVERED" &&
          order.orderStatus !== "OUT_FOR_DELIVERY" && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelOrder}
              className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition disabled:opacity-50"
            >
              {cancelling
                ? paidSoFar > 0
                  ? "Processing Cancellation & Refund..."
                  : "Cancelling Order..."
                : paidSoFar > 0
                  ? "Cancel Order & Calculate Refund"
                  : "Cancel Order"}
            </button>
          )}

        {showContinue && (
          <div className="flex gap-2">
            <Link
              href="/orders"
              onClick={onDone}
              className="flex-1 text-center py-2.5 rounded-xl border border-[#173B65] text-xs font-semibold text-[#173B65] hover:bg-[#F3F6F9] transition"
            >
              View My Orders
            </Link>
            <button
              type="button"
              onClick={onDone}
              className="flex-1 py-2.5 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold transition"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
