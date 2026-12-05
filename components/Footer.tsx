"use client"

import { usePathname } from "next/navigation"
import { Globe, MapPin, Phone } from "lucide-react"

export default function Footer() {
  const pathname = usePathname()

  // Hide on admin routes
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/bare-admin")) {
    return null
  }

  return (
    <footer
      aria-label="Site Footer"
      className="max-w-md mx-auto brand-header-bg text-white border-t border-white/15 shadow-xl"
    >
      <div className="px-5 pt-6 pb-8 space-y-5">
        <div className="text-center">
          <div>
            <h2 className="text-base font-extrabold tracking-wide">
              KHERWAL BAZAAR
            </h2>
            <p className="text-xs text-white/80 mt-0.5">
              Garments, Fashion, Tailoring &amp; Printing Hub
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs text-white/85 border-t border-white/15 pt-4">
          <p className="flex items-start gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-white/90" />
            <span>
              Bahanada Lamp Chhaka, Bahanada, Khunta, Mayurbhanj, Odisha - 757104
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-white/90" />
            <span>
              Phone / WhatsApp:{" "}
              <a
                href="tel:+919583252256"
                className="font-medium text-white hover:underline"
              >
                +91 95832 52256
              </a>
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5 shrink-0 text-white/90" />
            <span>
              Web:{" "}
              <a
                href="https://kherwalbazaar.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-white hover:underline"
              >
                kherwalbazaar.in
              </a>
            </span>
          </p>
        </div>

        <div className="border-t border-white/15 pt-3 text-[11px] text-white/75">
          &copy; 2026 KHERWAL BAZAAR. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
