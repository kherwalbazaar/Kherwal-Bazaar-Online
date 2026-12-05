"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"

interface MiniHeaderProps {
  title: string
  subtitle?: string
  backHref?: string
}

export default function MiniHeader({ title, subtitle, backHref }: MiniHeaderProps) {
  const router = useRouter()

  return (
    <div className="brand-header-bg text-white sticky top-0 z-40">
      <div className="max-w-md mx-auto px-4 pt-3.5 pb-4 flex items-center justify-start gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {backHref ? (
            <Link
              href={backHref}
              className="shrink-0 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              className="shrink-0 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-base font-bold truncate capitalize">{title}</h1>
            {subtitle && (
              <p className="text-[11px] text-white/80 truncate">{subtitle}</p>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
