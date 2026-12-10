import MiniHeader from "@/components/MiniHeader"
import ProductCard from "@/components/ProductCard"
import ProductActions from "@/components/ProductActions"
import ProductCategoryTabs from "@/components/ProductCategoryTabs"
import { notFound } from "next/navigation"
import {
  getProductBySlug,
  getProducts,
  type Product,
} from "@/lib/getProducts"
import { siteConfig } from "@/lib/metadata"
import type { Metadata } from "next"
import { Star, ShieldCheck } from "lucide-react"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)

  const title = product
    ? `${product.name} - KHERWAL BAZAAR`
    : "Product Not Found - KHERWAL BAZAAR"
  const description = product
    ? `Buy ${product.name} at KHERWAL BAZAAR. Order via WhatsApp.`
    : "The product you’re looking for is not available at the moment."

  const url = `${siteConfig.url}/product/${slug}`
  const ogImage = product
    ? product.image?.startsWith("http")
      ? product.image
      : `${siteConfig.url}${product.image || ""}`
    : siteConfig.ogImage

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: siteConfig.name,
      title,
      description,
      images: ogImage
        ? [
            {
              url: ogImage,
              width: 1200,
              height: 630,
              alt: product ? product.name : "Product image",
            },
          ]
        : undefined,
    },
    other: {
      "og:type": "product",
      "og:image:width": "1200",
      "og:image:height": "630",
    },
    twitter: { card: "summary_large_image" },
  }
}

type Props = {
  params: Promise<{ slug: string }>
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const allProducts = await getProducts()
  const product = allProducts.find((p) => p.slug === slug)

  if (!product) {
    notFound()
  }

  const catSlug = product.category
    ? product.category.toLowerCase().trim()
    : "default"

  const phone = "9583252256"
  const pageUrl = `${siteConfig.url}/product/${slug}#details`
  const message = encodeURIComponent(
    `Hello, I want to buy this product.\n\nProduct: ${product.name}\nPrice: ₹${product.sellingPrice ?? product.price}\nProducts Link: ${pageUrl}`
  )
  const waLink = `https://wa.me/91${phone}?text=${message}`

  let related: Product[] = []
  if (product.category) {
    const targetCat = product.category.toLowerCase().trim()
    related = allProducts.filter(
      (p) =>
        p.slug !== product.slug &&
        p.category?.toLowerCase().trim() === targetCat
    )
  }

  if (related.length < 3) {
    const others = allProducts.filter(
      (p) => p.slug !== product.slug && !related.find((r) => r.slug === p.slug)
    )
    related = [...related, ...others].slice(0, 10)
  }
  related = related.slice(0, 10)

  const finalPrice = product.sellingPrice ?? product.price
  const discountPercent =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : product.sellingPrice && product.sellingPrice < product.price
        ? Math.round(((product.price - finalPrice) / product.price) * 100)
        : 0

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      <MiniHeader
        title={product.name}
        subtitle={product.category || "Kherwal Bazaar"}
        backHref={product.category ? `/category/${catSlug}` : "/"}
      />

      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] space-y-5">
        <div id="details" className="space-y-4">
          <div className="flex flex-col">
            {/* Layer 1: Product Image */}
            <div className="relative z-40 rounded-[18px] overflow-hidden bg-white border border-[#E5E7EB] shadow-[0_3px_10px_rgba(23,59,101,0.10)]">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-72 object-contain p-3"
              />
            </div>

            {/* Layer 2: Product Name */}
            <div className="relative z-30 -mt-4 pt-6 pb-3 px-4 rounded-b-[18px] border border-t-0 border-[#E5B1C4] bg-[#F4C6D8] shadow-sm">
              <h1 className="text-lg font-extrabold text-[#71334E] leading-snug text-center">
                {product.name}
              </h1>
            </div>

            {/* Layer 3: Price */}
            <div className="relative z-20 -mt-4 pt-6 pb-3 px-4 rounded-b-[18px] border border-t-0 border-[#A7C2DF] bg-[#BFD7F0] shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span className="text-2xl font-extrabold text-[#173B65]">
                    ₹{finalPrice.toLocaleString()}
                  </span>
                  {product.sellingPrice && product.sellingPrice < product.price && (
                    <span className="text-sm text-[#52677D] line-through">
                      ₹{product.price.toLocaleString()}
                    </span>
                  )}
                </div>
                {discountPercent > 0 && (
                  <span className="shrink-0 rounded-full bg-[#087F5B] px-2.5 py-1 text-[10px] font-bold text-white">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>
            </div>

            {/* Layer 4: Rating and Stock */}
            <div className="relative z-10 -mt-4 pt-6 pb-3 px-4 rounded-b-[18px] border border-t-0 border-[#A0CBB1] bg-[#BFE3CC] shadow-sm flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold text-[#245B3B]">
              <span className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#245B3B] text-[#245B3B]" />
                4.8
              </span>
              <span>
                {typeof product.quantity === "number"
                  ? `Stock ${product.quantity}`
                  : "In Stock"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-3.5">
            <h2 className="text-xs font-bold text-[#252B35] mb-1">Description</h2>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Experience premium quality with our {product.name}. Designed for
              comfort and style, this item is a great addition to your collection.
              {product.category
                ? ` Part of our curated ${product.category} range.`
                : ""}
            </p>
            <div className="mt-2.5 pt-2 border-t border-[#E5E7EB] flex items-center gap-1.5 text-[11px] text-[#087F5B] font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Fast delivery available in Mayurbhanj & nearby areas.
            </div>
          </div>

          <ProductActions product={product} waLink={waLink} />
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="pt-2">
            <h2 className="text-base font-bold text-[#252B35] mb-3">
              Related Products
            </h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
              {related.map((rp) => (
                <ProductCard key={rp.slug} product={rp} compact />
              ))}
            </div>
          </div>
        )}

        {/* Category Tabs below Related Products */}
        <ProductCategoryTabs
          products={allProducts}
          initialCategory={product.category}
          currentSlug={product.slug}
        />
      </div>
    </div>
  )
}
