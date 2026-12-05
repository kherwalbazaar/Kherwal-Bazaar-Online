"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import type { Product } from "@/lib/getProducts"
import ProductCard from "./ProductCard"

export default function ProductCategoryTabs({
  products,
  initialCategory,
  currentSlug,
}: {
  products: Product[]
  initialCategory?: string
  currentSlug: string
}) {
  const normalizedInitial = initialCategory?.toLowerCase().trim()
  const matchedDefault = DEFAULT_CATEGORIES.find(
    (c) =>
      c.id === normalizedInitial ||
      c.name.toLowerCase() === normalizedInitial
  )

  const [activeTab, setActiveTab] = useState<string>(
    matchedDefault ? matchedDefault.id : DEFAULT_CATEGORIES[0].id
  )

  const activeCategory =
    DEFAULT_CATEGORIES.find((c) => c.id === activeTab) ?? DEFAULT_CATEGORIES[0]

  const tabProducts = useMemo(() => {
    const target = activeTab.toLowerCase().trim()
    return products
      .filter(
        (p) =>
          p.slug !== currentSlug &&
          p.image &&
          p.price > 0 &&
          (p.category?.toLowerCase().trim() === target ||
            p.categorySlug?.toLowerCase().trim() === target)
      )
      .slice(0, 8)
  }, [products, activeTab, currentSlug])

  return (
    <section className="pt-2">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-[#252B35]">Browse Categories</h2>
        <Link
          href={`/category/${activeCategory.id}`}
          className="text-xs font-semibold text-[#173B65] hover:underline"
        >
          View All
        </Link>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 -mx-4 px-4">
        {DEFAULT_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeTab
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveTab(cat.id)}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                isActive
                  ? "bg-[#173B65] text-white border-[#173B65] shadow-sm"
                  : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB] hover:border-[#173B65]"
              }`}
            >
              {cat.image && (
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-4 h-4 rounded-full object-cover bg-white"
                />
              )}
              <span>{cat.name}</span>
            </button>
          )
        })}
      </div>

      {/* Selected Category Products */}
      {tabProducts.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
          {tabProducts.map((p) => (
            <ProductCard key={p.slug} product={p} compact />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-4 text-center">
          <p className="text-xs text-[#6B7280]">
            Explore all items in {activeCategory.name}.
          </p>
          <Link
            href={`/category/${activeCategory.id}`}
            className="inline-block mt-2 text-xs font-semibold text-[#173B65] hover:underline"
          >
            Open {activeCategory.name} →
          </Link>
        </div>
      )}
    </section>
  )
}
