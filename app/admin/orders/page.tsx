"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { RefreshCw, Banknote, RotateCcw, Settings } from "lucide-react"
import type {
  OrderStatus,
  PaymentTransactionRecord,
  RefundRecord,
  ServerOrderRecord,
} from "@/lib/server/commerceStore"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    PAID: "bg-[#E6F4EF] text-[#087F5B]",
    FULLY_PAID: "bg-[#E6F4EF] text-[#087F5B]",
    DELIVERED: "bg-[#E6F4EF] text-[#087F5B]",
    CONFIRMED: "bg-[#EEF3F8] text-[#173B65]",
    PACKED: "bg-[#EEF3F8] text-[#173B65]",
    OUT_FOR_DELIVERY: "bg-[#EEF3F8] text-[#173B65]",
    PARTIAL_PAID: "bg-[#F3F6F9] text-[#173B65] border border-[#173B65]/20",
    PENDING: "bg-[#F3F6F9] text-[#6B7280]",
    PENDING_PAYMENT: "bg-[#F3F6F9] text-[#6B7280]",
    REFUNDED: "bg-[#EEF3F8] text-[#173B65]",
    FAILED: "bg-red-100 text-red-700",
    CANCELLED: "bg-red-100 text-red-700",
  }
  const cls = map[status] || "bg-gray-100 text-gray-700"
  return (
    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${cls}`}>
      {status.replace(/_/g, " ")}
    </span>
  )
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<ServerOrderRecord[]>([])
  const [transactions, setTransactions] = useState<PaymentTransactionRecord[]>([])
  const [refunds, setRefunds] = useState<RefundRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [collectOrder, setCollectOrder] = useState<ServerOrderRecord | null>(null)
  const [collectAmount, setCollectAmount] = useState("")
  const [collectMethod, setCollectMethod] = useState<"Cash" | "UPI">("Cash")
  const [collectNote, setCollectNote] = useState("")
  const [collecting, setCollecting] = useState(false)

  const getAdminHeaders = () => {
    const email =
      typeof window !== "undefined" ? localStorage.getItem("adminEmail") || "" : ""
    return {
      "Content-Type": "application/json",
      "x-admin-auth": "1",
      "x-admin-email": email,
    }
  }

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/orders", { cache: "no-store" })
      const json = await res.json()
      setOrders(Array.isArray(json?.orders) ? json.orders : [])
      setTransactions(Array.isArray(json?.transactions) ? json.transactions : [])
      setRefunds(Array.isArray(json?.refunds) ? json.refunds : [])
    } catch (e: any) {
      setError(e?.message || "Failed to load orders")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const openCollectModal = (o: ServerOrderRecord) => {
    setCollectOrder(o)
    setCollectAmount(String(o.remainingCodAmount))
    setCollectMethod("Cash")
    setCollectNote("")
    setError(null)
  }

  const handleConfirmCodCollection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!collectOrder) return
    setCollecting(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(collectOrder.orderId)}/cod-collect`,
        {
          method: "POST",
          headers: getAdminHeaders(),
          body: JSON.stringify({
            collectedAmount: Number(collectAmount),
            collectionMethod: collectMethod,
            note: collectNote,
          }),
        }
      )
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to record collection")
      setCollectOrder(null)
      await loadOrders()
    } catch (e: any) {
      setError(e?.message || "Failed to collect COD")
    } finally {
      setCollecting(false)
    }
  }

  const handleStatusChange = async (orderId: string, orderStatus: OrderStatus) => {
    setError(null)
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: getAdminHeaders(),
          body: JSON.stringify({ orderStatus }),
        }
      )
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to update status")
      await loadOrders()
    } catch (e: any) {
      setError(e?.message || "Failed to update order status")
    }
  }

  const handleCancelRefund = async (orderId: string) => {
    setError(null)
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/cancel-refund`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "Cancelled & refunded by Admin" }),
        }
      )
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to cancel/refund")
      await loadOrders()
    } catch (e: any) {
      setError(e?.message || "Refund failed")
    }
  }

  return (
    <div className="p-4 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Orders &amp; COD Delivery Collection
          </h1>
          <p className="text-xs text-gray-500">
            Track online prepaid orders, 20% advance COD orders, delivery collection, and refunds.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#173B65] text-white text-xs font-medium hover:bg-[#122E50]"
          >
            <Settings className="w-3.5 h-3.5" />
            Payment &amp; Charges
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-gray-500 bg-white rounded-xl border">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="p-10 text-center text-sm text-gray-500 bg-white rounded-xl border">
          No customer orders have been placed yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const isCod = o.paymentMode === "COD"
            return (
              <div
                key={o.orderId}
                className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-gray-900">
                      {o.orderId}
                    </span>
                    <StatusPill status={o.orderStatus} />
                    <StatusPill status={o.paymentStatus} />
                    <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                      {isCod ? "Cash on Delivery" : "Online Prepaid"}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(o.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {/* Customer & Delivery Info */}
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-700">
                      Customer &amp; Delivery Address
                    </div>
                    <div className="font-bold text-gray-900">
                      {o.customer.name} • {o.customer.phone}
                    </div>
                    <div className="text-gray-600">{o.customer.address}</div>
                  </div>

                  {/* Price & COD Payment Breakdown */}
                  <div className="space-y-1">
                    <div className="font-semibold text-gray-700">
                      Payment Breakdown
                    </div>
                    <div>
                      Total Order Amount:{" "}
                      <strong>₹{o.finalTotal.toLocaleString()}</strong>
                    </div>
                    <div>
                      {isCod ? "Advance Paid" : "Paid Online"} (
                      {o.advancePercentage}%):{" "}
                      <strong className="text-[#087F5B]">
                        ₹
                        {(o.advancePaymentStatus === "PAID"
                          ? o.advanceAmount
                          : 0
                        ).toLocaleString()}
                      </strong>{" "}
                      ({o.advancePaymentStatus})
                    </div>
                    {isCod && (
                      <div>
                        Remaining COD to Collect:{" "}
                        <strong
                          className={
                            o.remainingCodAmount > 0
                              ? "text-[#173B65]"
                              : "text-[#087F5B]"
                          }
                        >
                          ₹{o.remainingCodAmount.toLocaleString()}
                        </strong>
                        {o.codCollectedAmount > 0 && (
                          <span className="text-gray-500">
                            {" "}
                            (Collected ₹{o.codCollectedAmount} via{" "}
                            {o.codCollectionMethod})
                          </span>
                        )}
                      </div>
                    )}
                    {o.advanceTransactionId && (
                      <div className="text-[11px] text-gray-500">
                        Advance Txn: {o.advanceTransactionId}
                      </div>
                    )}
                  </div>

                  {/* Admin Actions */}
                  <div className="flex flex-col justify-between gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-gray-600 mb-1">
                        Update Delivery Status
                      </label>
                      <select
                        value={o.orderStatus}
                        disabled={o.orderStatus === "CANCELLED"}
                        onChange={(e) =>
                          handleStatusChange(
                            o.orderId,
                            e.target.value as OrderStatus
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                      >
                        <option value="PENDING_PAYMENT">PENDING PAYMENT</option>
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="PACKED">PACKED</option>
                        <option value="OUT_FOR_DELIVERY">OUT FOR DELIVERY</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {isCod &&
                        o.advancePaymentStatus === "PAID" &&
                        o.remainingCodAmount > 0 &&
                        o.orderStatus !== "CANCELLED" && (
                          <button
                            type="button"
                            onClick={() => openCollectModal(o)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#087F5B] hover:bg-[#066749] text-white text-xs font-semibold"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            Collect COD (₹{o.remainingCodAmount})
                          </button>
                        )}

                      {o.orderStatus !== "CANCELLED" &&
                        o.orderStatus !== "DELIVERED" && (
                          <button
                            type="button"
                            onClick={() => handleCancelRefund(o.orderId)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Cancel &amp; Refund
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Payment Transaction & Refund Audit Tables */}
      {(transactions.length > 0 || refunds.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2">
            <h2 className="text-sm font-bold text-gray-900">
              Payment Transaction Audit ({transactions.length})
            </h2>
            <div className="overflow-auto max-h-60">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-2 text-left">Order</th>
                    <th className="p-2 text-left">Type / Gateway</th>
                    <th className="p-2 text-left">Txn ID</th>
                    <th className="p-2 text-left">Amount</th>
                    <th className="p-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id} className="border-t">
                      <td className="p-2 font-medium">{t.orderId}</td>
                      <td className="p-2">
                        <div>{t.transactionType}</div>
                        <div className="text-[10px] text-gray-500">
                          {t.gateway || t.verifiedBy}
                        </div>
                      </td>
                      <td className="p-2 text-[11px] font-mono">
                        {t.gatewayTransactionId}
                      </td>
                      <td className="p-2">₹{t.amountRupees.toLocaleString()}</td>
                      <td className="p-2">
                        <StatusPill status={t.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-2">
            <h2 className="text-sm font-bold text-gray-900">
              Refund History ({refunds.length})
            </h2>
            <div className="overflow-auto max-h-60">
              <table className="min-w-full text-xs">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-2 text-left">Order</th>
                    <th className="p-2 text-left">Refund</th>
                    <th className="p-2 text-left">Txn ID</th>
                    <th className="p-2 text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {refunds.map((r) => (
                    <tr key={r.id} className="border-t">
                      <td className="p-2 font-medium">{r.orderId}</td>
                      <td className="p-2">₹{r.refundAmount.toLocaleString()}</td>
                      <td className="p-2 text-[11px]">{r.refundTransactionId}</td>
                      <td className="p-2">
                        <StatusPill status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Collect Remaining COD Modal */}
      <Dialog
        open={!!collectOrder}
        onOpenChange={(o) => !o && setCollectOrder(null)}
      >
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Collect Remaining COD</DialogTitle>
            <DialogDescription>
              Order {collectOrder?.orderId} •{" "}
              {collectOrder?.customer.name} ({collectOrder?.customer.phone})
            </DialogDescription>
          </DialogHeader>

          {collectOrder && (
            <form onSubmit={handleConfirmCodCollection} className="space-y-3 text-xs">
              <div className="rounded-lg bg-gray-50 border p-3 space-y-1">
                <div className="flex justify-between">
                  <span>Total Order Amount:</span>
                  <strong>₹{collectOrder.finalTotal.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Advance Already Paid:</span>
                  <strong className="text-[#087F5B]">
                    ₹{collectOrder.advanceAmount.toLocaleString()}
                  </strong>
                </div>
                <div className="flex justify-between pt-1 border-t">
                  <span>Collect at Delivery:</span>
                  <strong className="text-[#173B65]">
                    ₹{collectOrder.remainingCodAmount.toLocaleString()}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">
                  Collected Amount (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  max={collectOrder.remainingCodAmount}
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">
                  Collection Method
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) =>
                    setCollectMethod(e.target.value === "UPI" ? "UPI" : "Cash")
                  }
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-gray-700 mb-1">
                  Delivery Person / Note (Optional)
                </label>
                <input
                  type="text"
                  value={collectNote}
                  onChange={(e) => setCollectNote(e.target.value)}
                  placeholder="Collected by delivery executive"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300"
                />
              </div>

              <button
                type="submit"
                disabled={collecting}
                className="w-full py-2.5 rounded-lg bg-[#087F5B] hover:bg-[#066749] text-white font-semibold"
              >
                {collecting ? "Recording..." : "Confirm COD Collection"}
              </button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
