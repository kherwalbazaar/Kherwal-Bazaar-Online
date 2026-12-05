import { generateMetadata } from "@/lib/metadata"
import { getNewArrivals } from "@/lib/getProducts"
import { getCategories } from "@/lib/googleSheet"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import HomeClient from "@/components/HomeClient"

export const metadata = generateMetadata("home")

export default async function HomePage() {
  const [allNewArrivals, categories] = await Promise.all([
    getNewArrivals(15),
    DEFAULT_CATEGORIES.every((c) => Boolean(c.image))
      ? Promise.resolve([])
      : getCategories(),
  ])
  const newArrivals = allNewArrivals
    .filter((p) => p.name && p.image && p.price > 0)
    .slice(0, 10)

  const homeStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "KHERWAL BAZAAR - Home",
    description:
      "Official homepage of SMS and JDK community featuring member directory, cultural activities, and Jatra opera information",
    url: "https://kherwalbazaar.in",
    mainEntity: {
      "@type": "Organization",
      name: "KHERWAL BAZAAR",
      memberOf: { "@type": "Organization", name: "Santali Community" },
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://kherwalbazaar.in" },
      ],
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData) }}
      />
      <HomeClient newArrivals={newArrivals} categories={categories} />
    </>
  )
}
