"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { catalog } from "@/lib/products"
import { Package, ShoppingCart, Users } from "lucide-react"
import type { OnlineCustomerProfileRecord } from "@/lib/server/commerceStore"
import { subscribeStorefrontRealtime } from "@/lib/supabaseService"

export default function AdminDashboardPage() {
  const [totalProducts, setTotalProducts] = useState<number>(0)
  const [customers, setCustomers] = useState<OnlineCustomerProfileRecord[]>([])
  const [orderCount, setOrderCount] = useState<number>(0)
  const recent = useMemo(() => (catalog || []).slice(0, 6), [])
  const recentCustomers = useMemo(() => customers.slice(0, 6), [customers])

  useEffect(() => {
    setTotalProducts((catalog || []).length)
    let active = true
    async function loadDashboardData() {
      const [custRes, ordRes] = await Promise.all([
        fetch("/api/customers", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch("/api/orders", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ])
      if (!active) return
      setCustomers(Array.isArray(custRes?.customers) ? custRes.customers : [])
      setOrderCount(Array.isArray(ordRes?.orders) ? ordRes.orders.length : 0)
    }
    void loadDashboardData()
    const unsubscribe = subscribeStorefrontRealtime({
      onCustomersChange: () => {
        void loadDashboardData()
      },
      onOrdersChange: () => {
        void loadDashboardData()
      },
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return (
    <div className="p-4 mx-auto max-w-6xl space-y-4">

      {/* KPI tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-xl shadow-sm p-5 flex items-center gap-4 bg-[#087F5B] text-white">
          <div className="h-12 w-12 rounded-full bg-white/15 text-white flex items-center justify-center">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <div className="text-sm opacity-90">Total Products</div>
          </div>
        </div>
        <Link
          href="/admin/customers"
          className="rounded-xl shadow-sm p-5 flex items-center gap-4 bg-[#173B65] text-white hover:opacity-95 transition"
        >
          <div className="h-12 w-12 rounded-full bg-white/15 text-white flex items-center justify-center">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{customers.length}</div>
            <div className="text-sm opacity-90">Supabase Profiles</div>
          </div>
        </Link>
        <Link
          href="/admin/orders"
          className="rounded-xl shadow-sm border border-[#E5E7EB] p-5 flex items-center gap-4 bg-white text-[#252B35] hover:bg-gray-50 transition"
        >
          <div className="h-12 w-12 rounded-full bg-[#EEF3F8] text-[#173B65] flex items-center justify-center">
            <ShoppingCart className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-[#173B65]">{orderCount}</div>
            <div className="text-sm text-[#6B7280]">Total Orders</div>
          </div>
        </Link>
      </div>

      {/* Recent Customer Profiles (Supabase) */}
      <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-[#252B35]">
            Recent Customer Profiles (Supabase)
          </h2>
          <Link
            href="/admin/customers"
            className="text-sm font-semibold text-[#173B65] hover:underline"
          >
            View all ({customers.length})
          </Link>
        </div>
        <div className="overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-2 text-left">Name</th>
                <th className="p-2 text-left">Phone / Email</th>
                <th className="p-2 text-left">Address</th>
                <th className="p-2 text-right">Orders</th>
                <th className="p-2 text-right">Spent</th>
              </tr>
            </thead>
            <tbody>
              {recentCustomers.map((c) => (
                <tr key={c.key} className="border-t">
                  <td className="p-2 font-medium text-gray-900">{c.name}</td>
                  <td className="p-2 text-xs text-gray-600">
                    <div>{c.phone || "—"}</div>
                    {c.email && <div className="text-gray-400">{c.email}</div>}
                  </td>
                  <td className="p-2 text-xs text-gray-600 max-w-[260px] truncate">
                    {c.savedAddresses?.find((a) => a.isDefault)?.formattedAddress ||
                      c.address ||
                      "—"}
                  </td>
                  <td className="p-2 text-right">{c.orderCount || 0}</td>
                  <td className="p-2 text-right">
                    ₹{(c.totalSpent || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
              {recentCustomers.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-600">
                    No customer profiles found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Products table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-[#252B35]">Recent Products</h2>
            <Link href="/admin/products" className="text-sm font-semibold text-[#173B65] hover:underline">View all</Link>
          </div>
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-2 text-left">Image</th>
                  <th className="p-2 text-left">Name</th>
                  <th className="p-2 text-left">Category</th>
                  <th className="p-2 text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((p, i) => (
                  <tr key={`${p.slug}-${i}`} className="border-t">
                    <td className="p-2">
                      <div className="h-10 w-10 rounded bg-gray-100 overflow-hidden">
                        <img src={p.image} alt={p.productName} className="h-full w-full object-cover" />
                      </div>
                    </td>
                    <td className="p-2">{p.productName}</td>
                    <td className="p-2">{p.category}</td>
                    <td className="p-2 text-right">₹{p.price}</td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-gray-600">No products</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Placeholder for map/analytics card */}
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="font-semibold mb-2">World Market</h2>
          <div className="rounded">
            {(() => {
              const now = new Date()
              const year = now.getFullYear()
              const month = now.getMonth()
              const firstDay = new Date(year, month, 1)
              const startWeekday = firstDay.getDay()
              const daysInMonth = new Date(year, month + 1, 0).getDate()
              const monthName = now.toLocaleString(undefined, { month: "long" })
              const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

              const cells: Array<{ key: string; day?: number }> = []
              for (let i = 0; i < startWeekday; i++) cells.push({ key: `e-${i}` })
              for (let d = 1; d <= daysInMonth; d++) cells.push({ key: `d-${d}`, day: d })

              return (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm text-gray-700">{monthName} {year}</div>
                    <div className="text-xs text-gray-500">Today highlighted</div>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center text-xs">
                    {weekdays.map((w) => (
                      <div key={w} className="py-1 font-medium text-gray-600">{w}</div>
                    ))}
                    {cells.map((c) => {
                      if (!c.day) return <div key={c.key} className="py-2" />
                      const isToday = c.day === now.getDate()
                      const base = "py-2 rounded select-none"
                      const cls = isToday ? "bg-[#173B65] text-white font-bold" : "bg-[#F3F6F9] text-[#252B35]"
                      const ring = isToday ? "" : ""
                      return (
                        <div key={c.key} className={`${base} ${cls}${ring}`}>{c.day}</div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      </div>
    </div>
  )
}

