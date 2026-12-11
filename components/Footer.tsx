"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Globe, Link2 } from "lucide-react"
import WhatsAppIcon from "./WhatsAppIcon"
import {
  FOOTER_LINK_URLS,
  fetchFooterSocialLinks,
  filterActiveFooterSocialLinks,
  getDefaultFooterSocialLinks,
  isOpenedInAndroidApk,
  subscribeFooterSocialLinksRealtime,
  type FooterSocialLinkConfig,
  type FooterSocialPlatform,
} from "@/lib/footerLinks"

function PlayStoreBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M3.61 1.814 13.793 12 3.61 22.186a1.73 1.73 0 0 1-.466-1.193V3.007c0-.463.175-.884.466-1.193Z"
      />
      <path
        fill="#34A853"
        d="m17.303 8.49-3.51 3.51-10.183-10.186c.418-.39 1.04-.496 1.635-.158l12.058 6.834Z"
      />
      <path
        fill="#FBBC05"
        d="m21.028 10.602-3.725 2.112-3.51-3.51 3.51-3.51 3.725 2.111c1.057.6 1.057 2.198 0 2.797Z"
      />
      <path
        fill="#EA4335"
        d="M3.61 22.186 13.793 12l3.51 3.51-12.058 6.834c-.595.338-1.217.232-1.635-.158Z"
      />
    </svg>
  )
}

function YouTubeBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.54 12 3.54 12 3.54s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.19 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
    </svg>
  )
}

function InstagramBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5Zm9.65 1.45a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
    </svg>
  )
}

function FacebookBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95Z" />
    </svg>
  )
}

function TelegramBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38Z" />
    </svg>
  )
}

function XBrandIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
    </svg>
  )
}

const BRAND_STYLE_MAP: Record<
  FooterSocialPlatform,
  { renderIcon: () => React.ReactNode }
> = {
  whatsapp: {
    renderIcon: () => <WhatsAppIcon className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  playstore: {
    renderIcon: () => <PlayStoreBrandIcon className="h-4 w-4 sm:h-5 sm:w-5" />,
  },
  website: {
    renderIcon: () => <Globe className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  youtube: {
    renderIcon: () => <YouTubeBrandIcon className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  instagram: {
    renderIcon: () => <InstagramBrandIcon className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  facebook: {
    renderIcon: () => <FacebookBrandIcon className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  telegram: {
    renderIcon: () => <TelegramBrandIcon className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  x: {
    renderIcon: () => <XBrandIcon className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
  custom: {
    renderIcon: () => <Link2 className="h-4 w-4 text-white sm:h-5 sm:w-5" />,
  },
}

export default function Footer() {
  const pathname = usePathname()
  const [isAndroidApk, setIsAndroidApk] = useState(false)
  const [socialLinks, setSocialLinks] = useState<FooterSocialLinkConfig[]>(() =>
    getDefaultFooterSocialLinks()
  )

  useEffect(() => {
    setIsAndroidApk(isOpenedInAndroidApk())
    let active = true
    const load = async () => {
      const loaded = await fetchFooterSocialLinks()
      if (active) setSocialLinks(loaded)
    }
    void load()
    const unsubscribe = subscribeFooterSocialLinksRealtime(() => {
      void load()
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  // Show footer only on the home page
  if (pathname !== "/") {
    return null
  }

  const activeSocialLinks = filterActiveFooterSocialLinks(
    socialLinks,
    isAndroidApk
  )
  const websiteItem = activeSocialLinks.find((l) => l.platform === "website")
  const websiteUrl = websiteItem?.url || FOOTER_LINK_URLS.website

  return (
    <footer
      aria-label="Site Footer"
      className="max-w-md mx-auto brand-header-bg text-white border-t border-white/15 shadow-xl"
    >
      <div className="px-4 pt-3 pb-4 space-y-2">
        <div className="space-y-1 text-center">
          <h2 className="text-sm font-extrabold tracking-wide">
            KHERWAL BAZAAR
          </h2>
          <p className="text-[10px] text-white/80">
            Garments, Fashion, Tailoring &amp; Printing Hub
          </p>
          <p className="mt-1 text-[10px] font-medium text-white/85">
            <span>
              Bahanada Lamp Chhaka, Bahanada, Khunta, Mayurbhanj, Odisha - 757104
            </span>
          </p>
          {isAndroidApk && websiteUrl && (
            <p className="flex items-center justify-center gap-1 text-[10px] text-white/85">
              <Globe className="h-3 w-3 shrink-0 text-white/90" />
              <span>
                Web:{" "}
                <a
                  href={websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white hover:underline"
                >
                  kherwalbazaar.in
                </a>
              </span>
            </p>
          )}
        </div>

        {activeSocialLinks.length > 0 && (
          <div className="border-t border-white/15 pt-2">
            <div className="mx-auto flex w-fit max-w-full flex-nowrap items-center justify-center gap-1 sm:gap-2">
              {activeSocialLinks.map((item) => {
                const brand =
                  BRAND_STYLE_MAP[item.platform] || BRAND_STYLE_MAP.custom
                const isCustomImage =
                  item.iconType === "image" && Boolean(item.iconUrl)
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.tooltip || item.label}
                    title={item.tooltip || item.label}
                    className="flex h-[clamp(1.375rem,7vw,2rem)] w-[clamp(1.375rem,7vw,2rem)] shrink-0 items-center justify-center rounded-lg border border-white/30 transition-transform duration-200 hover:-translate-y-0.5 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    {isCustomImage ? (
                      <img
                        src={item.iconUrl}
                        alt={item.label}
                        className="h-full w-full rounded-lg object-cover brightness-0 invert"
                      />
                    ) : (
                      brand.renderIcon()
                    )}
                  </a>
                )
              })}
            </div>
          </div>
        )}

        <div className="border-t border-white/15 pt-2 text-[10px] text-white/75 text-center">
          &copy; 2026 KHERWAL BAZAAR. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
