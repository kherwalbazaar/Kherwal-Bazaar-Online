"use client"

import Link from "next/link"

const kpis = [
  { label: "Revenue (30d)", value: 84299, color: "text-[#087F5B]" },
  { label: "Orders (30d)", value: 421, color: "text-[#173B65]" },
  { label: "Avg. Order Value", value: 200, color: "text-[#252B35]" },
]

const series = [
  { day: "Mon", value: 12 },
  { day: "Tue", value: 18 },
  { day: "Wed", value: 9 },
  { day: "Thu", value: 22 },
  { day: "Fri", value: 15 },
  { day: "Sat", value: 27 },
  { day: "Sun", value: 19 },
]

export default function AnalyticsPage() {
  const max = Math.max(...series.map((s) => s.value), 1)
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[#252B35]">Analytics</h1>
        <Link href="/admin/dashboard" className="text-sm font-semibold text-[#173B65] hover:underline">
          Back to Dashboard
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-[#E5E7EB] rounded-xl shadow-xs p-4">
            <div className="text-xs text-[#6B7280]">{k.label}</div>
            <div className={`text-2xl font-bold ${k.color}`}>₹{k.value.toLocaleString()}</div>
          </div>
        ))}
      </div>

      {/* Simple bar chart */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-xs p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-semibold text-[#252B35]">Orders by Day</h2>
          <span className="text-xs text-[#6B7280]">Last 7 days</span>
        </div>
        <div className="h-48 flex items-end gap-2">
          {series.map((s) => (
            <div key={s.day} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full bg-[#173B65] rounded-t"
                style={{ height: `${Math.round((s.value / max) * 100)}%` }}
                aria-label={`${s.day} ${s.value}`}
                title={`${s.day}: ${s.value}`}
              />
              <div className="text-xs text-[#6B7280]">{s.day}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
