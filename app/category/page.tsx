import Link from "next/link"
import { getCategories } from "@/lib/googleSheet"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import MiniHeader from "@/components/MiniHeader"

export default async function CategoryPage() {
  const allCategories = DEFAULT_CATEGORIES.every((c) => Boolean(c.image))
    ? []
    : await getCategories()

  const displayCategories = DEFAULT_CATEGORIES.map((def) => {
    const match = allCategories.find(
      (c: any) =>
        (c.categorySlug && c.categorySlug.toLowerCase() === def.id) ||
        (c.slug && c.slug.toLowerCase() === def.id) ||
        (c.category && c.category.toLowerCase().replace(/\s+/g, "-") === def.id)
    )
    return {
      name: def.name,
      subtitle: def.subtitle,
      slug: def.id,
      image: def.image || (match ? match.image : ""),
    }
  })

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader title="All Categories" subtitle="Explore Kherwal Bazaar" backHref="/" />

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        <div className="grid grid-cols-3 gap-2.5">
          {displayCategories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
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
