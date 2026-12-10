"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Save, Plus, Trash2, CheckCircle2, AlertCircle } from "lucide-react"
import {
  DEFAULT_PAYMENT_CHARGE_SETTINGS,
  type CouponConfig,
  type PaymentAndChargeSettings,
  type PinCodeDeliveryRule,
} from "@/lib/pricing"

export default function AdminPaymentSettingsPage() {
  const [settings, setSettings] = useState<PaymentAndChargeSettings>(
    DEFAULT_PAYMENT_CHARGE_SETTINGS
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [paytmGatewayStatus, setPaytmGatewayStatus] = useState<{
    configured: boolean
    environment: string
    host: string
  } | null>(null)

  const [newPin, setNewPin] = useState<PinCodeDeliveryRule>({
    pinCode: "",
    region: "",
    fee: 49,
    available: true,
    allowFreeDelivery: true,
    estimatedDays: "2-3 business days",
  })

  const [newCoupon, setNewCoupon] = useState<CouponConfig>({
    code: "",
    type: "FLAT",
    value: 50,
    maxDiscount: 150,
    minOrderAmount: 299,
    active: true,
    description: "",
    expiresAt: "",
  })

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/settings/payment-charges", {
          cache: "no-store",
        })
        const json = await res.json()
        if (json?.data) setSettings(json.data)

        const paytmRes = await fetch("/api/payments/paytm/config", {
          cache: "no-store",
        })
        if (paytmRes.ok) {
          const p = await paytmRes.json()
          setPaytmGatewayStatus({
            configured: Boolean(p?.configured),
            environment: String(p?.environment || "staging"),
            host: String(p?.host || "securestage.paytmpayments.com"),
          })
        }
      } catch (e: any) {
        setError(e?.message || "Failed to load settings")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const getAdminHeaders = () => {
    const email =
      typeof window !== "undefined" ? localStorage.getItem("adminEmail") || "" : ""
    return {
      "Content-Type": "application/json",
      "x-admin-auth": "1",
      "x-admin-email": email,
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const res = await fetch("/api/settings/payment-charges", {
        method: "PUT",
        headers: getAdminHeaders(),
        body: JSON.stringify(settings),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error || "Failed to save settings")
      setSettings(json.data)
      setMessage(
        "Payment & Charge settings saved. All new checkouts will use these updated rules (past orders keep their original snapshots)."
      )
    } catch (e: any) {
      setError(e?.message || "Failed to save settings")
    } finally {
      setSaving(false)
    }
  }

  const addPinRule = () => {
    const pin = newPin.pinCode.trim()
    if (!pin) return
    setSettings((prev) => ({
      ...prev,
      pinCodeRules: [
        ...prev.pinCodeRules.filter((r) => r.pinCode !== pin),
        { ...newPin, pinCode: pin },
      ],
    }))
    setNewPin({
      pinCode: "",
      region: "",
      fee: 49,
      available: true,
      allowFreeDelivery: true,
      estimatedDays: "2-3 business days",
    })
  }

  const addCoupon = () => {
    const code = newCoupon.code.trim().toUpperCase()
    if (!code) return
    setSettings((prev) => ({
      ...prev,
      coupons: [
        ...prev.coupons.filter((c) => c.code.toUpperCase() !== code),
        { ...newCoupon, code },
      ],
    }))
    setNewCoupon({
      code: "",
      type: "FLAT",
      value: 50,
      maxDiscount: 150,
      minOrderAmount: 299,
      active: true,
      description: "",
      expiresAt: "",
    })
  }

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Loading settings...</div>
  }

  return (
    <form onSubmit={handleSave} className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Settings → Payment &amp; Charges
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure delivery charges, platform &amp; packaging fees, 20% COD advance rules, coupons, and refund policies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders"
            className="px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Manage Orders
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save All Settings"}
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg bg-[#E6F4EF] border border-[#087F5B]/25 px-4 py-3 text-xs text-[#087F5B] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Delivery Settings */}
      <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Delivery Settings</h2>
          <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
            <input
              type="checkbox"
              checked={settings.deliveryEnabled}
              onChange={(e) =>
                setSettings({ ...settings, deliveryEnabled: e.target.checked })
              }
            />
            Enable Delivery Charges
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Standard Delivery Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.standardDeliveryFee}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  standardDeliveryFee: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Free Delivery Threshold (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.freeDeliveryThreshold}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  freeDeliveryThreshold: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Default Estimated Delivery
            </label>
            <input
              type="text"
              value={settings.defaultEstimatedDelivery}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  defaultEstimatedDelivery: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>
        </div>

        {/* PIN Code Rules */}
        <div className="pt-2 border-t border-gray-100 space-y-3">
          <div className="text-xs font-semibold text-gray-700">
            PIN-Code-Based Delivery Rules
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
            <input
              type="text"
              placeholder="PIN (e.g. 757036)"
              value={newPin.pinCode}
              onChange={(e) => setNewPin({ ...newPin, pinCode: e.target.value })}
              className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <input
              type="text"
              placeholder="Region"
              value={newPin.region || ""}
              onChange={(e) => setNewPin({ ...newPin, region: e.target.value })}
              className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <input
              type="number"
              min={0}
              placeholder="Fee ₹"
              value={newPin.fee}
              onChange={(e) => setNewPin({ ...newPin, fee: Number(e.target.value) })}
              className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <input
              type="text"
              placeholder="ETA"
              value={newPin.estimatedDays || ""}
              onChange={(e) =>
                setNewPin({ ...newPin, estimatedDays: e.target.value })
              }
              className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
            />
            <div className="flex flex-col gap-1 text-[11px]">
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={newPin.available}
                  onChange={(e) =>
                    setNewPin({ ...newPin, available: e.target.checked })
                  }
                />
                Available
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={newPin.allowFreeDelivery}
                  onChange={(e) =>
                    setNewPin({ ...newPin, allowFreeDelivery: e.target.checked })
                  }
                />
                Free Eligible
              </label>
            </div>
            <button
              type="button"
              onClick={addPinRule}
              className="px-3 py-2 rounded-lg bg-gray-900 text-white text-xs font-medium flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add PIN
            </button>
          </div>

          <div className="overflow-auto border border-gray-100 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-2 text-left">PIN</th>
                  <th className="p-2 text-left">Region</th>
                  <th className="p-2 text-left">Fee</th>
                  <th className="p-2 text-left">Available</th>
                  <th className="p-2 text-left">Free Above Threshold</th>
                  <th className="p-2 text-left">ETA</th>
                  <th className="p-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {settings.pinCodeRules.map((rule) => (
                  <tr key={rule.pinCode} className="border-t">
                    <td className="p-2 font-semibold">{rule.pinCode}</td>
                    <td className="p-2">{rule.region || "—"}</td>
                    <td className="p-2">₹{rule.fee}</td>
                    <td className="p-2">{rule.available ? "Yes" : "No"}</td>
                    <td className="p-2">{rule.allowFreeDelivery ? "Yes" : "No"}</td>
                    <td className="p-2">{rule.estimatedDays || "—"}</td>
                    <td className="p-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            pinCodeRules: prev.pinCodeRules.filter(
                              (r) => r.pinCode !== rule.pinCode
                            ),
                          }))
                        }
                        className="text-rose-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Platform & Packaging Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Platform Fee</h2>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={settings.platformFeeEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    platformFeeEnabled: e.target.checked,
                  })
                }
              />
              Enable
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Platform Fee per Order (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.platformFee}
              onChange={(e) =>
                setSettings({ ...settings, platformFee: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              Packaging / Handling Fee
            </h2>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={settings.packagingFeeEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    packagingFeeEnabled: e.target.checked,
                  })
                }
              />
              Enable
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Packaging Fee per Order (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.packagingFee}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  packagingFee: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
            />
          </div>
        </section>
      </div>

      {/* COD & Prepaid Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              COD Settings (Mandatory Advance)
            </h2>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={settings.codEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, codEnabled: e.target.checked })
                }
              />
              Enable COD
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Mandatory COD Advance (%)
              </label>
              <input
                type="number"
                min={1}
                max={99}
                value={settings.codAdvancePercentage}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    codAdvancePercentage: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Remaining COD (%)
              </label>
              <input
                type="text"
                readOnly
                value={`${Math.max(0, 100 - settings.codAdvancePercentage)}% (Auto)`}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Min COD Order Amount (₹)
              </label>
              <input
                type="number"
                min={0}
                value={settings.codMinOrderAmount}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    codMinOrderAmount: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Max COD Order (₹, 0 = unlimited)
              </label>
              <input
                type="number"
                min={0}
                value={settings.codMaxOrderAmount}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    codMaxOrderAmount: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-gray-700 pt-1">
            <input
              type="checkbox"
              checked={settings.allowPartialCodCollection}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  allowPartialCodCollection: e.target.checked,
                })
              }
            />
            Allow partial COD collection at delivery
          </label>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              Online Prepaid Settings
            </h2>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={settings.prepaidEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    prepaidEnabled: e.target.checked,
                  })
                }
              />
              Enable Prepaid
            </label>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Prepaid Advance Requirement
            </label>
            <input
              type="text"
              readOnly
              value="100% Online Payment"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-600"
            />
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-gray-800">
                Paytm Payment Gateway
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  paytmGatewayStatus?.configured
                    ? "bg-[#E6F4EF] text-[#087F5B]"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {paytmGatewayStatus?.configured
                  ? `Configured (${paytmGatewayStatus.environment.toUpperCase()})`
                  : "Env Keys Missing"}
              </span>
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-700">
              <input
                type="checkbox"
                checked={settings.paytmEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paytmEnabled: e.target.checked,
                  })
                }
              />
              Enable Paytm Checkout (UPI, Cards, Wallet, NetBanking)
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-700">
              <input
                type="checkbox"
                checked={settings.manualUpiFallbackEnabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    manualUpiFallbackEnabled: e.target.checked,
                  })
                }
              />
              Allow Manual Merchant UPI / UTR Verification Fallback
            </label>
            <p className="text-[11px] text-gray-500">
              Gateway Host: <code className="font-mono">{paytmGatewayStatus?.host || "securestage.paytmpayments.com"}</code> • Set <code className="font-mono">PAYTM_MID</code> &amp; <code className="font-mono">PAYTM_MERCHANT_KEY</code> in server environment variables.
            </p>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-2">
            <h3 className="text-xs font-semibold text-gray-700">
              Refund &amp; Cancellation Policy
            </h3>
            <label className="flex items-center gap-2 text-xs text-gray-700">
              <input
                type="checkbox"
                checked={settings.refundPolicy.codAdvanceRefundable}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    refundPolicy: {
                      ...settings.refundPolicy,
                      codAdvanceRefundable: e.target.checked,
                    },
                  })
                }
              />
              COD Advance is refundable on valid cancellation
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-gray-600 mb-1">
                  Full Refund Window (hours)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.refundPolicy.fullRefundWindowHours}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      refundPolicy: {
                        ...settings.refundPolicy,
                        fullRefundWindowHours: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-600 mb-1">
                  Late Cancellation Fee (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={settings.refundPolicy.cancellationFeePercent}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      refundPolicy: {
                        ...settings.refundPolicy,
                        cancellationFeePercent: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Coupons Management */}
      <section className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
        <h2 className="font-semibold text-gray-900">Coupon Codes</h2>
        <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 items-end">
          <input
            type="text"
            placeholder="Code (e.g. SAVE10)"
            value={newCoupon.code}
            onChange={(e) =>
              setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
            }
            className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs uppercase"
          />
          <select
            value={newCoupon.type}
            onChange={(e) =>
              setNewCoupon({
                ...newCoupon,
                type: e.target.value === "PERCENT" ? "PERCENT" : "FLAT",
              })
            }
            className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
          >
            <option value="FLAT">Flat ₹</option>
            <option value="PERCENT">Percent %</option>
          </select>
          <input
            type="number"
            min={1}
            placeholder="Value"
            value={newCoupon.value}
            onChange={(e) =>
              setNewCoupon({ ...newCoupon, value: Number(e.target.value) })
            }
            className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
          />
          <input
            type="number"
            min={0}
            placeholder="Min Order ₹"
            value={newCoupon.minOrderAmount || 0}
            onChange={(e) =>
              setNewCoupon({
                ...newCoupon,
                minOrderAmount: Number(e.target.value),
              })
            }
            className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
          />
          <input
            type="number"
            min={0}
            placeholder="Max Off ₹"
            value={newCoupon.maxDiscount || 0}
            onChange={(e) =>
              setNewCoupon({
                ...newCoupon,
                maxDiscount: Number(e.target.value),
              })
            }
            className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
          />
          <input
            type="date"
            title="Expiry date (optional)"
            value={newCoupon.expiresAt || ""}
            onChange={(e) =>
              setNewCoupon({ ...newCoupon, expiresAt: e.target.value })
            }
            className="px-2.5 py-2 rounded-lg border border-gray-300 text-xs"
          />
          <button
            type="button"
            onClick={addCoupon}
            className="px-3 py-2 rounded-lg bg-gray-900 text-white text-xs font-medium flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Coupon
          </button>
        </div>

        <div className="overflow-auto border border-gray-100 rounded-lg">
          <table className="min-w-full text-xs">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-2 text-left">Code</th>
                <th className="p-2 text-left">Type</th>
                <th className="p-2 text-left">Value</th>
                <th className="p-2 text-left">Min Order</th>
                <th className="p-2 text-left">Expires</th>
                <th className="p-2 text-left">Active</th>
                <th className="p-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {settings.coupons.map((c) => (
                <tr key={c.code} className="border-t">
                  <td className="p-2 font-bold">{c.code}</td>
                  <td className="p-2">{c.type}</td>
                  <td className="p-2">
                    {c.type === "FLAT" ? `₹${c.value}` : `${c.value}%`}
                  </td>
                  <td className="p-2">₹{c.minOrderAmount || 0}</td>
                  <td className="p-2">
                    <input
                      type="date"
                      value={(c.expiresAt || "").slice(0, 10)}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          coupons: prev.coupons.map((item) =>
                            item.code === c.code
                              ? { ...item, expiresAt: e.target.value }
                              : item
                          ),
                        }))
                      }
                      className="rounded border border-gray-200 px-1 py-0.5 text-[11px]"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="checkbox"
                      checked={c.active}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          coupons: prev.coupons.map((item) =>
                            item.code === c.code
                              ? { ...item, active: e.target.checked }
                              : item
                          ),
                        }))
                      }
                    />
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          coupons: prev.coupons.filter((i) => i.code !== c.code),
                        }))
                      }
                      className="text-rose-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </form>
  )
}
