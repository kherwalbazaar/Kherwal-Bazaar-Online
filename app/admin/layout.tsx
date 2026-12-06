"use client"

import { ReactNode, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { Home, Package, ShoppingCart, Users, BarChart3, LogOut, User, FolderTree, Settings } from "lucide-react"
import { getProducts } from "@/lib/getProducts"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import { subscribeStorefrontRealtime } from "@/lib/supabaseService"

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<{ email?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [menuOpen, setMenuOpen] = useState(false)
  const [productCount, setProductCount] = useState(0)
  const [categoryCount, setCategoryCount] = useState(0)
  const [orderCount, setOrderCount] = useState(0)
  const [customerCount, setCustomerCount] = useState(0)

  useEffect(() => {
    const authed = typeof window !== "undefined" && localStorage.getItem("adminAuthed") === "true"
    const email = typeof window !== "undefined" ? localStorage.getItem("adminEmail") || undefined : undefined
    setUser(authed ? { email } : null)
    setLoading(false)
    if (!authed && pathname !== "/admin/login") {
      router.replace("/admin/login")
    }
    if (authed && pathname === "/admin/login") {
      router.replace("/admin/dashboard")
    }
  }, [router, pathname])

  // Fetch counts from catalog, orders & Supabase customers
  useEffect(() => {
    let active = true
    async function fetchCounts() {
      const [products, ordersRes, customersRes] = await Promise.all([
        getProducts().catch(() => []),
        fetch("/api/orders", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch("/api/customers", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ])
      if (!active) return
      setProductCount(Array.isArray(products) ? products.length : 0)
      setCategoryCount(DEFAULT_CATEGORIES.length)
      setOrderCount(Array.isArray(ordersRes?.orders) ? ordersRes.orders.length : 0)
      setCustomerCount(
        Array.isArray(customersRes?.customers) ? customersRes.customers.length : 0
      )
    }
    void fetchCounts()
    const unsubscribe = subscribeStorefrontRealtime({
      onOrdersChange: () => {
        void fetchCounts()
      },
      onCustomersChange: () => {
        void fetchCounts()
      },
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const nav = useMemo(
    () => [
      { href: "/admin/dashboard", label: "Dashboard", icon: Home },
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Category", icon: FolderTree },
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/admin/settings", label: "Payment & Charges", icon: Settings },
    ],
    []
  )

  if (loading) {
    return (
      <div className="p-4 max-w-md mx-auto text-center text-sm text-gray-600">Checking admin session…</div>
    )
  }

  if (!user && pathname !== "/admin/login") {
    return null
  }

  // Login page uses a bare layout
  if (pathname === "/admin/login") {
    return <div className="min-h-screen bg-gray-50">{children}</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 h-screen sticky top-0 bg-[#173B65] text-white">
          <div className="h-16 flex items-center px-5 border-b border-white/15 font-semibold">
            Admin Panel
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {nav.map((item) => {
              const active = pathname.startsWith(item.href)
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${active
                    ? "bg-[#087F5B] text-white font-semibold"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.href === "/admin/categories" && (
                    <span
                      className={`${active ? "bg-white/20 text-white" : "bg-white/10 text-white/90"
                        } ml-auto rounded-full px-2 py-0.5 text-[11px] leading-none`}
                    >
                      {categoryCount}
                    </span>
                  )}
                  {item.href === "/admin/products" && (
                    <span
                      className={`${active ? "bg-white/20 text-white" : "bg-white/10 text-white/90"
                        } ml-auto rounded-full px-2 py-0.5 text-[11px] leading-none`}
                    >
                      {productCount}
                    </span>
                  )}
                  {item.href === "/admin/orders" && (
                    <span
                      className={`${active ? "bg-white/20 text-white" : "bg-white/10 text-white/90"
                        } ml-auto rounded-full px-2 py-0.5 text-[11px] leading-none`}
                    >
                      {orderCount}
                    </span>
                  )}
                  {item.href === "/admin/customers" && (
                    <span
                      className={`${active ? "bg-white/20 text-white" : "bg-white/10 text-white/90"
                        } ml-auto rounded-full px-2 py-0.5 text-[11px] leading-none`}
                    >
                      {customerCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
          <div className="mt-auto p-3 border-t border-white/15">
            <div className="relative" onMouseEnter={() => setMenuOpen(true)} onMouseLeave={() => setMenuOpen(false)}>
              <div className="flex items-center gap-2 cursor-pointer select-none">
                <div className="h-9 w-9 rounded-full bg-[#087F5B] text-white flex items-center justify-center text-sm font-bold">
                  {(user?.email ? user.email.charAt(0) : "A").toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-white truncate" title={user?.email || "Admin"}>{user?.email || "Admin"}</span>
                  <span className="text-xs text-gray-400">Administrator</span>
                </div>
              </div>
              {menuOpen && (
                <div className="absolute left-0 bottom-12 w-56 bg-white border border-gray-200 rounded-md shadow-lg p-2 text-sm">
                  <div className="px-2 py-1.5 text-gray-700 flex items-center gap-2">
                    <User className="h-4 w-4 text-gray-500" />
                    <span className="font-medium truncate" title={user?.email || "Admin"}>{user?.email || "Admin"}</span>
                  </div>
                  <div className="my-1 h-px bg-gray-200" />
                  <button
                    type="button"
                    onClick={() => {
                      alert("Change Password coming soon")
                    }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-gray-100 text-gray-700"
                  >
                    Change Password
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof window !== "undefined") {
                        localStorage.removeItem("adminAuthed")
                        localStorage.removeItem("adminEmail")
                        try { sessionStorage.removeItem("adminEntry") } catch { }
                      }
                      router.replace("/admin/login")
                    }}
                    className="w-full flex items-center gap-2 text-left px-2 py-1.5 rounded hover:bg-gray-100 text-red-600"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Main column */}
        <div className="flex-1 min-w-0">
          {/* Topbar */}
          <header className="sticky top-0 z-10 h-16 bg-white border-b border-gray-200 flex items-center px-4">
            <h1 className="text-base sm:text-lg md:text-xl font-semibold text-gray-800">KHERWAL BAZAAR MANAGEMENT SYSTEM</h1>
          </header>

          {/* Content */}
          <main className="p-4 md:p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

