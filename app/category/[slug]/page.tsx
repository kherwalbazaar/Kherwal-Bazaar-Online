import Link from "next/link"
import { getProductsByCategory } from "@/lib/getProducts"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import MiniHeader from "@/components/MiniHeader"
import ProductCard from "@/components/ProductCard"
import type { Metadata } from "next"

export const revalidate = 60

type Props = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return {
    title: `${slug} | KHERWAL BAZAAR`,
    description: `Buy ${slug} at best price`,
  }
}

export default async function CategoryProductPage({ params }: Props) {
  const { slug } = await params

  const categoryInfo = DEFAULT_CATEGORIES.find((c) => c.id === slug)
  const title = categoryInfo
    ? categoryInfo.name
    : slug.replace("-", " ").toUpperCase()

  const products = await getProductsByCategory(slug)

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader
        title={title}
        subtitle={`${products.length} products available`}
        backHref="/bazaar"
      />

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {products.length === 0 ? (
          <div className="text-center py-20 space-y-3">
            <p className="text-sm text-[#6B7280]">
              No products found in this category.
            </p>
            <Link
              href="/bazaar"
              className="inline-block bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
            >
              Browse Categories
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map((p, idx) => (
              <ProductCard key={`${p.slug}-${idx}`} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
