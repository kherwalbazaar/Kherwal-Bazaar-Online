"use client"

import { Sparkles, Truck } from "lucide-react"
import type { OrderPriceBreakdown } from "@/lib/pricing"

export default function PriceBreakdownCard({
  breakdown,
  itemCount,
  showCodSplit = false,
}: {
  breakdown: OrderPriceBreakdown
  itemCount: number
  showCodSplit?: boolean
}) {
  return (
    <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-4 space-y-2.5">
      <div className="flex items-center justify-between pb-1.5 border-b border-[#E5E7EB]">
        <span className="text-xs font-bold text-[#252B35]">
          Price Details ({itemCount} {itemCount === 1 ? "item" : "items"})
        </span>
        {breakdown.estimatedDelivery && (
          <span className="text-[10px] text-[#6B7280] flex items-center gap-1">
            <Truck className="w-3 h-3 text-[#087F5B]" />
            {breakdown.estimatedDelivery}
          </span>
        )}
      </div>

      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-[#6B7280]">
          <span>Total Product Price</span>
          <span>₹{breakdown.totalProductPrice.toLocaleString()}</span>
        </div>

        {breakdown.productDiscount > 0 && (
          <div className="flex items-center justify-between text-[#087F5B] font-medium">
            <span>Product Discount</span>
            <span>-₹{breakdown.productDiscount.toLocaleString()}</span>
          </div>
        )}

        {breakdown.couponDiscount > 0 && (
          <div className="flex items-center justify-between text-[#087F5B] font-medium">
            <span>
              Coupon Discount
              {breakdown.appliedCouponCode ? ` (${breakdown.appliedCouponCode})` : ""}
            </span>
            <span>-₹{breakdown.couponDiscount.toLocaleString()}</span>
          </div>
        )}

        <div className="flex items-center justify-between text-[#252B35] font-semibold pt-1 border-t border-[#E5E7EB]">
          <span>Subtotal After Discount</span>
          <span>₹{breakdown.subtotalAfterDiscount.toLocaleString()}</span>
        </div>

        <div className="flex items-center justify-between text-[#6B7280]">
          <span>Delivery Charges</span>
          {breakdown.deliveryCharge === 0 ? (
            <span className="text-[#087F5B] font-semibold">Free</span>
          ) : (
            <span>₹{breakdown.deliveryCharge.toLocaleString()}</span>
          )}
        </div>

        {breakdown.platformFee > 0 && (
          <div className="flex items-center justify-between text-[#6B7280]">
            <span>Platform Fee</span>
            <span>₹{breakdown.platformFee.toLocaleString()}</span>
          </div>
        )}

        {breakdown.packagingFee > 0 && (
          <div className="flex items-center justify-between text-[#6B7280]">
            <span>Packaging / Handling Fee</span>
            <span>₹{breakdown.packagingFee.toLocaleString()}</span>
          </div>
        )}
      </div>

      {breakdown.amountForFreeDelivery > 0 && (
        <div className="rounded-xl bg-white border border-[#E5E7EB] px-2.5 py-1.5 text-[10px] text-[#173B65] font-medium">
          Add ₹{breakdown.amountForFreeDelivery.toLocaleString()} more to unlock Free Delivery (₹
          {breakdown.freeDeliveryThreshold.toLocaleString()}+).
        </div>
      )}

      {!breakdown.deliveryAvailable && breakdown.deliveryUnavailableReason && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-2.5 py-1.5 text-[11px] text-red-700 font-medium">
          {breakdown.deliveryUnavailableReason}
        </div>
      )}

      <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between">
        <span className="text-sm font-bold text-[#252B35]">
          Final Payable Amount
        </span>
        <span className="text-lg font-extrabold text-[#173B65]">
          ₹{breakdown.finalTotal.toLocaleString()}
        </span>
      </div>

      {showCodSplit && breakdown.paymentMode === "COD" && (
        <div className="rounded-xl bg-white border border-[#E5E7EB] p-2.5 space-y-1 text-[11px]">
          <div className="flex items-center justify-between text-[#173B65] font-bold">
            <span>COD Advance ({breakdown.advancePercentage}% Pay Now)</span>
            <span>₹{breakdown.advanceAmount.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between text-[#252B35] font-semibold">
            <span>Remaining COD at Delivery ({100 - breakdown.advancePercentage}%)</span>
            <span>₹{breakdown.remainingCodAmount.toLocaleString()}</span>
          </div>
        </div>
      )}

      {breakdown.totalSavings > 0 && (
        <div className="rounded-xl bg-[#E6F4EF] border border-[#087F5B]/20 px-3 py-1.5 flex items-center justify-between text-xs font-bold text-[#087F5B]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Total Savings
          </span>
          <span>₹{breakdown.totalSavings.toLocaleString()}</span>
        </div>
      )}
    </div>
  )
}
