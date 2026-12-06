import type React from "react"
import type { Metadata, Viewport } from "next"
import "./globals.css"
import HeaderWrapper from "@/components/HeaderWrapper"
import BottomNavigation from "@/components/BottomNavigation"
import Footer from "@/components/Footer"
import OnboardingAuthGate from "@/components/OnboardingAuthGate"
import StepProfileModal from "@/components/StepProfileModal"
import PwaPrompt from "@/components/PwaPrompt"
import { AppProvider } from "@/components/AppProvider"
import GlobalDrawers from "@/components/GlobalDrawers"
import { generateMetadata as generatePageMetadata, siteConfig } from "@/lib/metadata"

// Revalidate cached data every 60 seconds for fast client navigation
export const revalidate = 60

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#173B65" },
    { media: "(prefers-color-scheme: dark)", color: "#173B65" },
  ],
}

export const metadata: Metadata = {
  ...generatePageMetadata("home"),
  metadataBase: new URL(siteConfig.url),
  manifest: "/manifest.json",
  icons: {
    icon: [
      {
        url: siteConfig.ogImage,
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: siteConfig.ogImage,
        sizes: "16x16",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: siteConfig.ogImage,
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: siteConfig.ogImage,
  },
  other: {
    "msapplication-TileColor": "#173B65",
    "msapplication-config": "/browserconfig.xml",
    // Enhanced Open Graph tags for better social sharing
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
    // Social platform specific tags
    "twitter:site": "@adimlahahmandwa",
    "twitter:creator": "@adimlahahmandwa",
    "fb:app_id": "your-facebook-app-id",
    // WhatsApp specific
    "whatsapp:title": siteConfig.name,
    "whatsapp:description": siteConfig.description,
    "whatsapp:image": `${siteConfig.url}${siteConfig.ogImage}`,
  },
  generator: "v0.dev",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const buildId =
    process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.NEXT_BUILD_ID ||
    (process.env.NODE_ENV !== "production" ? "dev" : "")
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "KHERWAL BAZAAR",
    alternateName: "KHERWAL BAZAAR Community",
    description:
      "Online and Offline Shopping Platform.",
    url: siteConfig.url,
    logo: siteConfig.ogImage,
    image: siteConfig.ogImage,
    telephone: siteConfig.phone,
    email: siteConfig.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Bahanada Village",
      addressLocality: "Khunta",
      addressRegion: "Mayurbhanj",
      postalCode: "757036",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: "21.9270",
      longitude: "86.7470",
    },
    foundingDate: "2020",
    foundingLocation: {
      "@type": "Place",
      name: "Bahanada, Khunta, Mayurbhanj, Odisha, India",
    },
    memberOf: {
      "@type": "Organization",
      name: "Santali Tribal Community",
    },
    knowsAbout: [
      "Santali Culture",
      "Jatra Opera",
      "Tribal Arts",
      "Folk Theater",
      "Community Development",
      "Online and Offline Shopping Platform.",
    ],
    areaServed: {
      "@type": "Place",
      name: "Mayurbhanj District, Odisha, India",
    },
    sameAs: [
      "https://www.facebook.com/adimlahahmandwa",
      "https://www.instagram.com/adimlahahmandwa",
      "https://www.youtube.com/adimlahahmandwa",
    ],
  }

  return (
    <html lang="en" dir="ltr">
      <head>
        {/* Enhanced Open Graph Meta Tags */}
        <meta property="og:site_name" content={siteConfig.name} />
        <meta property="og:locale" content="en_IN" />
        <meta property="og:locale:alternate" content="hi_IN" />
        <meta property="og:street-address" content="Bahanada Village" />
        <meta property="og:locality" content="Khunta" />
        <meta property="og:region" content="Mayurbhanj" />
        <meta property="og:postal-code" content="757036" />
        <meta property="og:country-name" content="India" />
        <meta property="og:email" content={siteConfig.email} />
        <meta property="og:phone_number" content={siteConfig.phone} />
        <meta property="og:latitude" content="21.9270" />
        <meta property="og:longitude" content="86.7470" />

        {/* WhatsApp specific meta tags */}
        <meta property="whatsapp:title" content={siteConfig.name} />
        <meta property="whatsapp:description" content={siteConfig.description} />
        <meta property="whatsapp:image" content={`${siteConfig.url}${siteConfig.ogImage}`} />

        {/* Telegram specific meta tags */}
        <meta property="telegram:title" content={siteConfig.name} />
        <meta property="telegram:description" content={siteConfig.description} />
        <meta property="telegram:image" content={`${siteConfig.url}${siteConfig.ogImage}`} />

        {/* LinkedIn specific meta tags */}
        <meta property="linkedin:title" content={siteConfig.name} />
        <meta property="linkedin:description" content={siteConfig.description} />
        <meta property="linkedin:image" content={`${siteConfig.url}${siteConfig.ogImage}`} />

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        {/* Build identifier used for cache-busting on clients */}
        <meta name="app-build" content={buildId} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="KHERWAL BAZAAR" />
        <meta name="application-name" content="KHERWAL BAZAAR" />
        <meta name="msapplication-tooltip" content="KHERWAL BAZAAR Community" />
        <meta name="msapplication-starturl" content="/" />
        <meta name="msapplication-tap-highlight" content="no" />

        {/* Preload critical resources */}
        <link rel="preload" href="/favicon.ico" as="image" type="image/x-icon" />

        {/* Explicit icon and social preview tags for broad compatibility */}
        <link rel="icon" href={siteConfig.ogImage} sizes="32x32" type="image/png" />
        <link
          rel="icon"
          href={siteConfig.ogImage}
          sizes="16x16"
          type="image/png"
        />
        <link
          rel="shortcut icon"
          href={siteConfig.ogImage}
          type="image/png"
        />
        <link
          rel="apple-touch-icon"
          href={siteConfig.ogImage}
        />
        <meta
          property="og:image"
          content={siteConfig.ogImage}
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:image"
          content={siteConfig.ogImage}
        />
      </head>
      <body className="bg-[#F3F6F9] text-[#252B35] min-h-screen">
        <AppProvider>
          <HeaderWrapper />
          <PwaPrompt />
          <main className="pb-0">{children}</main>
          <Footer />
          <GlobalDrawers />
          <StepProfileModal />
          <OnboardingAuthGate />
          <BottomNavigation />
        </AppProvider>

        {/* Additional script to hide v0 branding and aggressively prevent stale caches */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Always try to unregister any existing service workers to avoid stale PWA caches
              if ('serviceWorker' in navigator) {
                try {
                  navigator.serviceWorker.getRegistrations && navigator.serviceWorker.getRegistrations().then(function(regs){
                    regs.forEach(function(reg){ reg.unregister && reg.unregister() })
                  }).catch(function(e){ console.warn('SW unregister failed', e) })
                } catch(e) { /* noop */ }
              }
              // Hide v0 branding on load
              function hideV0Branding() {
                const selectors = [
                  '[data-v0-t="badge"]',
                  '.v0-badge',
                  '[class*="v0-badge"]',
                  '[id*="v0-badge"]',
                  'div[style*="position: fixed"][style*="bottom: 16px"]',
                  'div[style*="position: fixed"][style*="right: 16px"]'
                ];
                
                selectors.forEach(selector => {
                  const elements = document.querySelectorAll(selector);
                  elements.forEach(el => {
                    el.style.display = 'none';
                    el.style.visibility = 'hidden';
                    el.style.opacity = '0';
                  });
                });
              }
              
              // Versioned hard refresh: compare meta build id and localStorage
              window.addEventListener('load', function() {
                try {
                  var meta = document.querySelector('meta[name="app-build"]');
                  var targetVersion = meta ? meta.getAttribute('content') : '';
                  var current = localStorage.getItem('siteVersion');
                  // Only act when we actually have a non-empty build id
                  if (targetVersion && current !== targetVersion) {
                    // clear Cache Storage if available
                    if ('caches' in window) {
                      try { caches.keys().then(function(names){ names.forEach(function(n){ caches.delete(n) }) }).catch(function(){}) } catch(e){}
                    }
                    // set new version and reload once
                    localStorage.setItem('siteVersion', targetVersion);
                    location.reload();
                  }
                } catch(e){}
              });

              // Run on load and periodically
              document.addEventListener('DOMContentLoaded', hideV0Branding);
              setInterval(hideV0Branding, 1000);
            `,
          }}
        />
      </body>
    </html>
  )
}
