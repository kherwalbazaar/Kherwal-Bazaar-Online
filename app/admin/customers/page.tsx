"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Ban,
  CheckCircle2,
  Eye,
  Languages,
  Landmark,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Ruler,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react"
import type { OnlineCustomerProfileRecord } from "@/lib/server/commerceStore"
import { subscribeStorefrontRealtime } from "@/lib/supabaseService"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function StatusPill({ blocked }: { blocked?: boolean }) {
  return blocked ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
      <Ban className="w-3 h-3" />
      Blocked
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B]">
      <CheckCircle2 className="w-3 h-3" />
      Active
    </span>
  )
}

function AuthBadge({ provider }: { provider?: "phone" | "google" }) {
  if (provider === "google") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#EEF3F8] text-[#173B65]">
        Google
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-700">
      Phone
    </span>
  )
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

function formatInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "K"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<OnlineCustomerProfileRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [supabaseOk, setSupabaseOk] = useState<boolean>(false)
  const [supabaseError, setSupabaseError] = useState<string | null>(null)

  const [query, setQuery] = useState("")
  const [providerFilter, setProviderFilter] = useState<"all" | "phone" | "google">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all")

  const [selectedCustomer, setSelectedCustomer] =
    useState<OnlineCustomerProfileRecord | null>(null)
  const [updatingKey, setUpdatingKey] = useState<string | null>(null)
  const [deletingKey, setDeletingKey] = useState<string | null>(null)

  const getAdminHeaders = () => {
    const email =
      typeof window !== "undefined" ? localStorage.getItem("adminEmail") || "" : ""
    return {
      "Content-Type": "application/json",
      "x-admin-auth": "1",
      "x-admin-email": email,
    }
  }

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/customers", { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Failed to load customers")
      }
      const list = Array.isArray(json?.customers)
        ? (json.customers as OnlineCustomerProfileRecord[])
        : []
      setCustomers(list)
      setSupabaseOk(Boolean(json?.supabaseOk))
      setSupabaseError(json?.supabaseError ? String(json.supabaseError) : null)

      setSelectedCustomer((prev) =>
        prev ? list.find((c) => c.key === prev.key) || null : null
      )
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load customers")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCustomers()
    const unsubscribe = subscribeStorefrontRealtime({
      onCustomersChange: () => {
        void loadCustomers()
      },
      onOrdersChange: () => {
        void loadCustomers()
      },
    })
    return () => unsubscribe()
  }, [loadCustomers])

  const handleToggleBlock = async (customer: OnlineCustomerProfileRecord) => {
    setUpdatingKey(customer.key)
    setError(null)
    try {
      const res = await fetch("/api/customers", {
        method: "PATCH",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          key: customer.key,
          blocked: !customer.blocked,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Failed to update customer status")
      }
      await loadCustomers()
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to update customer status"
      )
    } finally {
      setUpdatingKey(null)
    }
  }

  const handleDeleteCustomer = async (customer: OnlineCustomerProfileRecord) => {
    const confirmed =
      typeof window === "undefined"
        ? true
        : window.confirm(
            `Permanently delete "${customer.name}" (${customer.phone || customer.email || customer.key}) from Supabase online_customers?`
          )
    if (!confirmed) return

    setDeletingKey(customer.key)
    setError(null)
    try {
      const res = await fetch("/api/customers", {
        method: "DELETE",
        headers: getAdminHeaders(),
        cache: "no-store",
        body: JSON.stringify({
          key: customer.key,
          phone: customer.phone,
          email: customer.email,
          uid: customer.uid,
        }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok || !json?.supabaseOk) {
        throw new Error(json?.error || "Failed to delete customer from Supabase")
      }
      setCustomers((prev) => prev.filter((c) => c.key !== customer.key))
      setSelectedCustomer((prev) => (prev?.key === customer.key ? null : prev))
      await loadCustomers()
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Failed to delete customer"
      )
    } finally {
      setDeletingKey(null)
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return customers.filter((c) => {
      if (providerFilter !== "all" && (c.authProvider || "phone") !== providerFilter) {
        return false
      }
      if (statusFilter === "active" && c.blocked) return false
      if (statusFilter === "blocked" && !c.blocked) return false
      if (!q) return true

      const addrStrings = (c.savedAddresses || [])
        .map((a) => `${a.label} ${a.formattedAddress} ${a.structuredAddress?.pinCode || ""}`)
        .join(" ")
      return [
        c.name,
        c.phone,
        c.email || "",
        c.key,
        c.address || "",
        c.structuredAddress?.districtName || "",
        c.structuredAddress?.blockName || "",
        c.structuredAddress?.pinCode || "",
        addrStrings,
      ].some((val) => val.toLowerCase().includes(q))
    })
  }, [customers, query, providerFilter, statusFilter])

  const stats = useMemo(() => {
    const activeCount = customers.filter((c) => !c.blocked).length
    const totalOrders = customers.reduce(
      (sum, c) => sum + Number(c.orderCount || 0),
      0
    )
    const totalSpent = customers.reduce(
      (sum, c) => sum + Number(c.totalSpent || 0),
      0
    )
    const totalWallet = customers.reduce(
      (sum, c) => sum + Number(c.walletBalance || 0),
      0
    )
    return {
      total: customers.length,
      activeCount,
      blockedCount: customers.length - activeCount,
      totalOrders,
      totalSpent,
      totalWallet,
    }
  }, [customers])

  return (
    <div className="p-4 space-y-5 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-gray-900">
              Customer Profiles
            </h1>
            {supabaseOk ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EF] text-[#087F5B] px-2.5 py-0.5 text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Supabase Live
              </span>
            ) : (
              <span
                title={supabaseError || "Could not load online_customers from Supabase"}
                className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[11px] font-semibold"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Supabase Offline
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            All user profiles created via onboarding, profile setup, and checkout stored in Supabase{" "}
            <code className="text-[11px] bg-gray-100 px-1 py-0.5 rounded">
              online_customers
            </code>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadCustomers()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            href="/admin/dashboard"
            className="text-xs font-semibold text-[#173B65] hover:underline px-2 py-2"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {!supabaseOk && supabaseError && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
          Supabase sync warning: {supabaseError}
        </div>
      )}

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 shadow-xs p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#EEF3F8] text-[#173B65] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Total Profiles</div>
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-xs p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#E6F4EF] text-[#087F5B] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Active / Blocked</div>
            <div className="text-2xl font-bold text-gray-900">
              {stats.activeCount}
              <span className="text-sm font-normal text-gray-400">
                {" "}
                / {stats.blockedCount}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-xs p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#EEF3F8] text-[#173B65] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">
              Total Spent ({stats.totalOrders} orders)
            </div>
            <div className="text-2xl font-bold text-gray-900">
              ₹{stats.totalSpent.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-xs p-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#E6F4EF] text-[#087F5B] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Wallet Balances</div>
            <div className="text-2xl font-bold text-gray-900">
              ₹{stats.totalWallet.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, mobile, email, village, block, district, or PIN..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-xs focus:bg-white focus:border-[#173B65] outline-none"
          />
        </div>

        <select
          value={providerFilter}
          onChange={(e) =>
            setProviderFilter(
              e.target.value as "all" | "phone" | "google"
            )
          }
          aria-label="Filter by login method"
          className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs text-gray-700"
        >
          <option value="all">All Auth Methods</option>
          <option value="phone">Phone Sign-In</option>
          <option value="google">Google Sign-In</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as "all" | "active" | "blocked"
            )
          }
          aria-label="Filter by account status"
          className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs text-gray-700"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="blocked">Blocked Only</option>
        </select>

        <div className="text-xs text-gray-500 ml-auto">
          Showing <strong>{filtered.length}</strong> of {customers.length}
        </div>
      </div>

      {/* Customers Table */}
      <div className="overflow-auto rounded-xl border border-gray-200 bg-white shadow-xs">
        {loading && customers.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading customer profiles from Supabase...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            {customers.length === 0
              ? "No customer profiles have been created yet."
              : "No customer profiles match your search or filter."}
          </div>
        ) : (
          <table className="min-w-full text-xs">
            <thead className="bg-gray-50 text-gray-600 border-b">
              <tr>
                <th className="p-3 text-left font-semibold">Customer</th>
                <th className="p-3 text-left font-semibold">Contact</th>
                <th className="p-3 text-left font-semibold">Delivery Address</th>
                <th className="p-3 text-left font-semibold">Sizes &amp; Prefs</th>
                <th className="p-3 text-right font-semibold">Orders / Spent</th>
                <th className="p-3 text-left font-semibold">Created</th>
                <th className="p-3 text-left font-semibold">Status</th>
                <th className="p-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((c) => {
                const defaultAddr =
                  c.savedAddresses?.find((a) => a.isDefault) ||
                  c.savedAddresses?.[0]
                const addressDisplay =
                  defaultAddr?.formattedAddress || c.address || "—"
                const sizeParts = [
                  c.garmentSizes?.topShirt && `Top ${c.garmentSizes.topShirt}`,
                  c.garmentSizes?.bottomTrouser &&
                    `Bottom ${c.garmentSizes.bottomTrouser}`,
                  c.garmentSizes?.footwear && `Shoe ${c.garmentSizes.footwear}`,
                ].filter(Boolean)

                return (
                  <tr key={c.key} className="hover:bg-gray-50/70 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        {c.photoUrl ? (
                          <img
                            src={c.photoUrl}
                            alt={c.name}
                            className="w-9 h-9 rounded-full object-cover border border-gray-200 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#173B65] text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {formatInitials(c.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-gray-900 flex items-center gap-1.5 flex-wrap">
                            <span>{c.name}</span>
                            <AuthBadge provider={c.authProvider} />
                          </div>
                          <div className="text-[11px] text-gray-500 font-mono truncate max-w-[160px]">
                            Key: {c.key}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-3 space-y-0.5">
                      <div className="flex items-center gap-1 text-gray-800 font-medium">
                        <Phone className="w-3 h-3 text-gray-400 shrink-0" />
                        <span>{c.phone || "—"}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-500">
                        <Mail className="w-3 h-3 text-gray-400 shrink-0" />
                        <span className="truncate max-w-[170px]">
                          {c.email || "—"}
                        </span>
                      </div>
                    </td>

                    <td className="p-3 max-w-[240px]">
                      <div className="text-gray-700 line-clamp-2">
                        {addressDisplay}
                      </div>
                      {(c.savedAddresses?.length || 0) > 0 && (
                        <div className="text-[10px] text-[#173B65] font-semibold mt-0.5">
                          {c.savedAddresses!.length} saved address
                          {c.savedAddresses!.length > 1 ? "es" : ""}
                          {defaultAddr?.label ? ` (${defaultAddr.label})` : ""}
                        </div>
                      )}
                    </td>

                    <td className="p-3 space-y-1">
                      <div className="text-gray-700">
                        {sizeParts.length > 0 ? sizeParts.join(" · ") : "No sizes"}
                      </div>
                      <div className="text-[10px] text-gray-500 uppercase">
                        Lang: {c.appLanguage || "en"}
                        {c.refundPreference?.method
                          ? ` · Refund: ${c.refundPreference.method}`
                          : ""}
                      </div>
                    </td>

                    <td className="p-3 text-right space-y-0.5">
                      <div className="font-semibold text-gray-900">
                        {c.orderCount || 0} orders · ₹
                        {(c.totalSpent || 0).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-[#087F5B]">
                        Wallet: ₹{(c.walletBalance || 0).toLocaleString()}
                      </div>
                    </td>

                    <td className="p-3 text-gray-600 whitespace-nowrap">
                      <div>{formatDateTime(c.createdAt)}</div>
                      <div className="text-[10px] text-gray-400">
                        Upd: {formatDateTime(c.updatedAt)}
                      </div>
                    </td>

                    <td className="p-3">
                      <StatusPill blocked={c.blocked} />
                    </td>

                    <td className="p-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EEF3F8] hover:bg-[#dce6f2] text-[#173B65] font-semibold text-[11px] transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          disabled={updatingKey === c.key || deletingKey === c.key}
                          onClick={() => void handleToggleBlock(c)}
                          className={`px-2.5 py-1.5 rounded-lg border font-semibold text-[11px] transition disabled:opacity-50 ${
                            c.blocked
                              ? "border-emerald-200 text-[#087F5B] hover:bg-emerald-50"
                              : "border-rose-200 text-rose-600 hover:bg-rose-50"
                          }`}
                        >
                          {updatingKey === c.key
                            ? "..."
                            : c.blocked
                              ? "Unblock"
                              : "Block"}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === c.key || updatingKey === c.key}
                          onClick={() => void handleDeleteCustomer(c)}
                          title="Delete customer permanently"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-[11px] transition disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {deletingKey === c.key ? "..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Full Customer Profile Modal */}
      <Dialog
        open={Boolean(selectedCustomer)}
        onOpenChange={(open) => !open && setSelectedCustomer(null)}
      >
        <DialogContent className="max-w-2xl rounded-2xl max-h-[88vh] overflow-y-auto">
          {selectedCustomer && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  {selectedCustomer.photoUrl ? (
                    <img
                      src={selectedCustomer.photoUrl}
                      alt={selectedCustomer.name}
                      className="w-12 h-12 rounded-full object-cover border border-gray-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#173B65] text-white font-bold flex items-center justify-center">
                      {formatInitials(selectedCustomer.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <DialogTitle className="flex items-center gap-2 flex-wrap text-gray-900">
                      <span>{selectedCustomer.name}</span>
                      <AuthBadge provider={selectedCustomer.authProvider} />
                      <StatusPill blocked={selectedCustomer.blocked} />
                    </DialogTitle>
                    <DialogDescription className="text-xs font-mono">
                      Key: {selectedCustomer.key}
                      {selectedCustomer.uid ? ` · UID: ${selectedCustomer.uid}` : ""}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-4 text-xs pt-2">
                {/* Identity & Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border bg-gray-50 p-3 space-y-1.5">
                    <div className="font-semibold text-gray-700">
                      Contact &amp; Account Info
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-gray-400" />
                      <span>{selectedCustomer.phone || "No phone"}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-gray-400" />
                      <span>{selectedCustomer.email || "No email"}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 pt-1">
                      Joined: {formatDateTime(selectedCustomer.createdAt)}
                      <br />
                      Updated: {formatDateTime(selectedCustomer.updatedAt)}
                    </div>
                  </div>

                  <div className="rounded-xl border bg-gray-50 p-3 space-y-1.5">
                    <div className="font-semibold text-gray-700">
                      Orders &amp; Wallet
                    </div>
                    <div>
                      Orders Placed:{" "}
                      <strong>{selectedCustomer.orderCount || 0}</strong>
                    </div>
                    <div>
                      Total Spent:{" "}
                      <strong>
                        ₹{(selectedCustomer.totalSpent || 0).toLocaleString()}
                      </strong>
                    </div>
                    <div>
                      Wallet Balance:{" "}
                      <strong className="text-[#087F5B]">
                        ₹{(selectedCustomer.walletBalance || 0).toLocaleString()}
                      </strong>
                    </div>
                    {selectedCustomer.lastOrderAt && (
                      <div className="text-[11px] text-gray-500">
                        Last Order: {formatDateTime(selectedCustomer.lastOrderAt)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Saved Addresses */}
                <div className="rounded-xl border p-3 space-y-2">
                  <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#087F5B]" />
                    <span>
                      Saved Delivery Addresses (
                      {selectedCustomer.savedAddresses?.length ||
                        (selectedCustomer.address ? 1 : 0)}
                      )
                    </span>
                  </div>

                  {selectedCustomer.savedAddresses &&
                  selectedCustomer.savedAddresses.length > 0 ? (
                    <div className="space-y-2">
                      {selectedCustomer.savedAddresses.map((addr) => (
                        <div
                          key={addr.id}
                          className={`rounded-lg border p-2.5 ${
                            addr.isDefault
                              ? "bg-[#EEF3F8] border-[#173B65]/40"
                              : "bg-white border-gray-200"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#173B65]">
                              {addr.label}
                              {addr.isDefault ? " (Default)" : ""}
                            </span>
                            <span className="text-[11px] text-gray-600">
                              {addr.recipientName} • {addr.phone}
                            </span>
                          </div>
                          <div className="text-gray-700 mt-1">
                            {addr.formattedAddress}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-600">
                      {selectedCustomer.address || "No delivery address saved."}
                    </div>
                  )}
                </div>

                {/* Sizes, Refund Preference & App Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border p-3 space-y-1">
                    <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                      <Ruler className="w-3.5 h-3.5 text-[#173B65]" />
                      <span>Garment Sizes</span>
                    </div>
                    <div>Top: {selectedCustomer.garmentSizes?.topShirt || "—"}</div>
                    <div>
                      Bottom:{" "}
                      {selectedCustomer.garmentSizes?.bottomTrouser || "—"}
                    </div>
                    <div>
                      Footwear: {selectedCustomer.garmentSizes?.footwear || "—"}
                    </div>
                    {selectedCustomer.garmentSizes?.notes && (
                      <div className="text-[11px] text-gray-500">
                        Notes: {selectedCustomer.garmentSizes.notes}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border p-3 space-y-1">
                    <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5 text-[#173B65]" />
                      <span>Refund Preference</span>
                    </div>
                    <div>
                      Method: {selectedCustomer.refundPreference?.method || "—"}
                    </div>
                    {selectedCustomer.refundPreference?.upiId && (
                      <div className="break-all">
                        UPI: {selectedCustomer.refundPreference.upiId}
                      </div>
                    )}
                    {selectedCustomer.refundPreference?.accountNumber && (
                      <div>
                        A/C: {selectedCustomer.refundPreference.accountNumber} (
                        {selectedCustomer.refundPreference.ifsc})
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border p-3 space-y-1">
                    <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                      <Languages className="w-3.5 h-3.5 text-[#173B65]" />
                      <span>App Preferences</span>
                    </div>
                    <div className="uppercase">
                      Language: {selectedCustomer.appLanguage || "en"}
                    </div>
                    <div>
                      Order Updates:{" "}
                      {selectedCustomer.notificationPrefs?.orderUpdates !== false
                        ? "On"
                        : "Off"}
                    </div>
                    <div>
                      Offers &amp; Promos:{" "}
                      {selectedCustomer.notificationPrefs?.offersAndPromos !== false
                        ? "On"
                        : "Off"}
                    </div>
                  </div>
                </div>

                {/* Wallet Transactions */}
                {selectedCustomer.walletTransactions &&
                  selectedCustomer.walletTransactions.length > 0 && (
                    <div className="rounded-xl border p-3 space-y-2">
                      <div className="font-semibold text-gray-800">
                        Wallet Transactions (
                        {selectedCustomer.walletTransactions.length})
                      </div>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {selectedCustomer.walletTransactions.map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between border-b last:border-b-0 pb-1 text-[11px]"
                          >
                            <div>
                              <span className="font-semibold">{tx.type}</span> ·{" "}
                              {tx.note}
                              <div className="text-[10px] text-gray-400">
                                {formatDateTime(tx.createdAt)}
                              </div>
                            </div>
                            <span
                              className={
                                tx.type === "CREDIT_REFUND"
                                  ? "font-bold text-[#087F5B]"
                                  : "font-bold text-rose-600"
                              }
                            >
                              {tx.type === "CREDIT_REFUND" ? "+" : "-"}₹
                              {tx.amount.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    disabled={
                      updatingKey === selectedCustomer.key ||
                      deletingKey === selectedCustomer.key
                    }
                    onClick={() => void handleToggleBlock(selectedCustomer)}
                    className={`px-4 py-2 rounded-lg font-semibold text-xs transition disabled:opacity-50 ${
                      selectedCustomer.blocked
                        ? "bg-[#087F5B] text-white hover:bg-[#066749]"
                        : "bg-amber-600 text-white hover:bg-amber-700"
                    }`}
                  >
                    {selectedCustomer.blocked
                      ? "Unblock Customer"
                      : "Block Customer"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      deletingKey === selectedCustomer.key ||
                      updatingKey === selectedCustomer.key
                    }
                    onClick={() => void handleDeleteCustomer(selectedCustomer)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 text-white hover:bg-rose-700 font-semibold text-xs transition disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {deletingKey === selectedCustomer.key
                      ? "Deleting..."
                      : "Delete Customer"}
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
