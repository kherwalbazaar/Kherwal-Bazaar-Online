"use client"

import Link from "next/link"
import { customersRows as rows } from "@/lib/admin-data"

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-[#E6F4EF] text-[#087F5B]",
    inactive: "bg-gray-100 text-gray-700",
  }
  const cls = map[status] || "bg-gray-100 text-gray-700"
  return <span className={`text-xs px-2 py-1 rounded-full ${cls}`}>{status}</span>
}

export default function CustomersPage() {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Customers</h1>
        <Link href="/admin/dashboard" className="text-sm font-semibold text-[#173B65] hover:underline">Back to Dashboard</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-xs text-gray-500">Total Customers</div>
          <div className="text-2xl font-bold">{rows.length}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-xs text-gray-500">Active</div>
          <div className="text-2xl font-bold">{rows.filter(r=>r.status==="active").length}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="text-xs text-gray-500">Total Spent</div>
          <div className="text-2xl font-bold">₹{rows.reduce((s,r)=>s+r.spent,0).toLocaleString()}</div>
        </div>
      </div>

      <div className="overflow-auto rounded-lg border bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="p-3 text-left">Customer</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Joined</th>
              <th className="p-3 text-right">Orders</th>
              <th className="p-3 text-right">Spent</th>
              <th className="p-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-3 font-medium">{r.name}</td>
                <td className="p-3 text-gray-600">{r.email}</td>
                <td className="p-3">{r.joined}</td>
                <td className="p-3 text-right">{r.orders}</td>
                <td className="p-3 text-right">₹{r.spent.toLocaleString()}</td>
                <td className="p-3"><StatusPill status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
