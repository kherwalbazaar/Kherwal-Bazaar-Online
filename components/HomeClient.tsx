"use client"

import Link from "next/link"
import {
  Shirt,
  Sparkles,
  Smile,
  LayoutGrid,
  Gift,
} from "lucide-react"
import type { Product } from "@/lib/getProducts"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import ProductCard from "./ProductCard"
import StorefrontHeader from "./StorefrontHeader"

type CategoryItem = {
  category: string
  categorySlug: string
  slug?: string
  image: string
}

export default function HomeClient({
  newArrivals,
  categories,
}: {
  newArrivals: Product[]
  categories: CategoryItem[]
}) {
  const mergedCategories = DEFAULT_CATEGORIES.map((def) => {
    const match = categories.find(
      (c) =>
        (c.categorySlug && c.categorySlug.toLowerCase() === def.id) ||
        (c.slug && c.slug.toLowerCase() === def.id) ||
        (c.category && c.category.toLowerCase().replace(/\s+/g, "-") === def.id)
    )
    return {
      ...def,
      image: def.image || (match ? match.image : ""),
    }
  })
  const quickShortcuts = [
    { label: "Man", href: "/category/man", categoryId: "man", icon: Shirt },
    { label: "Woman", href: "/category/women", categoryId: "women", icon: Sparkles },
    { label: "Kids", href: "/category/kids", categoryId: "kids", icon: Smile },
    { label: "More", href: "/category", icon: LayoutGrid },
  ]
  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <StorefrontHeader />

      {/* White Rounded Content Sheet */}
      <div className="flex-1 border-t border-[#DCE3EC] bg-[#F3F6F9] px-4 pt-2 pb-6 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {/* 4 Quick Category Cards */}
        <div className="grid grid-cols-4 gap-2.5 mb-5">
          {quickShortcuts.map((item) => {
            const category = item.categoryId
              ? mergedCategories.find((cat) => cat.id === item.categoryId)
              : undefined
            const Icon = item.icon
            return (
              <Link
                key={item.label}
                href={item.href}
                className="group flex min-w-0 flex-col select-none drop-shadow-[0_2px_6px_rgba(23,59,101,0.10)] transition duration-200 hover:-translate-y-0.5"
              >
                <div className="relative z-10 aspect-square w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(23,59,101,0.10)]">
                  {category?.image ? (
                    <img
                      src={category.image}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#F3F6F9] text-[#173B65]">
                      <Icon className="h-5 w-5 stroke-[1.8]" />
                    </div>
                  )}
                </div>
                <div className="relative z-0 -mt-2 rounded-b-xl border border-t-0 border-[#E5B1C4] bg-[#F4C6D8] px-1 pt-3 pb-1 shadow-sm">
                  <span className="block truncate text-center text-[10px] font-semibold leading-tight text-[#71334E]">
                    {item.label}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

        {/* Promotional Banner */}
        <Link
          href="/new-arrivals"
          className="block mb-5 rounded-2xl overflow-hidden bg-[#173B65] p-4 text-white shadow-md relative"
        >
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/5" />
          <div className="absolute right-8 -bottom-8 w-20 h-20 rounded-full bg-[#087F5B]/30" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <Gift className="w-7 h-7 text-white" />
            </div>

            <div className="flex-1 min-w-0 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                Kherwal Bazaar Special
              </div>
              <div className="text-sm font-bold leading-snug mt-0.5">
                Festive Shopping Gift
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1.5 bg-[#087F5B] px-2.5 py-0.5 rounded-lg shadow-sm">
                <span className="text-[10px] font-semibold uppercase">Offer</span>
                <span className="text-sm font-extrabold">₹1000+</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-2.5 pt-2 border-t border-white/15 overflow-hidden">
            <div className="animate-scroll whitespace-nowrap text-[11px] font-medium text-white/95">
              OFFER ଅଫର୍ OFFER ଦୀପାବଳୀ ଉପଲକ୍ଷେ 1000 ଟଙ୍କାର Shopping ଉପରେ ଆକର୍ଷଣୀୟ ଉପହାର । 🎉🎊
            </div>
          </div>
        </Link>

        {/* Recommended for you / New Arrivals */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#252B35]">
              Recommended for you
            </h2>
            <Link
              href="/new-arrivals"
              className="text-xs font-semibold text-[#173B65] hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.slug} product={p} compact />
            ))}
          </div>
        </section>

        {/* Shop By Category Grid Preview */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#252B35]">
              Shop By Category
            </h2>
            <Link
              href="/bazaar"
              className="text-xs font-semibold text-[#173B65] hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {mergedCategories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.id}`}
                className="group flex flex-col select-none rounded-2xl drop-shadow-[0_2px_6px_rgba(23,59,101,0.10)] transition duration-200 hover:-translate-y-0.5 hover:drop-shadow-[0_5px_10px_rgba(23,59,101,0.14)]"
              >
                <div className="relative z-10 aspect-square overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_2px_8px_rgba(23,59,101,0.10)]">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#F3F6F9] font-bold text-[#173B65]">
                      {cat.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="relative z-0 -mt-2.5 rounded-b-2xl border border-t-0 border-[#E5B1C4] bg-[#F4C6D8] px-1.5 pt-3.5 pb-1.5 shadow-sm">
                  <h3 className="line-clamp-1 text-center text-[11px] font-semibold leading-tight text-[#71334E]">
                    {cat.name}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
