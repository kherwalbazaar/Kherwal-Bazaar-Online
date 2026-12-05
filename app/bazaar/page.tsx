import Link from "next/link"
import { BadgePercent, Shirt, Store } from "lucide-react"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import { getCategories } from "@/lib/googleSheet"

export const revalidate = 60

export default async function BazaarHubPage() {
  const apiCategories = DEFAULT_CATEGORIES.every((c) => Boolean(c.image))
    ? []
    : await getCategories()

  const displayCategories = DEFAULT_CATEGORIES.map((def) => {
    const match = apiCategories.find(
      (c: any) =>
        (c.categorySlug && c.categorySlug.toLowerCase() === def.id) ||
        (c.slug && c.slug.toLowerCase() === def.id) ||
        (c.category && c.category.toLowerCase().replace(/\s+/g, "-") === def.id)
    )
    return {
      ...def,
      image: def.image || (match ? match.image : ""),
    }
  })

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Brand Top Bar */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-start">
        <Link href="/" className="flex items-center gap-2 text-white">
          <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
            <Store className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-wide leading-none">
              KHERWAL
            </div>
            <div className="text-[11px] font-medium text-white/80 leading-tight">
              Bazaar
            </div>
          </div>
        </Link>
      </div>

      {/* Hero Shopping Card & 2-Column Quick Actions */}
      <div className="px-4 pb-4 space-y-3">
        <div className="bg-white rounded-2xl p-4 shadow-md border border-[#E5E7EB]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1">
              <h1 className="text-base font-extrabold text-[#173B65] leading-snug">
                Shop Fresh Kherwal Fashion!
              </h1>
              <p className="text-[11px] text-[#6B7280] mt-1 leading-relaxed">
                Explore traditional handloom &amp; modern garments with quick online checkout.
              </p>
            </div>
            <div className="w-20 h-20 rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] flex items-center justify-center shrink-0">
              <Shirt className="w-10 h-10 text-[#173B65]" />
            </div>
          </div>

          <Link
            href="/new-arrivals"
            className="mt-3 block w-full bg-[#173B65] hover:bg-[#122E50] text-white text-center text-sm font-semibold py-2.5 rounded-xl shadow-sm transition"
          >
            Shop New Arrivals
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/new-arrivals"
            className="bg-white rounded-xl py-3 px-3 shadow-sm border border-[#E5E7EB] flex items-center justify-center gap-2 hover:bg-[#F3F6F9] transition"
          >
            <BadgePercent className="w-5 h-5 text-[#087F5B] shrink-0" />
            <span className="text-xs font-semibold text-[#252B35]">
              Monthly Promo
            </span>
          </Link>

          <Link
            href="/category"
            className="bg-white rounded-xl py-3 px-3 shadow-sm border border-[#E5E7EB] flex items-center justify-center gap-2 hover:bg-[#F3F6F9] transition"
          >
            <Shirt className="w-5 h-5 text-[#173B65] shrink-0" />
            <span className="text-xs font-semibold text-[#252B35]">
              All Garments
            </span>
          </Link>
        </div>
      </div>

      {/* White Rounded Sheet with 3-Column Category Grid */}
      <div className="flex-1 bg-white rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-[#252B35]">
            Bazaar Categories
          </h2>
          <Link
            href="/category"
            className="text-xs font-semibold text-[#173B65] hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {displayCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.id}`}
              className="bg-white rounded-xl p-1.5 border border-[#E5E7EB] shadow-xs hover:shadow-md hover:border-[#173B65]/30 transition flex flex-col"
            >
              <div className="aspect-square rounded-lg overflow-hidden bg-[#F3F6F9]">
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#173B65] font-bold text-lg">
                    {cat.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="bg-[#173B65] text-white text-[11px] font-semibold py-1.5 px-1 rounded-lg text-center mt-1.5 truncate">
                {cat.name}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
