import Link from "next/link"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import { getCategories } from "@/lib/googleSheet"
import StorefrontHeader from "@/components/StorefrontHeader"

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
      <StorefrontHeader showSearch={false} showLocation={false} />

      {/* White Rounded Sheet with 3-Column Category Grid */}
      <div className="flex-1 border-t border-[#DCE3EC] bg-[#F3F6F9] px-4 pt-2 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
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
              className="group flex flex-col select-none rounded-[18px] drop-shadow-[0_3px_8px_rgba(23,59,101,0.10)] transition duration-200 hover:-translate-y-0.5 hover:drop-shadow-[0_6px_14px_rgba(23,59,101,0.14)]"
            >
              <div className="relative z-10 aspect-square overflow-hidden rounded-[18px] border border-[#E5E7EB] bg-white shadow-[0_3px_10px_rgba(23,59,101,0.10)]">
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#F3F6F9] text-lg font-bold text-[#173B65]">
                    {cat.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="relative z-0 -mt-3 rounded-b-[18px] border border-t-0 border-[#E5B1C4] bg-[#F4C6D8] px-2 pt-4 pb-2 shadow-sm">
                <h3 className="line-clamp-1 text-center text-xs font-semibold leading-tight text-[#71334E]">
                  {cat.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
