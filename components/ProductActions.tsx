"use client"

import { Heart, ShoppingCart, Zap } from "lucide-react"
import type { Product } from "@/lib/getProducts"
import { useApp } from "./AppProvider"
import WhatsAppIcon from "./WhatsAppIcon"

export default function ProductActions({
  product,
  waLink,
}: {
  product: Product
  waLink: string
}) {
  const {
    addToCart,
    setCartOpen,
    setCheckoutItems,
    isWishlisted,
    toggleWishlist,
    requireProfileForAction,
  } = useApp()
  const liked = isWishlisted(product.slug)

  const handleWishlist = () => {
    if (liked) {
      toggleWishlist(product)
      return
    }
    requireProfileForAction(
      "Complete your profile to save items to your Wishlist",
      () => toggleWishlist(product)
    )
  }

  const handleAddToCart = () => {
    requireProfileForAction(
      "Complete your profile to add items to your Cart",
      () => {
        addToCart(product, 1)
        setCartOpen(true)
      }
    )
  }

  const handleBuyOnline = () => {
    requireProfileForAction(
      "Complete your profile to proceed to Buy Online",
      () => {
        addToCart(product, 1)
        setCheckoutItems([
          {
            slug: product.slug,
            name: product.name,
            price: product.price,
            sellingPrice: product.sellingPrice,
            image: product.image,
            qty: 1,
            category: product.category,
          },
        ])
      }
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition ${
            liked
              ? "border-[#173B65] bg-[#173B65] text-white"
              : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#173B65] hover:text-[#173B65]"
          }`}
        >
          <Heart className={`w-5 h-5 ${liked ? "fill-white" : ""}`} />
        </button>

        <button
          type="button"
          onClick={handleAddToCart}
          className="flex-1 h-11 rounded-xl border border-[#173B65] text-[#173B65] bg-white hover:bg-[#F3F6F9] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
        >
          <ShoppingCart className="w-4 h-4" />
          Add to Cart
        </button>

        <button
          type="button"
          onClick={handleBuyOnline}
          className="flex-1 h-11 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm transition"
        >
          <Zap className="w-4 h-4" />
          Buy Online
        </button>
      </div>

      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full h-11 rounded-xl bg-[#087F5B] hover:bg-[#066749] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
      >
        <WhatsAppIcon className="w-4 h-4" />
        Order via WhatsApp
      </a>
    </div>
  )
}
