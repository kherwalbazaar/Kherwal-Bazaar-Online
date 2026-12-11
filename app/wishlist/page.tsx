"use client"

import Link from "next/link"
import { Heart, Sparkles, ShoppingCart, LogIn, Loader2 } from "lucide-react"
import { useApp } from "@/components/AppProvider"
import ProductCard from "@/components/ProductCard"

export default function WishlistPage() {
  const {
    wishlist,
    addToCart,
    toggleWishlist,
    isAuthenticated,
    hydrated,
    setAuthDialogOpen,
  } = useApp()

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Top Brand Header */}
      <div className="px-4 pt-4 pb-5 flex items-center text-white">
        <div>
          <h1 className="text-lg font-bold leading-tight">My Wishlist</h1>
          <p className="text-xs text-white/80">
            {!hydrated
              ? "Loading..."
              : isAuthenticated
                ? `${wishlist.length} saved ${wishlist.length === 1 ? "item" : "items"}`
                : "Sign in to save your favorites"}
          </p>
        </div>
      </div>

      {/* White Rounded Sheet */}
      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {!hydrated ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#173B65]" />
          </div>
        ) : !isAuthenticated ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-white border border-[#E5E7EB] text-[#173B65] flex items-center justify-center shadow-xs">
              <Heart className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-[#252B35]">
              Sign in to save favorites
            </h2>
            <p className="text-xs text-[#6B7280] max-w-[250px] mx-auto leading-relaxed">
              Login with your Google account to save your favorite items and access them anytime.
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
                href="/new-arrivals"
                className="inline-flex items-center gap-1.5 bg-white border border-[#E5E7EB] hover:bg-[#F3F6F9] text-[#173B65] text-xs font-semibold px-5 py-2.5 rounded-full shadow-xs transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Explore New Arrivals
              </Link>
            </div>
          </div>
        ) : wishlist.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#F3F6F9] text-[#173B65] flex items-center justify-center">
              <Heart className="w-8 h-8" />
            </div>
            <h2 className="text-base font-bold text-[#252B35]">
              No favorites saved yet
            </h2>
            <p className="text-xs text-[#6B7280] max-w-[240px] mx-auto leading-relaxed">
              Tap the heart icon on any product to save it here for quick access later.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              <Link
                href="/new-arrivals"
                className="inline-flex items-center gap-1.5 bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-sm transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Explore New Arrivals
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {wishlist.map((product) => (
              <div key={product.slug} className="flex flex-col gap-1.5">
                <ProductCard product={product} />
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, 1)
                    toggleWishlist(product)
                  }}
                  className="w-full py-2 rounded-xl bg-[#087F5B] hover:bg-[#066749] text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Move to Cart
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
