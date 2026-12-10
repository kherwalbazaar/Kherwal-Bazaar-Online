import { getNewArrivals } from "@/lib/getProducts"
import { generateMetadata } from "@/lib/metadata"
import MiniHeader from "@/components/MiniHeader"
import ProductCard from "@/components/ProductCard"

export const metadata = generateMetadata("new-arrivals")

export default async function NewArrivalsPage() {
  const allProducts = await getNewArrivals(20)
  const sortedProducts = allProducts
    .filter((p) => p.name && p.image && p.price > 0)
    .slice(0, 16)

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader
        title="New Arrivals"
        subtitle="Latest collection products"
        backHref="/"
      />

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {sortedProducts.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm text-[#6B7280]">
              No products available at the moment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {sortedProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
