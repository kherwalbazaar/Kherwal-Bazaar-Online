"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { catalog } from "@/lib/products"
import { Users, Eye, Mail } from "lucide-react"
import { ordersRows } from "@/lib/admin-data"

export default function AdminDashboardPage() {
  const [totalProducts, setTotalProducts] = useState<number>(0)
  const dailyVisitors = 135
  const newMessages = 23
  const recent = useMemo(() => (catalog || []).slice(0, 6), [])

  useEffect(() => {
    setTotalProducts((catalog || []).length)
  }, [])

  return (
    <div className="p-4 mx-auto max-w-6xl space-y-4">

      {/* KPI tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-xl shadow-sm p-5 flex items-center gap-4 bg-[#087F5B] text-white">
          <div className="h-12 w-12 rounded-full bg-white/15 text-white flex items-center justify-center">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <div className="text-sm opacity-90">Total Products</div>
          </div>
        </div>
        <div className="rounded-xl shadow-sm p-5 flex items-center gap-4 bg-[#173B65] text-white">
          <div className="h-12 w-12 rounded-full bg-white/15 text-white flex items-center justify-center">
            <Eye className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{dailyVisitors}</div>
            <div className="text-sm opacity-90">Daily Visitors</div>
          </div>
        </div>
        <div className="rounded-xl shadow-sm border border-[#E5E7EB] p-5 flex items-center gap-4 bg-white text-[#252B35]">
          <div className="h-12 w-12 rounded-full bg-[#EEF3F8] text-[#173B65] flex items-center justify-center">
            <Mail className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-[#173B65]">{newMessages}</div>
            <div className="text-sm text-[#6B7280]">New Messages</div>
          </div>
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

