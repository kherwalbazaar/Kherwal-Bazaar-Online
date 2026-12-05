import Link from "next/link"
import { DEFAULT_CATEGORIES } from "@/lib/constants"

type Category = {
    category: string
    categorySlug: string
    slug?: string
    image: string
}

export default function HomeCategories({
    categories,
}: {
    categories: Category[]
}) {
    // Define the EXACT 9 categories from the screenshot in order
    const defaultCategories = DEFAULT_CATEGORIES


    // Map defaults to API data to get images
    const displayCategories = defaultCategories.map(def => {
        // Find matching category in API (by slug or name check)
        const match = categories.find((c: any) =>
            (c.categorySlug && c.categorySlug.toLowerCase() === def.id) ||
            (c.slug && c.slug.toLowerCase() === def.id) ||
            (c.category && c.category.toLowerCase().replace(/\s+/g, "-") === def.id)
        )
        return {
            name: def.name,
            subtitle: def.subtitle,
            slug: def.id, // Keep the working slug for URL
            color: def.color,
            image: def.image || (match ? match.image : "") // Priority: Hardcoded > API > Empty
        }
    })

    return (
        <div className="w-full">
            <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-lg font-bold text-[#252B35]">Shop By Category</h2>
                <Link href="/category" className="text-sm font-semibold text-[#173B65] hover:underline">View All</Link>
            </div>
            <div className="flex overflow-x-auto gap-3 pb-4 scrollbar-hide -mx-4 px-4">
                {displayCategories.map((cat) => (
                    <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        className={`flex-shrink-0 w-36 ${cat.color} rounded-xl p-3 text-center text-white shadow-md transform active:scale-95 transition-all duration-200 flex flex-col items-center justify-center`}
                    >
                        {/* Image Container with Ring */}
                        <div className="relative w-16 h-16 mb-2 rounded-full bg-white/20 p-1">
                            <div className="w-full h-full rounded-full overflow-hidden bg-white ring-2 ring-white/30 shadow-inner">
                                {cat.image ? (
                                    <img
                                        src={cat.image}
                                        alt={cat.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-lg">
                                        {cat.name.charAt(0)}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Typography */}
                        <h3 className="text-sm font-bold tracking-wide drop-shadow-sm leading-tight">
                            {cat.name}
                        </h3>
                        <p className="text-[10px] text-white/90 font-medium leading-none mt-1 opacity-90">
                            {cat.subtitle}
                        </p>
                    </Link>
                ))}
            </div>
        </div>
    )
}
