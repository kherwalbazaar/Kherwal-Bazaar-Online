import type { Metadata } from "next"

export interface PageMetadata {
  title: string
  description: string
  keywords: string[]
  ogImage?: string
  ogType?: string
  structuredData?: object
  canonical?: string
}

// Dynamic product metadata generator removed as it relied on static products. 
// Use getProductBySlug in page components instead.

export const siteConfig = {
  name: "KHERWAL BAZAAR",
  shortName: "Kherwal Bazaar",
  description:
    "Official shopping website of KHERWAL BAZAAR — your trusted garments and printing hub in Bahanada, Khunta, Mayurbhanj. Shop quality clothing, printing materials, and more at affordable prices.",
  address: "KHERWAL BAZAAR, Bahanada, Khunta, Mayurbhanj, Odisha, India - 757036",

  url: "https://www.kherwalbazaar.in",
  ogImage: "https://ik.imagekit.io/kherwalbazaar/New%20LogoDF.jpg?updatedAt=1765809370209",
  creator: "KHERWAL BAZAAR Community",
  phone: "+91-9437640273",
  email: "contact@adimlahahmandwa.org",
  keywords: [
    "KHERWAL BAZAAR",
    "Bahanada",
    "Khunta",
    "Mayurbhanj",
    "Santali community",
    "Jatra opera",
    "Tribal culture",
    "Community organization",
    "Cultural heritage",
    "Odisha",
    "Santal tribe",
    "Folk theater",
    "Community unity",
    "Traditional arts",
  ],
}

export const pageMetadata: Record<string, PageMetadata> = {
  home: {
    title: "KHERWAL BAZAAR - Online Shopping Destination",
    description:
      "Shop garments, accessories, and printing services at KHERWAL BAZAAR, Bahanada, Khunta, Mayurbhanj. Enjoy quality products, easy ordering, and fast delivery.",
    keywords: [
      "KHERWAL BAZAAR",
      "Online shopping",
      "Garments",
      "Accessories",
      "Printing services",
      "Bahanada",
      "Khunta",
      "Mayurbhanj",
    ],
    ogType: "website",
    structuredData: {
      "@context": "https://schema.org",
      "@type": "Store",
      name: "KHERWAL BAZAAR",
      description:
        "Online shopping platform offering garments, accessories, and printing services in Bahanada, Khunta, Mayurbhanj. Quality products with fast delivery.",
      url: "https://www.kherwalbazaar.in",
      logo: siteConfig.ogImage,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bahanada",
        addressRegion: "Khunta",
        addressCountry: "India",
        postalCode: "757036",
      },
    },
  },

  "member-fee": {
    title: "Member Fee Information - ₹3000 Community Contribution | KHERWAL BAZAAR",
    description:
      "Learn about KHERWAL BAZAAR membership fees. ₹3000 per member contribution supports community activities, Jatra opera productions, and cultural programs in Bahanada, Khunta, Mayurbhanj.",
    keywords: ["membership fee", "community contribution", "₹3000 fee", "member payment", "community funding"],
    ogType: "article",
  },


  "new-arrivals": {
    title: "New Arrivals - Latest Products | KHERWAL BAZAAR",
    description:
      "Discover the newest products at KHERWAL BAZAAR. Browse latest garments, accessories, books, and traditional items, sorted from newest to oldest.",
    keywords: ["new arrivals", "latest products", "recent items", "fresh arrivals"],
    ogType: "website",
  },
  products: {
    title: "All Products - KHERWAL BAZAAR",
    description:
      "Explore all products available at KHERWAL BAZAAR including garments, accessories, and printing services. Shop online with ease and get fast delivery.",
    keywords: ["all products", "garments", "accessories", "printing", "shopping online"],
    ogType: "website",
  },
}

export function generateMetadata(pageKey: string, customData?: Partial<PageMetadata>): Metadata {
  const page = pageMetadata[pageKey] || pageMetadata.home
  const merged = { ...page, ...customData }

  const rawOg = merged.ogImage || siteConfig.ogImage
  const isAbsolute = /^https?:\/\//i.test(rawOg || "")
  const ogImageUrl = isAbsolute ? (rawOg as string) : `${siteConfig.url}${rawOg}`
  const pageUrl = merged.canonical || `${siteConfig.url}/${pageKey === "home" ? "" : pageKey}`

  return {
    title: merged.title,
    description: merged.description,
    keywords: merged.keywords.join(", "),
    authors: [{ name: siteConfig.creator }],
    creator: siteConfig.creator,
    publisher: siteConfig.name,

    openGraph: {
      type: (merged.ogType as any) || "website",
      locale: "en_IN",
      url: pageUrl,
      title: merged.title,
      description: merged.description,
      siteName: siteConfig.name,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${siteConfig.name} - ${merged.title}`,
          type: "image/png",
        },
        {
          url: ogImageUrl,
          width: 800,
          height: 600,
          alt: `${siteConfig.name} Logo`,
          type: "image/png",
        },
      ],
      // Additional Open Graph properties for better social sharing
      emails: [siteConfig.email],
      phoneNumbers: [siteConfig.phone],
      countryName: "India",
      // Custom properties for community information
      tags: merged.keywords,
    },

    twitter: {
      card: "summary_large_image",
      site: "@smsandjdk",
      creator: "@smsandjdk",
      title: merged.title,
      description: merged.description,
      images: [
        {
          url: ogImageUrl,
          alt: `${siteConfig.name} - ${merged.title}`,
          width: 1200,
          height: 630,
        },
      ],
    },

    // Facebook specific meta tags
    other: {
      "fb:app_id": "your-facebook-app-id",
      "og:site_name": siteConfig.name,
      "og:locale": "en_IN",
      "og:locale:alternate": "hi_IN",
      "og:street-address": "Bahanada Village",
      "og:locality": "Khunta",
      "og:region": "Mayurbhanj",
      "og:postal-code": "757036",
      "og:country-name": "India",
      "og:email": siteConfig.email,
      "og:phone_number": siteConfig.phone,
      "og:latitude": "21.9270",
      "og:longitude": "86.7470",
      // WhatsApp specific
      "whatsapp:title": merged.title,
      "whatsapp:description": merged.description,
      "whatsapp:image": ogImageUrl,
      // Telegram specific
      "telegram:title": merged.title,
      "telegram:description": merged.description,
      "telegram:image": ogImageUrl,
      // LinkedIn specific
      "linkedin:title": merged.title,
      "linkedin:description": merged.description,
      "linkedin:image": ogImageUrl,
    },

    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },

    verification: {
      google: "your-google-verification-code",
      yandex: "your-yandex-verification-code",
    },

    alternates: {
      canonical: pageUrl,
    },

    category: "Community Organization",
  }
}

export function generateStructuredData(pageKey: string): string {
  const page = pageMetadata[pageKey]
  if (!page?.structuredData) return ""

  return JSON.stringify(page.structuredData)
}

// Enhanced Open Graph data generator for social sharing
export function generateOpenGraphData(pageKey: string, customData?: any) {
  const page = pageMetadata[pageKey] || pageMetadata.home
  const rawOg = page.ogImage || siteConfig.ogImage
  const isAbsolute = /^https?:\/\//i.test(rawOg || "")
  const ogImageUrl = isAbsolute ? (rawOg as string) : `${siteConfig.url}${rawOg}`

  return {
    title: page.title,
    description: page.description,
    url: `${siteConfig.url}/${pageKey === "home" ? "" : pageKey}`,
    siteName: siteConfig.name,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${siteConfig.name} - Community Logo`,
      },
    ],
    locale: "en_IN",
    type: page.ogType || "website",
    // Community specific data
    community: {
      name: siteConfig.name,
      address: siteConfig.address,
      phone: siteConfig.phone,
      email: siteConfig.email,
      description: siteConfig.description,
    },
    ...customData,
  }
}

// Utility function to create dynamic metadata for member pages
export function generateMemberMetadata(memberName: string, memberData?: any): Metadata {
  return generateMetadata("all-members", {
    title: `${memberName} - SMS and JDK Community Member`,
    description: `Profile of ${memberName}, active member of SMS and JDK community in Bahanada, Khunta, Mayurbhanj. View member details, contribution status, and community participation in Santali cultural activities.`,
    keywords: [memberName, "community member", "Santali community", "member profile", "SMS and JDK"],
  })
}

// SEO-friendly URL generator
export function generateSEOUrl(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
}

// Social media sharing URLs generator
export function generateSocialSharingUrls(pageKey: string, customTitle?: string, customDescription?: string) {
  const page = pageMetadata[pageKey] || pageMetadata.home
  const title = customTitle || page.title
  const description = customDescription || page.description
  const url = `${siteConfig.url}/${pageKey === "home" ? "" : pageKey}`
  const encodedTitle = encodeURIComponent(title)
  const encodedDescription = encodeURIComponent(description)
  const encodedUrl = encodeURIComponent(url)

  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedTitle}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    email: `mailto:?subject=${encodedTitle}&body=${encodedDescription}%0A%0A${encodedUrl}`,
  }
}
