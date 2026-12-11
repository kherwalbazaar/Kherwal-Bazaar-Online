"use client"

import { useEffect, useMemo, useState } from "react"
import {
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Copy,
  Check,
  CheckCircle2,
  ExternalLink,
  Plus,
  Pencil,
  Banknote,
  AlertTriangle,
  RefreshCw,
  Tag,
  Wallet,
} from "lucide-react"
import { useApp } from "./AppProvider"
import { buildCustomerAuthHeaders } from "@/lib/supabaseService"
import OrderPlacedCard from "./OrderPlacedCard"
import AddressForm from "./AddressForm"
import AddressLabelBadge, { getAddressLabelIcon } from "./AddressLabelBadge"
import PriceBreakdownCard from "./PriceBreakdownCard"
import {
  ADDRESS_LABELS,
  EMPTY_STRUCTURED_ADDRESS,
  formatStructuredAddress,
  validateStructuredAddress,
  type AddressLabel,
  type StructuredAddress,
} from "@/lib/address"
import {
  calculateOrderBreakdown,
  getCouponAutomatedStatus,
  type OrderPriceBreakdown,
} from "@/lib/pricing"

declare global {
  interface Window {
    Paytm?: {
      CheckoutJS?: {
        init: (config: Record<string, unknown>) => Promise<void>
        invoke: () => void
        close?: () => void
      }
    }
  }
}

function loadPaytmCheckoutScript(host: string, mid: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("Paytm Checkout requires a browser environment."))
      return
    }
    if (window.Paytm?.CheckoutJS) {
      resolve()
      return
    }
    const scriptId = `paytm-checkout-js-${mid}`
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true })
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load Paytm Checkout SDK.")),
        { once: true }
      )
      return
    }
    const script = document.createElement("script")
    script.id = scriptId
    script.src = `https://${host}/merchantpgpui/checkoutjs/merchants/${encodeURIComponent(
      mid
    )}.js`
    script.async = true
    script.crossOrigin = "anonymous"
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error("Failed to load Paytm Checkout SDK."))
    document.body.appendChild(script)
  })
}

const MERCHANT_UPI_ID = "9583252256@ybl"
const MERCHANT_NAME = "KHERWAL BAZAAR"

type PaytmGatewayConfig = {
  configured: boolean
  environment: "staging" | "production"
  paytmEnabled: boolean
  manualUpiFallbackEnabled: boolean
}

type PendingSession = {
  orderId: string
  amountRupees: number
  amountPaise: number
  currency: "INR"
  paymentMode: "ONLINE" | "COD"
  signature: string
}

export default function OnlineCheckoutModal() {
  const {
    cart,
    profile,
    authSession,
    couponCode,
    setCouponCode,
    paymentSettings,
    refreshPaymentSettings,
    savedAddresses,
    addSavedAddress,
    updateSavedAddress,
    showFeedbackToast,
    isAuthenticated,
    checkoutItems,
    setCheckoutItems,
    latestPlacedOrder,
    setLatestPlacedOrder,
    recordCustomerOrder,
    walletBalance,
    refreshWallet,
    setCartOpen,
  } = useApp()

  const [useWallet, setUseWallet] = useState(true)

  const [paymentMode, setPaymentMode] = useState<"ONLINE" | "COD">("ONLINE")
  const [onlineMethod, setOnlineMethod] = useState<
    | "Paytm Gateway (UPI / Card / NetBanking)"
    | "UPI / PhonePe / GPay"
    | "Debit / Credit Card / NetBanking"
  >("Paytm Gateway (UPI / Card / NetBanking)")
  const [note, setNote] = useState("")
  const [couponInput, setCouponInput] = useState(couponCode)
  const [error, setError] = useState<string | null>(null)
  const [copiedUpi, setCopiedUpi] = useState(false)

  // Server quote & pending payment session
  const [serverQuote, setServerQuote] = useState<OrderPriceBreakdown | null>(null)
  const [pendingSession, setPendingSession] = useState<PendingSession | null>(null)
  const [submittingOrder, setSubmittingOrder] = useState(false)
  const [verifyingPayment, setVerifyingPayment] = useState(false)
  const [transactionId, setTransactionId] = useState("")
  const [paymentFailureMsg, setPaymentFailureMsg] = useState<string | null>(null)
  const [paytmConfig, setPaytmConfig] = useState<PaytmGatewayConfig>({
    configured: false,
    environment: "staging",
    paytmEnabled: true,
    manualUpiFallbackEnabled: true,
  })
  const [paytmLaunching, setPaytmLaunching] = useState(false)
  const [activePaytmOrderId, setActivePaytmOrderId] = useState<string | null>(null)
  const [paytmPendingMsg, setPaytmPendingMsg] = useState<string | null>(null)
  const [showManualFallback, setShowManualFallback] = useState(false)

  // Saved address selection vs Add/Edit form mode
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [savingAddress, setSavingAddress] = useState(false)
  const [formMode, setFormMode] = useState<"closed" | "add" | "edit">("closed")
  const [editingId, setEditingId] = useState<string | null>(null)

  const [label, setLabel] = useState<AddressLabel>("Home")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [structuredAddress, setStructuredAddress] = useState<StructuredAddress>(
    EMPTY_STRUCTURED_ADDRESS
  )
  const [availability, setAvailability] = useState({
    hasStates: false,
    hasDistricts: false,
    hasBlocks: false,
  })

  useEffect(() => {
    if (checkoutItems && checkoutItems.length > 0) {
      refreshPaymentSettings()
      fetch("/api/payments/paytm/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((cfg) => {
          if (cfg && typeof cfg.configured === "boolean") {
            setPaytmConfig({
              configured: cfg.configured,
              environment: cfg.environment === "production" ? "production" : "staging",
              paytmEnabled: cfg.paytmEnabled !== false,
              manualUpiFallbackEnabled: cfg.manualUpiFallbackEnabled !== false,
            })
            setShowManualFallback(!cfg.configured || cfg.paytmEnabled === false)
          }
        })
        .catch(() => {})
      setNote("")
      setTransactionId("")
      setPaymentFailureMsg(null)
      setPaytmPendingMsg(null)
      setActivePaytmOrderId(null)
      setPendingSession(null)
      setError(null)
      setCouponInput(couponCode)
      setPaymentMode(paymentSettings.prepaidEnabled ? "ONLINE" : "COD")

      if (savedAddresses.length > 0) {
        const def = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0]
        setSelectedAddressId(def.id)
        setFormMode("closed")
        setEditingId(null)
      } else {
        setSelectedAddressId(null)
        setFormMode("add")
        setEditingId(null)
        setLabel("Home")
        setName(profile.name === "Guest User" ? "" : profile.name)
        setPhone(profile.phone || "")
        setStructuredAddress(
          profile.structuredAddress
            ? { ...EMPTY_STRUCTURED_ADDRESS, ...profile.structuredAddress }
            : { ...EMPTY_STRUCTURED_ADDRESS }
        )
      }
    }
  }, [checkoutItems, savedAddresses, profile, couponCode, refreshPaymentSettings, paymentSettings.prepaidEnabled])

  const selectedSavedAddress = savedAddresses.find(
    (a) => a.id === selectedAddressId
  )

  const activePinCode =
    formMode !== "closed" || savedAddresses.length === 0
      ? structuredAddress.pinCode
      : selectedSavedAddress?.structuredAddress?.pinCode || ""

  const itemsToOrder = checkoutItems || []

  // Local instant preview + server-authoritative quote sync
  const localBreakdown = useMemo(
    () =>
      calculateOrderBreakdown({
        items: itemsToOrder,
        couponCode,
        pinCode: activePinCode,
        paymentMode,
        settings: paymentSettings,
      }),
    [itemsToOrder, couponCode, activePinCode, paymentMode, paymentSettings]
  )

  useEffect(() => {
    if (!checkoutItems || checkoutItems.length === 0) return
    let cancelled = false
    async function syncQuote() {
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: checkoutItems,
            couponCode,
            pinCode: activePinCode,
            paymentMode,
            customer: {
              uid: profile.uid || authSession?.uid || undefined,
              phone: profile.phone || authSession?.phone || undefined,
              email: profile.email || authSession?.email || undefined,
            },
          }),
        })
        if (res.ok && !cancelled) {
          const json = await res.json()
          if (json?.breakdown) setServerQuote(json.breakdown)
        }
      } catch {
        // fallback to local calculation
      }
    }
    syncQuote()
    return () => {
      cancelled = true
    }
  }, [
    checkoutItems,
    couponCode,
    activePinCode,
    paymentMode,
    profile.uid,
    profile.phone,
    profile.email,
    authSession?.uid,
    authSession?.phone,
    authSession?.email,
  ])

  if (!checkoutItems && !latestPlacedOrder) return null

  const breakdown = serverQuote || localBreakdown
  const walletApplied =
    useWallet && walletBalance > 0
      ? Math.min(walletBalance, breakdown.advanceAmount)
      : 0
  const netPayableAmount = Math.max(0, breakdown.advanceAmount - walletApplied)
  const itemCount = itemsToOrder.reduce((sum, i) => sum + i.qty, 0)
  const remainingCartCount = Math.max(0, cart.length - itemsToOrder.length)

  const handleCloseAll = () => {
    setCheckoutItems(null)
    setLatestPlacedOrder(null)
    setPendingSession(null)
    setPaymentFailureMsg(null)
    setError(null)
  }

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT_UPI_ID)
      setCopiedUpi(true)
      setTimeout(() => setCopiedUpi(false), 1800)
    } catch {}
  }

  const openAddNewAddress = () => {
    setFormMode("add")
    setEditingId(null)
    setLabel("Office")
    setName(profile.name === "Guest User" ? "" : profile.name)
    setPhone(profile.phone || "")
    setStructuredAddress({ ...EMPTY_STRUCTURED_ADDRESS })
    setError(null)
  }

  const openEditAddress = (id: string) => {
    const target = savedAddresses.find((a) => a.id === id)
    if (!target) return
    setFormMode("edit")
    setEditingId(target.id)
    setLabel(
      ADDRESS_LABELS.includes(target.label as AddressLabel)
        ? (target.label as AddressLabel)
        : "Other"
    )
    setName(target.recipientName || "")
    setPhone(target.phone || "")
    setStructuredAddress({
      ...EMPTY_STRUCTURED_ADDRESS,
      ...target.structuredAddress,
    })
    setError(null)
  }

  const validateAndSaveInlineAddress = async () => {
    if (savingAddress) return null
    if (!name.trim()) {
      setError("Please enter recipient full name.")
      return null
    }
    const addrError = validateStructuredAddress(structuredAddress, availability)
    if (addrError) {
      setError(addrError)
      return null
    }
    const cleanPhone = phone.replace(/\D/g, "")
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.")
      return null
    }

    const cleanStruct: StructuredAddress = {
      ...structuredAddress,
      pinCode: structuredAddress.pinCode.trim(),
    }

    setSavingAddress(true)
    try {
      if (formMode === "edit" && editingId) {
        const res = await updateSavedAddress(editingId, {
          label,
          recipientName: name.trim(),
          phone: phone.trim(),
          structuredAddress: cleanStruct,
        })
        if (!res.ok) {
          const msg = res.error || "Could not update address in database."
          setError(msg)
          showFeedbackToast("error", msg)
          return null
        }
        setSelectedAddressId(editingId)
        setFormMode("closed")
        setEditingId(null)
        return {
          label,
          recipientName: name.trim(),
          phone: phone.trim(),
          structuredAddress: cleanStruct,
          formattedAddress: formatStructuredAddress(cleanStruct),
        }
      }

      const res = await addSavedAddress({
        label,
        recipientName: name.trim(),
        phone: phone.trim(),
        structuredAddress: cleanStruct,
        isDefault: savedAddresses.length === 0,
      })
      if (!res.ok || !res.address) {
        const msg = res.error || "Could not save address to database."
        setError(msg)
        showFeedbackToast("error", msg)
        return null
      }
      setSelectedAddressId(res.address.id)
      setFormMode("closed")
      setEditingId(null)
      if (isAuthenticated) {
        showFeedbackToast("success", "Your address saved successfully!")
      }
      return res.address
    } finally {
      setSavingAddress(false)
    }
  }

  // Order Confirmation Screen (after verified payment)
  if (latestPlacedOrder) {
    return (
      <div
        className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-[2px] flex justify-center items-end sm:items-center"
        onClick={handleCloseAll}
      >
        <div
          className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="brand-header-bg px-5 py-4 text-white flex items-center justify-between shrink-0">
            <div>
              <h2 className="font-bold text-base leading-tight">
                Order Confirmation
              </h2>
              <p className="text-[11px] text-white/85">
                {latestPlacedOrder.paymentMode === "COD"
                  ? `COD Confirmed (${latestPlacedOrder.advancePercentage}% Advance Paid)`
                  : "Online Prepaid Order Confirmed"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
              aria-label="Close order confirmation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <OrderPlacedCard
              order={latestPlacedOrder}
              showContinue
              onDone={() => {
                handleCloseAll()
                setCartOpen(false)
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  // Step 8-12: Initiate Pending Order on Server
  const handleInitiatePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setPaymentFailureMsg(null)

    if (!breakdown.deliveryAvailable) {
      setError(
        breakdown.deliveryUnavailableReason ||
          "Delivery is unavailable at this PIN code."
      )
      return
    }
    if (paymentMode === "COD" && !breakdown.codEligible) {
      setError(
        breakdown.codIneligibleReason ||
          "Cash on Delivery is unavailable for this order."
      )
      return
    }
    if (paymentMode === "ONLINE" && !breakdown.prepaidEligible) {
      setError("Online payment is currently unavailable.")
      return
    }

    let chosenCustomer: {
      name: string
      phone: string
      address: string
      addressLabel?: string
      structuredAddress?: StructuredAddress
    } | null = null

    if (formMode !== "closed" || savedAddresses.length === 0) {
      const saved = await validateAndSaveInlineAddress()
      if (!saved) return
      chosenCustomer = {
        name: saved.recipientName,
        phone: saved.phone,
        address: saved.formattedAddress,
        addressLabel: saved.label,
        structuredAddress: saved.structuredAddress,
      }
    } else if (selectedSavedAddress) {
      const savedName = (selectedSavedAddress.recipientName || "").trim()
      const savedPhone = (selectedSavedAddress.phone || "").trim()
      const savedAddrText = (
        selectedSavedAddress.formattedAddress ||
        formatStructuredAddress(selectedSavedAddress.structuredAddress)
      ).trim()

      if (!savedName || savedPhone.replace(/\D/g, "").length < 10 || !savedAddrText) {
        openEditAddress(selectedSavedAddress.id)
        setError("Please complete recipient name, mobile number, and address details.")
        return
      }

      chosenCustomer = {
        name: savedName,
        phone: savedPhone,
        address: savedAddrText,
        addressLabel: selectedSavedAddress.label,
        structuredAddress: selectedSavedAddress.structuredAddress,
      }
    } else {
      setError("Please select or add a delivery address.")
      return
    }

    setSubmittingOrder(true)
    try {
      const authHeaders = await buildCustomerAuthHeaders()
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: authHeaders || { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: itemsToOrder,
          couponCode,
          paymentMode,
          paymentMethod:
            paymentMode === "COD"
              ? `Cash on Delivery (${breakdown.advancePercentage}% Advance Online)`
              : onlineMethod,
          customer: {
            ...chosenCustomer,
            email: profile.email || authSession?.email || undefined,
            uid: profile.uid || authSession?.uid || undefined,
            note: note.trim(),
          },
          useWallet: useWallet && walletBalance > 0,
          existingPendingOrderId: pendingSession?.orderId || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Failed to initiate checkout session")
      }
      if (json.order) {
        recordCustomerOrder(json.order)
      }
      if (json.order?.orderStatus === "CONFIRMED") {
        void refreshWallet()
        setPendingSession(null)
        setActivePaytmOrderId(null)
        setPaytmPendingMsg(null)
        setCheckoutItems(null)
      } else {
        setPendingSession(json.paymentSession)
        setActivePaytmOrderId(null)
        setPaytmPendingMsg(null)
      }
    } catch (err: any) {
      setError(err?.message || "Unable to start payment session")
    } finally {
      setSubmittingOrder(false)
    }
  }

  // Paytm Server Verification (calls /v3/order/status on server)
  const handleVerifyPaytmOrder = async (paytmOrderIdOverride?: string) => {
    if (!pendingSession) return
    setError(null)
    setPaymentFailureMsg(null)
    setPaytmPendingMsg(null)
    setVerifyingPayment(true)
    try {
      const res = await fetch("/api/payments/paytm/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: pendingSession.orderId,
          paytmOrderId: paytmOrderIdOverride || activePaytmOrderId || undefined,
          signature: pendingSession.signature,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Paytm verification failed")
      }

      if (json.order) {
        recordCustomerOrder(json.order)
      }

      if (json.status === "PAID" && json.order?.orderStatus === "CONFIRMED") {
        void refreshWallet()
        setPendingSession(null)
        setActivePaytmOrderId(null)
        setCheckoutItems(null)
      } else if (json.status === "PENDING") {
        setPaytmPendingMsg(
          json.paytmStatus?.resultMsg ||
            "Paytm reports this transaction is still pending. Please wait a moment and check status again."
        )
      } else {
        setPaymentFailureMsg(
          json.paytmStatus?.resultMsg ||
            "Paytm payment was not completed. Your order is not confirmed yet — you can safely retry."
        )
      }
    } catch (err: any) {
      setError(err?.message || "Unable to verify Paytm payment status")
    } finally {
      setVerifyingPayment(false)
    }
  }

  // Launch Paytm JS Checkout Overlay
  const handlePayWithPaytm = async () => {
    if (!pendingSession) return
    setError(null)
    setPaymentFailureMsg(null)
    setPaytmPendingMsg(null)
    setPaytmLaunching(true)

    try {
      const res = await fetch("/api/payments/paytm/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: pendingSession.orderId,
          signature: pendingSession.signature,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Failed to start Paytm Checkout")
      }

      const launchedPaytmOrderId = String(json.paytmOrderId || pendingSession.orderId)
      setActivePaytmOrderId(launchedPaytmOrderId)

      await loadPaytmCheckoutScript(json.host, json.mid)

      if (!window.Paytm?.CheckoutJS) {
        throw new Error("Paytm Checkout SDK unavailable after loading.")
      }

      const config = {
        root: "",
        flow: "DEFAULT",
        data: {
          orderId: launchedPaytmOrderId,
          token: json.txnToken,
          tokenType: "TXN_TOKEN",
          amount: json.amount,
        },
        handler: {
          transactionStatus: async () => {
            try {
              window.Paytm?.CheckoutJS?.close?.()
            } catch {}
            setPaytmLaunching(false)
            await handleVerifyPaytmOrder(launchedPaytmOrderId)
          },
          notifyMerchant: (eventName: string, data: unknown) => {
            if (eventName === "APP_CLOSED") {
              setPaytmLaunching(false)
              setPaytmPendingMsg(
                "Paytm checkout window was closed. If you completed the payment, click 'Check Paytm Status' below."
              )
            } else if (eventName === "SESSION_EXPIRED") {
              setPaytmLaunching(false)
              setPaymentFailureMsg("Paytm session expired. Please click Pay with Paytm again.")
            } else {
              void data
            }
          },
        },
      }

      await window.Paytm.CheckoutJS.init(config)
      window.Paytm.CheckoutJS.invoke()
    } catch (err: any) {
      setPaytmLaunching(false)
      setError(err?.message || "Unable to open Paytm payment gateway")
    }
  }

  // Step 10-12: Server-Side Payment Verification (Success / Failed / Cancelled)
  const handleVerifyPayment = async (outcome: "SUCCESS" | "FAILED" | "CANCELLED") => {
    if (!pendingSession) return
    setError(null)
    setPaymentFailureMsg(null)

    if (outcome === "SUCCESS") {
      const cleanTx = transactionId.trim()
      if (!cleanTx || cleanTx.length < 6) {
        setError(
          "Please enter a valid Transaction / UTR ID (minimum 6 characters) to verify payment."
        )
        return
      }
    }

    setVerifyingPayment(true)
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: pendingSession.orderId,
          transactionId: outcome === "SUCCESS" ? transactionId.trim() : undefined,
          amountPaise: pendingSession.amountPaise,
          currency: pendingSession.currency,
          signature: pendingSession.signature,
          outcome,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Payment verification failed")
      }

      if (outcome === "SUCCESS" && json.order?.orderStatus === "CONFIRMED") {
        recordCustomerOrder(json.order)
        void refreshWallet()
        setPendingSession(null)
        setCheckoutItems(null)
      } else {
        if (json.order) recordCustomerOrder(json.order)
        setPaymentFailureMsg(
          outcome === "CANCELLED"
            ? "Payment was cancelled. Your order is NOT confirmed yet — you can retry payment safely without duplicate charges."
            : "Payment verification failed. Your order is NOT confirmed yet — please check your UTR ID and retry."
        )
      }
    } catch (err: any) {
      setError(err?.message || "Unable to verify payment")
    } finally {
      setVerifyingPayment(false)
    }
  }

  const upiDeepLink = pendingSession
    ? `upi://pay?pa=${encodeURIComponent(
        MERCHANT_UPI_ID
      )}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${
        pendingSession.amountRupees
      }&cu=INR&tn=${encodeURIComponent(
        `${pendingSession.orderId} (${
          pendingSession.paymentMode === "COD" ? "20% COD Advance" : "Prepaid"
        })`
      )}`
    : ""

  // Payment Gateway Verification Step (after creating PENDING_PAYMENT order)
  if (pendingSession) {
    const isCod = pendingSession.paymentMode === "COD"
    return (
      <div
        className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-[2px] flex justify-center items-end sm:items-center"
        onClick={handleCloseAll}
      >
        <div
          className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="brand-header-bg px-5 py-4 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5" />
              <div>
                <h2 className="font-bold text-base leading-tight">
                  {isCod ? "Pay COD Advance (20%)" : "Complete Online Payment"}
                </h2>
                <p className="text-[11px] text-white/85">
                  Order {pendingSession.orderId} • Server-Verified Payment
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
              aria-label="Close payment"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Payment Summary Banner */}
            <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#6B7280]">
                <span>Order ID</span>
                <span className="font-bold text-[#173B65]">
                  {pendingSession.orderId}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#6B7280]">
                <span>Total Order Amount</span>
                <span className="font-semibold text-[#252B35]">
                  ₹{breakdown.finalTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
                <span className="text-xs font-bold text-[#173B65]">
                  {isCod
                    ? `Advance Payable Now (${breakdown.advancePercentage}%)`
                    : "Amount Payable Now (100%)"}
                </span>
                <span className="text-xl font-extrabold text-[#173B65]">
                  ₹{pendingSession.amountRupees.toLocaleString()}
                </span>
              </div>
              {isCod && (
                <div className="flex items-center justify-between text-xs text-[#252B35] font-semibold">
                  <span>Remaining Cash on Delivery ({100 - breakdown.advancePercentage}%)</span>
                  <span>₹{breakdown.remainingCodAmount.toLocaleString()}</span>
                </div>
              )}
            </div>

            {paymentFailureMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-700">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Payment Not Completed</div>
                  <p className="mt-0.5">{paymentFailureMsg}</p>
                </div>
              </div>
            )}

            {paytmPendingMsg && (
              <div className="rounded-xl bg-[#F3F6F9] border border-[#173B65]/25 p-3 flex items-start gap-2 text-xs text-[#173B65]">
                <RefreshCw className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Payment Verification Pending</div>
                  <p className="mt-0.5 text-[#252B35]">{paytmPendingMsg}</p>
                </div>
              </div>
            )}

            {/* Primary Gateway: Paytm Payment Gateway */}
            {paytmConfig.paytmEnabled && (
              <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#173B65] text-white text-[10px] font-extrabold tracking-wide">
                        PAYTM
                      </span>
                      <span className="text-xs font-extrabold text-[#252B35]">
                        Paytm Payment Gateway
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">
                      Pay securely via UPI, Paytm Wallet, Debit/Credit Card, or NetBanking
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      paytmConfig.configured
                        ? "bg-[#E6F4EF] text-[#087F5B]"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {paytmConfig.configured
                      ? paytmConfig.environment === "production"
                        ? "LIVE"
                        : "TEST"
                      : "SETUP NEEDED"}
                  </span>
                </div>

                {!paytmConfig.configured && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-[11px] text-red-700">
                    Paytm credentials (<code className="font-mono">PAYTM_MID</code> &amp;{" "}
                    <code className="font-mono">PAYTM_MERCHANT_KEY</code>) are not configured on the server yet. Add them to{" "}
                    <code className="font-mono">.env.local</code> to enable live Paytm Checkout.
                  </div>
                )}

                <button
                  type="button"
                  disabled={paytmLaunching || verifyingPayment || !paytmConfig.configured}
                  onClick={handlePayWithPaytm}
                  className="w-full py-3 rounded-xl bg-[#173B65] hover:bg-[#122E50] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] text-white font-extrabold text-sm shadow-sm transition flex items-center justify-center gap-2"
                >
                  {paytmLaunching ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Opening Paytm Checkout...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Pay ₹{pendingSession.amountRupees.toLocaleString()} with Paytm
                    </>
                  )}
                </button>

                {activePaytmOrderId && (
                  <button
                    type="button"
                    disabled={verifyingPayment || paytmLaunching}
                    onClick={() => handleVerifyPaytmOrder(activePaytmOrderId)}
                    className="w-full py-2.5 rounded-xl border border-[#173B65] bg-white hover:bg-[#F3F6F9] text-[#173B65] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${verifyingPayment ? "animate-spin" : ""}`}
                    />
                    {verifyingPayment
                      ? "Checking Paytm Status..."
                      : "Check Paytm Payment Status"}
                  </button>
                )}
              </div>
            )}

            {/* Optional Manual UPI / UTR Fallback */}
            {paytmConfig.manualUpiFallbackEnabled && (
              <div className="space-y-3">
                {paytmConfig.paytmEnabled && (
                  <button
                    type="button"
                    onClick={() => setShowManualFallback((v) => !v)}
                    className="w-full py-2 rounded-xl border border-dashed border-[#173B65]/40 text-[11px] font-semibold text-[#173B65] hover:bg-[#F3F6F9] transition"
                  >
                    {showManualFallback
                      ? "Hide Manual UPI / UTR Option ▲"
                      : "Or Pay Manually via Merchant UPI ID / UTR ▼"}
                  </button>
                )}

                {(!paytmConfig.paytmEnabled || showManualFallback) && (
                  <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#F3F6F9] p-3">
                    {/* UPI Payment Box */}
                    <div className="rounded-xl bg-white border border-[#E5E7EB] p-3 space-y-2.5 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] text-[#6B7280]">
                            Pay ₹{pendingSession.amountRupees.toLocaleString()} to Merchant UPI ID
                          </div>
                          <div className="text-sm font-extrabold text-[#252B35]">
                            {MERCHANT_UPI_ID}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={copyUpi}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-[#F3F6F9] text-[#173B65] border border-[#E5E7EB] hover:bg-[#E5E7EB]/60"
                        >
                          {copiedUpi ? (
                            <>
                              <Check className="w-3 h-3 text-[#087F5B]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <a
                        href={upiDeepLink}
                        className="w-full py-2.5 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Pay ₹{pendingSession.amountRupees.toLocaleString()} via UPI App
                      </a>
                    </div>

                    {/* Transaction / UTR Verification Input */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="verify-utr"
                        className="block text-xs font-bold text-[#252B35]"
                      >
                        Transaction / UTR Reference ID *
                      </label>
                      <input
                        id="verify-utr"
                        type="text"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="Enter UPI / Gateway UTR ID (min 6 chars)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-xs text-[#252B35] font-medium focus:border-[#173B65] outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={verifyingPayment || paytmLaunching}
                      onClick={() => handleVerifyPayment("SUCCESS")}
                      className="w-full bg-[#087F5B] hover:bg-[#066749] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] text-white font-bold text-sm py-3 rounded-xl shadow-sm transition flex items-center justify-center gap-2"
                    >
                      {verifyingPayment ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Verifying Payment on Server...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          Verify &amp; Confirm Order • ₹
                          {pendingSession.amountRupees.toLocaleString()}
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={verifyingPayment || paytmLaunching}
                  onClick={() => handleVerifyPayment("CANCELLED")}
                  className="py-2.5 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#6B7280] hover:bg-[#F3F6F9]"
                >
                  Cancel Payment
                </button>
                <button
                  type="button"
                  disabled={verifyingPayment || paytmLaunching}
                  onClick={() => handleVerifyPayment("FAILED")}
                  className="py-2.5 rounded-xl border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Simulate Failure
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPendingSession(null)}
                className="w-full py-2 text-[11px] font-semibold text-[#173B65] hover:underline"
              >
                ← Change Address or Payment Mode
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-[2px] flex justify-center items-end sm:items-center"
      onClick={handleCloseAll}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="brand-header-bg px-5 py-4 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5" />
            <div>
              <h2 className="font-bold text-base leading-tight">
                Checkout &amp; Payment
              </h2>
              <p className="text-[11px] text-white/80">
                Server-verified pricing &amp; secure payment
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleInitiatePayment} className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Individual Buy Now Cart Preservation Notice */}
          {remainingCartCount > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-[#E6F4EF] border border-[#087F5B]/20 px-3 py-2 text-[11px] text-[#087F5B] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Checking out {itemsToOrder.length} selected product — your other{" "}
                {remainingCartCount}{" "}
                {remainingCartCount === 1 ? "item remains" : "items remain"} in
                cart.
              </span>
            </div>
          )}

          {/* Selected Product(s) List */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-xs space-y-2">
            <div className="text-xs font-bold text-[#252B35]">
              Order Items ({itemsToOrder.length})
            </div>
            <div className="divide-y divide-[#E5E7EB] max-h-36 overflow-y-auto">
              {itemsToOrder.map((item) => {
                const unitPrice = item.sellingPrice ?? item.price
                return (
                  <div
                    key={item.slug}
                    className="py-2 flex items-center gap-2.5 first:pt-0 last:pb-0"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-11 h-11 rounded-xl object-cover bg-[#F3F6F9] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-[#252B35] line-clamp-1">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        ₹{unitPrice.toLocaleString()} × {item.qty}
                      </div>
                    </div>
                    <div className="text-xs font-extrabold text-[#173B65]">
                      ₹{(unitPrice * item.qty).toLocaleString()}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Delivery Address Section: Saved Cards OR Add/Edit Cascading Form */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-[#252B35]">
                Delivery Address
              </div>
              {savedAddresses.length > 0 && formMode === "closed" && (
                <button
                  type="button"
                  onClick={openAddNewAddress}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173B65] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add New
                </button>
              )}
            </div>

            {savedAddresses.length > 0 && formMode === "closed" ? (
              <div className="space-y-2.5">
                {savedAddresses.map((addr) => {
                  const isSelected = addr.id === selectedAddressId
                  return (
                    <div
                      key={addr.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedAddressId(addr.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          setSelectedAddressId(addr.id)
                        }
                      }}
                      className={`rounded-2xl border p-3 transition cursor-pointer ${
                        isSelected
                          ? "border-[#173B65] bg-[#EEF3F8] ring-2 ring-[#173B65]/15"
                          : "border-[#E5E7EB] bg-white hover:border-[#173B65]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "border-[#173B65] bg-[#173B65]"
                                : "border-[#6B7280]/40 bg-white"
                            }`}
                          >
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </span>
                          <AddressLabelBadge label={addr.label} />
                          {addr.isDefault && (
                            <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B]">
                              Default
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            openEditAddress(addr.id)
                          }}
                          className="p-1 text-[#6B7280] hover:text-[#173B65] transition"
                          aria-label={`Edit ${addr.label} address`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 pl-6 space-y-0.5">
                        <div className="text-xs font-bold text-[#252B35]">
                          {addr.recipientName}
                          <span className="font-normal text-[#6B7280]">
                            {" "}
                            • {addr.phone}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B7280] leading-relaxed">
                          {addr.formattedAddress}
                        </p>
                      </div>
                    </div>
                  )
                })}

                <button
                  type="button"
                  onClick={openAddNewAddress}
                  className="w-full py-2.5 rounded-xl border border-dashed border-[#173B65]/40 bg-[#F3F6F9] hover:bg-[#EEF3F8] text-xs font-semibold text-[#173B65] flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-4 h-4" />
                  Add Another Address (Home, Office, Work)
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
                    Save Address As <span className="text-red-500">*</span>
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ADDRESS_LABELS.map((tag) => {
                      const Icon = getAddressLabelIcon(tag)
                      const active = label === tag
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setLabel(tag)}
                          className={`py-2 px-1 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                            active
                              ? "bg-[#173B65] text-white border-[#173B65] shadow-xs"
                              : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB] hover:border-[#173B65]"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{tag}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    Recipient Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter recipient full name"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] focus:ring-2 focus:ring-[#173B65]/15 outline-none"
                    required
                  />
                </div>

                <AddressForm
                  value={structuredAddress}
                  onChange={setStructuredAddress}
                  phone={phone}
                  onPhoneChange={setPhone}
                  showPhone
                  onAvailabilityChange={setAvailability}
                />

                {savedAddresses.length > 0 && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setFormMode("closed")
                        setEditingId(null)
                        setError(null)
                      }}
                      className="flex-1 py-2 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#6B7280] hover:bg-[#F3F6F9]"
                    >
                      Back to Saved Cards
                    </button>
                    <button
                      type="button"
                      disabled={savingAddress}
                      onClick={() => {
                        setError(null)
                        void validateAndSaveInlineAddress()
                      }}
                      className="flex-1 py-2 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold disabled:opacity-60"
                    >
                      {savingAddress ? "Saving Address..." : "Save Address Card"}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="checkout-note"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Order Note (Optional)
              </label>
              <input
                id="checkout-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Size preference or delivery instructions"
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] focus:ring-2 focus:ring-[#173B65]/15 outline-none"
              />
            </div>
          </div>

          {/* Coupon Input */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-xs space-y-1.5">
            <div className="text-[11px] font-bold text-[#252B35] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#087F5B]" />
              Coupon Code
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter coupon code"
                className="flex-1 px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] uppercase font-semibold placeholder:normal-case placeholder:font-normal placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] outline-none"
              />
              {couponCode ? (
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode("")
                    setCouponInput("")
                  }}
                  className="px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-semibold"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCouponCode(couponInput.trim().toUpperCase())}
                  className="px-3.5 py-2 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold"
                >
                  Apply
                </button>
              )}
            </div>
            {breakdown.couponMessage && (
              <div
                className={`text-[11px] font-medium ${
                  breakdown.appliedCouponCode ? "text-[#087F5B]" : "text-red-600"
                }`}
              >
                {breakdown.couponMessage}
              </div>
            )}
            {!couponCode &&
              (paymentSettings.coupons || []).some(
                (c) => getCouponAutomatedStatus(c) === "ACTIVE"
              ) && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(paymentSettings.coupons || [])
                    .filter((c) => getCouponAutomatedStatus(c) === "ACTIVE")
                    .slice(0, 5)
                    .map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          setCouponInput(c.code)
                          setCouponCode(c.code)
                        }}
                        className="text-[10px] px-2 py-1 rounded-lg bg-[#E6F4EF] border border-[#087F5B]/20 text-[#087F5B] font-semibold hover:bg-[#087F5B] hover:text-white transition"
                        title={c.description}
                      >
                        Use {c.code}
                      </button>
                    ))}
                </div>
              )}
          </div>

          {/* Complete Price Breakdown */}
          <PriceBreakdownCard
            breakdown={breakdown}
            itemCount={itemCount}
            showCodSplit
          />

          {/* Kherwal Wallet Balance Reuse Card */}
          {walletBalance > 0 && (
            <label className="block rounded-2xl border border-[#087F5B]/30 bg-[#E6F4EF] p-3.5 cursor-pointer transition">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={useWallet}
                    onChange={(e) => setUseWallet(e.target.checked)}
                    className="rounded border-[#087F5B] text-[#087F5B] focus:ring-[#087F5B]"
                  />
                  <Wallet className="w-4 h-4 text-[#087F5B] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#173B65]">
                      Use Kherwal Wallet (₹{walletBalance.toLocaleString()})
                    </div>
                    <p className="text-[10px] text-[#087F5B] font-medium">
                      {useWallet
                        ? `Deducts ₹${walletApplied.toLocaleString()} • Payable now: ₹${netPayableAmount.toLocaleString()}`
                        : "Tap to apply your refund balance to this order"}
                    </p>
                  </div>
                </div>
                {useWallet && walletApplied > 0 && (
                  <span className="shrink-0 rounded-full bg-[#087F5B] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    -₹{walletApplied.toLocaleString()}
                  </span>
                )}
              </div>
            </label>
          )}

          {/* OPTION A: ONLINE PREPAID vs OPTION B: CASH ON DELIVERY (20% ADVANCE) */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#F3F6F9] p-3.5 space-y-3">
            <div className="text-xs font-bold text-[#173B65]">
              Select Payment Method
            </div>

            <div className="space-y-2.5">
              {/* OPTION A: ONLINE PREPAID */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (breakdown.prepaidEligible) {
                    setPaymentMode("ONLINE")
                    setError(null)
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && breakdown.prepaidEligible) {
                    e.preventDefault()
                    setPaymentMode("ONLINE")
                  }
                }}
                className={`rounded-2xl border p-3.5 transition ${
                  !breakdown.prepaidEligible
                    ? "bg-[#F3F6F9] border-[#E5E7EB] opacity-60 cursor-not-allowed"
                    : paymentMode === "ONLINE"
                    ? "bg-white border-[#173B65] ring-2 ring-[#173B65]/15 shadow-sm cursor-pointer"
                    : "bg-white border-[#E5E7EB] hover:border-[#173B65]/50 cursor-pointer"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        paymentMode === "ONLINE"
                          ? "border-[#173B65] bg-[#173B65]"
                          : "border-[#6B7280]/40 bg-white"
                      }`}
                    >
                      {paymentMode === "ONLINE" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </span>
                    <Smartphone className="w-4 h-4 text-[#173B65]" />
                    <span className="text-xs font-extrabold text-[#252B35]">
                      Pay Online (100% Prepaid)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B]">
                    100% NOW
                  </span>
                </div>

                <p className="text-[11px] text-[#6B7280] mt-1.5 pl-6">
                  Pay 100% securely online and complete your payment in one transaction.
                </p>

                <div className="mt-2 pl-6 grid grid-cols-3 gap-1.5 text-[10px]">
                  <div className="bg-[#F3F6F9] rounded-lg px-2 py-1">
                    <div className="text-[#6B7280]">Order Total</div>
                    <div className="font-bold text-[#252B35]">
                      ₹{breakdown.finalTotal.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-[#F3F6F9] rounded-lg px-2 py-1">
                    <div className="text-[#6B7280]">Pay Now</div>
                    <div className="font-bold text-[#173B65]">
                      ₹{breakdown.finalTotal.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-[#F3F6F9] rounded-lg px-2 py-1">
                    <div className="text-[#6B7280]">Remaining COD</div>
                    <div className="font-bold text-[#087F5B]">₹0</div>
                  </div>
                </div>

                {paymentMode === "ONLINE" && (
                  <div className="mt-2.5 pl-6 space-y-2">
                    {paytmConfig.paytmEnabled && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setOnlineMethod("Paytm Gateway (UPI / Card / NetBanking)")
                        }}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 ${
                          onlineMethod === "Paytm Gateway (UPI / Card / NetBanking)"
                            ? "bg-[#EEF3F8] border-[#173B65]"
                            : "bg-white border-[#E5E7EB]"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-[#173B65] text-white text-[9px] font-extrabold">
                            PAYTM
                          </span>
                          <span className="text-[11px] font-bold text-[#252B35]">
                            Paytm Gateway (UPI / Card / Wallet / NetBanking)
                          </span>
                        </div>
                        <span className="text-[9px] font-bold text-[#087F5B] bg-[#E6F4EF] px-1.5 py-0.5 rounded-full">
                          Recommended
                        </span>
                      </button>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setOnlineMethod("UPI / PhonePe / GPay")
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-1.5 ${
                          onlineMethod === "UPI / PhonePe / GPay"
                            ? "bg-[#EEF3F8] border-[#173B65]"
                            : "bg-white border-[#E5E7EB]"
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5 text-[#173B65]" />
                        <span className="text-[11px] font-bold text-[#252B35]">
                          UPI Payment
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setOnlineMethod("Debit / Credit Card / NetBanking")
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-1.5 ${
                          onlineMethod === "Debit / Credit Card / NetBanking"
                            ? "bg-[#EEF3F8] border-[#173B65]"
                            : "bg-white border-[#E5E7EB]"
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#173B65]" />
                        <span className="text-[11px] font-bold text-[#252B35]">
                          Card / Bank
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* OPTION B: CASH ON DELIVERY (20% MANDATORY ADVANCE) */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (breakdown.codEligible) {
                    setPaymentMode("COD")
                    setError(null)
                  }
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && breakdown.codEligible) {
                    e.preventDefault()
                    setPaymentMode("COD")
                  }
                }}
                className={`rounded-2xl border p-3.5 transition ${
                  !breakdown.codEligible
                    ? "bg-[#F3F6F9] border-[#E5E7EB] opacity-60 cursor-not-allowed"
                    : paymentMode === "COD"
                    ? "bg-white border-[#173B65] ring-2 ring-[#173B65]/15 shadow-sm cursor-pointer"
                    : "bg-white border-[#E5E7EB] hover:border-[#173B65]/50 cursor-pointer"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        paymentMode === "COD"
                          ? "border-[#173B65] bg-[#173B65]"
                          : "border-[#6B7280]/40 bg-white"
                      }`}
                    >
                      {paymentMode === "COD" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </span>
                    <Banknote className="w-4 h-4 text-[#173B65]" />
                    <span className="text-xs font-extrabold text-[#252B35]">
                      Cash on Delivery ({paymentSettings.codAdvancePercentage}% Advance)
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EEF3F8] text-[#173B65]">
                    {paymentSettings.codAdvancePercentage}% ADVANCE
                  </span>
                </div>

                <p className="text-[11px] text-[#6B7280] mt-1.5 pl-6">
                  Pay {paymentSettings.codAdvancePercentage}% advance online to confirm your order. Pay the remaining {100 - paymentSettings.codAdvancePercentage}% when your order is delivered.
                </p>

                {(() => {
                  const codPreview = calculateOrderBreakdown({
                    items: itemsToOrder,
                    couponCode,
                    pinCode: activePinCode,
                    paymentMode: "COD",
                    settings: paymentSettings,
                  })
                  return (
                    <div className="mt-2 pl-6 grid grid-cols-3 gap-1.5 text-[10px]">
                      <div className="bg-[#F3F6F9] rounded-lg px-2 py-1">
                        <div className="text-[#6B7280]">Order Total</div>
                        <div className="font-bold text-[#252B35]">
                          ₹{codPreview.finalTotal.toLocaleString()}
                        </div>
                      </div>
                      <div className="bg-[#F3F6F9] rounded-lg px-2 py-1">
                        <div className="text-[#6B7280]">
                          Advance ({codPreview.advancePercentage}%)
                        </div>
                        <div className="font-bold text-[#173B65]">
                          ₹{codPreview.advanceAmount.toLocaleString()}
                        </div>
                      </div>
                      <div className="bg-[#F3F6F9] rounded-lg px-2 py-1">
                        <div className="text-[#6B7280]">
                          At Delivery ({100 - codPreview.advancePercentage}%)
                        </div>
                        <div className="font-bold text-[#252B35]">
                          ₹{codPreview.remainingCodAmount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {!breakdown.codEligible && breakdown.codIneligibleReason && (
                  <p className="mt-1.5 pl-6 text-[10px] font-semibold text-red-600">
                    {breakdown.codIneligibleReason}
                  </p>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="pt-1 pb-2 flex gap-2">
            <button
              type="button"
              onClick={handleCloseAll}
              className="px-4 py-3 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#6B7280] hover:bg-[#F3F6F9]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingOrder || !breakdown.deliveryAvailable}
              className="flex-1 bg-[#173B65] hover:bg-[#122E50] disabled:bg-[#F3F6F9] disabled:text-[#6B7280] text-white font-bold text-sm py-3 rounded-xl shadow-sm transition active:scale-[0.99]"
            >
              {submittingOrder
                ? "Creating Order..."
                : netPayableAmount === 0 && walletApplied > 0
                ? `Confirm Order with Wallet • ₹0 Online`
                : paymentMode === "COD"
                ? `Pay Advance & Confirm Order • ₹${netPayableAmount.toLocaleString()}`
                : `Pay Online & Confirm • ₹${netPayableAmount.toLocaleString()}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
