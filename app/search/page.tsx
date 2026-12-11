"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useState } from "react"
import { ArrowLeft, Search, ChevronRight, X } from "lucide-react"
import { getProducts, type Product } from "@/lib/getProducts"

export const dynamic = "force-dynamic"

function SearchContent() {
  const sp = useSearchParams()
  const initial = (sp.get("q") || "").trim()
  const [q, setQ] = useState(initial)
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const [showSecret, setShowSecret] = useState(false)
  const [secretEmail, setSecretEmail] = useState("")
  const [secretError, setSecretError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData(forceRefresh = false) {
      try {
        if (forceRefresh) {
          const res = await fetch("/api/catalog?refresh=1", { cache: "no-store" })
          if (res.ok) {
            const json = await res.json()
            if (Array.isArray(json?.products)) {
              setProducts(json.products)
              return
            }
          }
        }
        const data = await getProducts()
        setProducts(data)
      } catch (err) {
        console.error("Failed to load products for search", err)
      } finally {
        setLoading(false)
      }
    }
    void loadData()
    const onCatalogUpdate = () => void loadData(true)
    window.addEventListener("kb:catalog-updated", onCatalogUpdate)
    return () => window.removeEventListener("kb:catalog-updated", onCatalogUpdate)
  }, [])

  const results = useMemo(() => {
    const query = q.toLowerCase().trim()
    const list = products
    if (!query) return list
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.slug.toLowerCase().includes(query) ||
        (item.category && item.category.toLowerCase().includes(query))
    )
  }, [q, products])

  useEffect(() => {
    const init = (sp.get("q") || "").toLowerCase().replace(/\s+/g, "")
    const ADMIN_EMAIL = (
      process.env.NEXT_PUBLIC_ADMIN_EMAIL || "balakramtudu1993@gmail.com"
    ).toLowerCase()
    const TRIGGERS = ["admin@kherwalbazaar.in", ADMIN_EMAIL]
    if (TRIGGERS.some((em) => init.includes(em))) {
      setShowSecret(true)
      setSecretEmail("")
      setSecretError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSecretAccess(e: React.FormEvent) {
    e.preventDefault()
    const ADMIN_EMAIL = (
      process.env.NEXT_PUBLIC_ADMIN_EMAIL || "balakramtudu1993@gmail.com"
    ).toLowerCase()
    const ALLOWED = ["admin@kherwalbazaar.in", ADMIN_EMAIL]
    const entered = secretEmail.trim().toLowerCase()
    if (ALLOWED.includes(entered)) {
      try {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("adminEntry", "1")
        }
      } catch {}
      window.location.href = "/admin/login"
    } else {
      setSecretError("Invalid email")
    }
  }

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Brand Top Search Bar */}
      <div className="sticky top-0 z-20 brand-header-bg px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="shrink-0 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="relative flex-1">
            <Search className="pointer-events-none w-4 h-4 text-[#173B65] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                const v = e.target.value
                setQ(v)
                const normalized = v.toLowerCase().replace(/\s+/g, "")
                const ADMIN_EMAIL = (
                  process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
                  "balakramtudu1993@gmail.com"
                ).toLowerCase()
                const TRIGGERS = ["admin@kherwalbazaar.in", ADMIN_EMAIL]
                if (TRIGGERS.some((em) => normalized.includes(em))) {
                  setShowSecret(true)
                  setSecretEmail("")
                  setSecretError(null)
                }
              }}
              placeholder="Search products in Kherwal Bazaar"
              className="w-full h-10 pl-9 pr-4 rounded-full bg-white text-xs text-[#252B35] placeholder:text-[#6B7280] shadow-sm outline-none focus:ring-2 focus:ring-white/60"
              autoComplete="off"
              autoFocus
            />
          </div>

        </div>

        <div className="mt-2 px-1 text-[11px] text-white/85 font-medium">
          {loading ? (
            <span>Loading products...</span>
          ) : q ? (
            <span>
              {results.length} result{results.length === 1 ? "" : "s"} for "{q}"
            </span>
          ) : (
            <span>All products • {results.length}</span>
          )}
        </div>
      </div>

      {/* White Rounded Sheet */}
      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-3 pt-4 pb-24 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {!loading && q && results.length === 0 && (
          <p className="px-4 py-12 text-center text-xs text-[#6B7280]">
            No products found. Try a different term.
          </p>
        )}

        {results.length > 0 && (
          <div className="divide-y divide-[#E5E7EB]">
            {results.map((p, idx) => (
              <Link
                key={`${p.slug}-${idx}`}
                href={`/product/${p.slug}`}
                className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-[#F3F6F9] transition"
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#F3F6F9] border border-[#E5E7EB] shrink-0">
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#252B35] truncate">
                    {(() => {
                      const title = `${p.category || "Product"} - ${p.name}`
                      const i = q ? title.toLowerCase().indexOf(q.toLowerCase()) : -1
                      if (i < 0) return title
                      const before = title.slice(0, i)
                      const match = title.slice(i, i + q.length)
                      const after = title.slice(i + q.length)
                      return (
                        <span>
                          {before}
                          <mark className="bg-[#EEF3F8] text-[#173B65] font-bold px-0.5 rounded">
                            {match}
                          </mark>
                          {after}
                        </span>
                      )
                    })()}
                  </div>
                  <div className="text-[11px] text-[#6B7280] truncate mt-0.5">
                    ₹{(p.sellingPrice ?? p.price).toLocaleString()} • in {p.category}
                  </div>
                </div>
                {typeof p.quantity === "number" && (
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B] whitespace-nowrap">
                    Stock {p.quantity}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Secret Admin Modal */}
      {showSecret && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-xl">
            <div className="p-4 flex items-center justify-between border-b border-[#E5E7EB]">
              <div className="font-bold text-sm text-[#252B35]">Admin Access</div>
              <button
                type="button"
                onClick={() => setShowSecret(false)}
                className="text-[#6B7280] hover:text-[#252B35]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSecretAccess} className="p-4 space-y-3">
              {secretError && (
                <div className="text-xs text-red-600">{secretError}</div>
              )}
              <input
                type="email"
                value={secretEmail}
                onChange={(e) => setSecretEmail(e.target.value)}
                placeholder="Enter admin email"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-sm text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
              />
              <button
                type="submit"
                className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold text-sm rounded-xl px-3 py-2.5"
              >
                Continue
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto min-h-screen brand-header-bg p-6 text-center text-xs text-white">
          Loading search…
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  )
}
