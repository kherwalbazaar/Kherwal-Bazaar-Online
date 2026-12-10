"use client"

import Link from "next/link"
import { Heart, Star } from "lucide-react"
import type { Product } from "@/lib/getProducts"
import { useApp } from "./AppProvider"

export default function ProductCard({
  product,
  compact = false,
}: {
  product: Product
  compact?: boolean
}) {
  const { isWishlisted, toggleWishlist, requireProfileForAction } = useApp()
  const liked = isWishlisted(product.slug)
  const finalPrice = product.sellingPrice ?? product.price
  const hasDiscount =
    typeof product.sellingPrice === "number" && product.sellingPrice < product.price
  const discountPercent =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : hasDiscount
        ? Math.round(((product.price - finalPrice) / product.price) * 100)
        : 0

  return (
    <Link
      href={`/product/${product.slug}`}
      className={`group flex flex-col select-none rounded-[18px] drop-shadow-[0_3px_8px_rgba(23,59,101,0.10)] transition duration-200 hover:-translate-y-0.5 hover:drop-shadow-[0_6px_14px_rgba(23,59,101,0.14)] ${
        compact ? "min-w-[162px] w-[162px] shrink-0" : "w-full"
      }`}
    >
      {/* Layer 1: Product Image */}
      <div className="relative z-40 w-full aspect-square rounded-[18px] border border-[#E5E7EB] bg-white overflow-hidden shadow-[0_3px_10px_rgba(23,59,101,0.10)]">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            if (liked) {
              toggleWishlist(product)
              return
            }
            requireProfileForAction(
              "Complete your profile to save items to your Wishlist",
              () => toggleWishlist(product)
            )
          }}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute top-2 left-2 z-10 w-8 h-8 rounded-full border shadow-sm flex items-center justify-center hover:scale-105 active:scale-95 transition ${
            liked
              ? "bg-[#173B65] border-[#173B65] text-white"
              : "bg-white/95 border-[#E5E7EB] text-[#6B7280] hover:text-[#173B65]"
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-white" : ""}`} />
        </button>

        {product.discountPercent && product.discountPercent > 0 ? (
          <span className="absolute top-2 right-2 z-10 bg-[#087F5B] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
            {product.discountPercent}% OFF
          </span>
        ) : product.category ? (
          <span className="absolute top-2 right-2 z-10 bg-[#173B65] text-white text-[9px] font-semibold px-2 py-0.5 rounded-full max-w-[80px] truncate">
            {product.category}
          </span>
        ) : null}

        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[#6B7280] bg-[#F3F6F9]">
            No Image
          </div>
        )}
      </div>

      {/* Layer 2: Product Name */}
      <div className="relative z-30 -mt-4 pt-5 pb-1.5 px-2.5 rounded-b-[18px] border border-t-0 border-[#E5B1C4] bg-[#F4C6D8] shadow-sm">
        <h3 className="text-xs font-semibold text-[#71334E] text-center leading-tight line-clamp-1">
          {product.name}
        </h3>
      </div>

      {/* Layer 3: Price and Discount */}
      <div className="relative z-20 -mt-4 pt-5 pb-1.5 px-2.5 rounded-b-[18px] border border-t-0 border-[#A7C2DF] bg-[#BFD7F0] shadow-sm flex items-center justify-center gap-1.5 whitespace-nowrap">
        <span className="text-sm font-extrabold text-[#173B65]">
          ₹{finalPrice.toLocaleString()}
        </span>
        {hasDiscount && (
          <span className="text-[10px] text-[#52677D] line-through">
            ₹{product.price.toLocaleString()}
          </span>
        )}
        {discountPercent > 0 && (
          <span className="shrink-0 rounded-full bg-[#087F5B] px-1.5 py-0.5 text-[8px] font-bold text-white">
            {discountPercent}% OFF
          </span>
        )}
      </div>

      {/* Layer 4: Rating and Stock */}
      <div className="relative z-10 -mt-4 pt-5 pb-2 px-3 rounded-b-[18px] border border-t-0 border-[#A0CBB1] bg-[#BFE3CC] shadow-sm flex items-center justify-between text-[10px] font-semibold text-[#245B3B]">
        <span className="flex items-center gap-0.5">
          <Star className="w-3 h-3 fill-[#245B3B] text-[#245B3B]" />
          4.8/5
        </span>
        <span>
          {typeof product.quantity === "number"
            ? `Stock ${product.quantity}`
            : "In Stock"}
        </span>
      </div>
    </Link>
  )
}
