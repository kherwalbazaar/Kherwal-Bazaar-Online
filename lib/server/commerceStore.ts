import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import {
  DEFAULT_PAYMENT_CHARGE_SETTINGS,
  calculateEligibleRefund,
  calculateOrderBreakdown,
  toPaise,
  type OrderPriceBreakdown,
  type PaymentAndChargeSettings,
} from "@/lib/pricing"
import { getProducts } from "@/lib/getProducts"
import type { SavedAddress, StructuredAddress } from "@/lib/address"
import type { AppLanguage } from "@/lib/profileTranslations"
import { normalizeGuestName } from "@/lib/constants"
import { signCheckoutIntent, verifyCheckoutIntent } from "./paymentCrypto"
import {
  clearSupabaseCustomerAddresses,
  deleteSupabaseCustomer,
  pullCustomerProfileFromExternalDbs,
  pullCustomerProfilesFromExternalDbs,
  pullOrdersFromExternalDbs,
  pullSettingsFromExternalDbs,
  syncCustomerProfileToExternalDbs,
  syncOrderMutationToExternalDbs,
  syncSettingsToExternalDbs,
  updateSupabaseCustomerBlocked,
} from "./externalDbSync"
import {
  fetchCustomerCouponRedemptionsFromSupabase,
  redeemCouponAtomicallyInSupabase,
  releaseCouponRedemptionInSupabase,
  validateCouponUsageForCustomer,
} from "./couponStore"
import type { CouponRedemption } from "@/lib/coupons"

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PACKED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"

export type AdvancePaymentStatus =
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"

export type OrderPaymentStatus =
  | "PENDING"
  | "PARTIAL_PAID"
  | "PAID"
  | "FULLY_PAID"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED"

export type OrderItemSnapshot = {
  slug: string
  name: string
  price: number
  sellingPrice?: number
  image: string
  qty: number
  category?: string
}

export type PaymentTransactionRecord = {
  id: string
  orderId: string
  transactionType: "PREPAID_FULL" | "COD_ADVANCE" | "COD_COLLECTION"
  paymentMethod: string
  gatewayTransactionId: string
  amountPaise: number
  amountRupees: number
  currency: "INR"
  status: "PAID" | "FAILED" | "CANCELLED"
  verifiedBy:
    | "SERVER_VERIFY"
    | "SIGNED_WEBHOOK"
    | "ADMIN_COLLECTION"
    | "PAYTM_GATEWAY"
  gateway?: "PAYTM" | "MANUAL_UPI" | "COD_ADMIN"
  paytmOrderId?: string
  paytmBankTxnId?: string
  note?: string
  createdAt: string
}

export type RefundRecord = {
  id: string
  orderId: string
  originalTransactionId?: string
  refundAmount: number
  refundAmountPaise: number
  cancellationFee: number
  refundTransactionId: string
  status: "PROCESSED"
  reason: string
  refundedAt: string
}

export type WalletTransaction = {
  id: string
  type: "CREDIT_REFUND" | "DEBIT_ORDER"
  amount: number
  orderId: string
  note: string
  createdAt: string
}

export type ServerOrderRecord = {
  orderId: string
  createdAt: string
  updatedAt: string
  currency: "INR"

  items: OrderItemSnapshot[]
  priceSnapshot: OrderPriceBreakdown

  subtotal: number
  productDiscount: number
  couponDiscount: number
  couponCode: string | null
  deliveryCharge: number
  platformFee: number
  packagingFee: number
  finalTotal: number
  finalTotalPaise: number

  paymentMode: "ONLINE" | "COD"
  paymentMethod: string
  advancePercentage: number
  advanceAmount: number
  advanceAmountPaise: number
  walletUsed?: number
  walletTransactionId?: string | null
  advancePaymentStatus: AdvancePaymentStatus
  advanceTransactionId: string | null
  advancePaidAt: string | null

  remainingCodAmount: number
  codCollectedAmount: number
  codCollectionMethod: string | null
  codCollectedAt: string | null

  paymentStatus: OrderPaymentStatus
  orderStatus: OrderStatus
  paymentFailureReason?: string | null

  paytmOrderId?: string | null
  paytmAttemptOrderIds?: string[]
  paytmBankTxnId?: string | null
  paytmPaymentMode?: string | null

  customerKey?: string
  customer: {
    name: string
    phone: string
    email?: string
    uid?: string
    address: string
    addressLabel?: string
    structuredAddress?: StructuredAddress
    note?: string
  }

  refundRecord?: RefundRecord | null
}

export type OnlineCustomerProfileRecord = {
  key: string
  uid?: string
  name: string
  phone: string
  email?: string
  photoUrl?: string
  authProvider?: "phone" | "google"
  address: string
  structuredAddress?: StructuredAddress
  savedAddresses?: SavedAddress[]
  garmentSizes?: {
    topShirt: string
    bottomTrouser: string
    footwear: string
    notes: string
  }
  refundPreference?: {
    method: "UPI" | "BANK"
    upiId: string
    accountHolder: string
    accountNumber: string
    ifsc: string
  }
  appLanguage?: AppLanguage
  notificationPrefs?: {
    orderUpdates: boolean
    offersAndPromos: boolean
  }
  walletBalance?: number
  walletTransactions?: WalletTransaction[]
  blocked?: boolean
  blockedAt?: string | null
  khataCustomerId?: string | null
  orderCount?: number
  totalSpent?: number
  lastOrderAt?: string | null
  createdAt: string
  updatedAt: string
}

type CommerceStoreFile = {
  sequence: number
  settings: PaymentAndChargeSettings
  orders: ServerOrderRecord[]
  transactions: PaymentTransactionRecord[]
  refunds: RefundRecord[]
  customers: OnlineCustomerProfileRecord[]
  processedWebhookIds: string[]
}

const BUNDLED_STORE_PATH = path.resolve(
  process.cwd(),
  "lib",
  "data",
  "commerce-store.json"
)
const TMP_STORE_PATH = path.join(os.tmpdir(), "kherwal-commerce-store.json")
const IS_EPHEMERAL_SERVERLESS = Boolean(
  process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY
)
let activeStorePath = IS_EPHEMERAL_SERVERLESS
  ? TMP_STORE_PATH
  : BUNDLED_STORE_PATH

const INITIAL_STORE: CommerceStoreFile = {
  sequence: 10000,
  settings: DEFAULT_PAYMENT_CHARGE_SETTINGS,
  orders: [],
  transactions: [],
  refunds: [],
  customers: [],
  processedWebhookIds: [],
}

// Simple in-process mutex queue so read-modify-write cycles are atomic
let mutexQueue: Promise<unknown> = Promise.resolve()

function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = mutexQueue.then(fn, fn)
  mutexQueue = next.then(
    () => undefined,
    () => undefined
  )
  return next
}

function parseStoreJson(raw: string): CommerceStoreFile {
  const parsed = JSON.parse(raw) as Partial<CommerceStoreFile>
  return {
    sequence: typeof parsed.sequence === "number" ? parsed.sequence : 10000,
    settings: {
      ...DEFAULT_PAYMENT_CHARGE_SETTINGS,
      ...(parsed.settings || {}),
      refundPolicy: {
        ...DEFAULT_PAYMENT_CHARGE_SETTINGS.refundPolicy,
        ...(parsed.settings?.refundPolicy || {}),
      },
    },
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    refunds: Array.isArray(parsed.refunds) ? parsed.refunds : [],
    customers: Array.isArray(parsed.customers)
      ? parsed.customers.map((customer) => ({
          ...customer,
          name: normalizeGuestName(customer.name),
        }))
      : [],
    processedWebhookIds: Array.isArray(parsed.processedWebhookIds)
      ? parsed.processedWebhookIds
      : [],
  }
}

async function readStore(): Promise<CommerceStoreFile> {
  try {
    const raw = await fs.readFile(activeStorePath, "utf8")
    return parseStoreJson(raw)
  } catch {
    if (activeStorePath !== BUNDLED_STORE_PATH) {
      try {
        const bundledRaw = await fs.readFile(BUNDLED_STORE_PATH, "utf8")
        const seeded = parseStoreJson(bundledRaw)
        await fs.mkdir(path.dirname(activeStorePath), { recursive: true })
        await fs.writeFile(activeStorePath, JSON.stringify(seeded, null, 2), "utf8")
        return seeded
      } catch {
        // Ignore missing bundled store or write errors
      }
    }
    try {
      await fs.mkdir(path.dirname(activeStorePath), { recursive: true })
      await fs.writeFile(activeStorePath, JSON.stringify(INITIAL_STORE, null, 2), "utf8")
    } catch {
      // Switch to writable tmp store if bundled location is read-only
      activeStorePath = TMP_STORE_PATH
    }
    return structuredClone(INITIAL_STORE)
  }
}

async function writeStore(store: CommerceStoreFile): Promise<void> {
  try {
    await fs.mkdir(path.dirname(activeStorePath), { recursive: true })
    const tmpPath = `${activeStorePath}.tmp`
    await fs.writeFile(tmpPath, JSON.stringify(store, null, 2), "utf8")
    await fs.rename(tmpPath, activeStorePath)
  } catch {
    if (activeStorePath !== TMP_STORE_PATH) {
      activeStorePath = TMP_STORE_PATH
      try {
        await fs.mkdir(path.dirname(activeStorePath), { recursive: true })
        const tmpPath = `${activeStorePath}.tmp`
        await fs.writeFile(tmpPath, JSON.stringify(store, null, 2), "utf8")
        await fs.rename(tmpPath, activeStorePath)
      } catch {
        // External DB sync handles durable persistence
      }
    }
  }
}

export async function getPaymentChargeSettings(): Promise<PaymentAndChargeSettings> {
  const store = await readStore()
  const { settings, updatedFromRemote } = await pullSettingsFromExternalDbs(
    store.settings
  )
  if (updatedFromRemote) {
    await withStoreLock(async () => {
      const latest = await readStore()
      const latestTs = new Date(latest.settings.updatedAt || 0).getTime() || 0
      const remoteTs = new Date(settings.updatedAt || 0).getTime() || 0
      if (remoteTs > latestTs) {
        latest.settings = settings
        await writeStore(latest)
      }
    })
  }
  return settings
}

export async function updatePaymentChargeSettings(
  patch: Partial<PaymentAndChargeSettings>
): Promise<PaymentAndChargeSettings> {
  const updated = await withStoreLock(async () => {
    const store = await readStore()
    const current = store.settings

    const nextCodAdvance =
      patch.codAdvancePercentage !== undefined
        ? Math.min(99, Math.max(1, Math.round(Number(patch.codAdvancePercentage))))
        : current.codAdvancePercentage

    const next: PaymentAndChargeSettings = {
      ...current,
      ...patch,
      standardDeliveryFee: Math.max(
        0,
        Number(patch.standardDeliveryFee ?? current.standardDeliveryFee)
      ),
      freeDeliveryThreshold: Math.max(
        0,
        Number(patch.freeDeliveryThreshold ?? current.freeDeliveryThreshold)
      ),
      platformFee: Math.max(
        0,
        Number(patch.platformFee ?? current.platformFee)
      ),
      packagingFee: Math.max(
        0,
        Number(patch.packagingFee ?? current.packagingFee)
      ),
      codAdvancePercentage: nextCodAdvance,
      codMinOrderAmount: Math.max(
        0,
        Number(patch.codMinOrderAmount ?? current.codMinOrderAmount)
      ),
      codMaxOrderAmount: Math.max(
        0,
        Number(patch.codMaxOrderAmount ?? current.codMaxOrderAmount)
      ),
      prepaidAdvancePercentage: 100,
      paytmEnabled:
        patch.paytmEnabled !== undefined
          ? Boolean(patch.paytmEnabled)
          : current.paytmEnabled,
      manualUpiFallbackEnabled:
        patch.manualUpiFallbackEnabled !== undefined
          ? Boolean(patch.manualUpiFallbackEnabled)
          : current.manualUpiFallbackEnabled,
      pinCodeRules: Array.isArray(patch.pinCodeRules)
        ? patch.pinCodeRules
        : current.pinCodeRules,
      coupons: Array.isArray(patch.coupons) ? patch.coupons : current.coupons,
      refundPolicy: {
        ...current.refundPolicy,
        ...(patch.refundPolicy || {}),
      },
      updatedAt: new Date().toISOString(),
    }

    store.settings = next
    await writeStore(store)
    return next
  })

  await syncSettingsToExternalDbs(updated)
  return updated
}

export async function resolveServerItems(
  clientItems: Array<{
    slug: string
    name?: string
    price?: number
    sellingPrice?: number
    image?: string
    qty: number
    category?: string
  }>
): Promise<OrderItemSnapshot[]> {
  if (!Array.isArray(clientItems) || clientItems.length === 0) {
    throw new Error("Order must contain at least one product.")
  }

  let catalog: Awaited<ReturnType<typeof getProducts>> = []
  try {
    catalog = await getProducts()
  } catch {
    catalog = []
  }

  const catalogBySlug = new Map(catalog.map((p) => [p.slug, p]))

  return clientItems.map((ci) => {
    const qty = Math.floor(Number(ci.qty) || 0)
    if (!ci.slug || qty <= 0) {
      throw new Error(`Invalid item quantity for "${ci.slug || "product"}".`)
    }

    const authoritative = catalogBySlug.get(ci.slug)
    if (authoritative && authoritative.price > 0) {
      return {
        slug: authoritative.slug,
        name: authoritative.name,
        price: authoritative.price,
        sellingPrice: authoritative.sellingPrice,
        image: authoritative.image,
        qty,
        category: authoritative.category,
      }
    }

    // Fallback if catalog lookup temporarily unavailable (still enforces positive pricing)
    const fallbackPrice = Number(ci.price || 0)
    if (fallbackPrice <= 0) {
      throw new Error(`Unable to verify price for product "${ci.slug}".`)
    }
    const fallbackSell =
      ci.sellingPrice && ci.sellingPrice > 0 && ci.sellingPrice <= fallbackPrice
        ? ci.sellingPrice
        : undefined

    return {
      slug: ci.slug,
      name: String(ci.name || ci.slug),
      price: fallbackPrice,
      sellingPrice: fallbackSell,
      image: String(ci.image || ""),
      qty,
      category: ci.category,
    }
  })
}

const REDEEMED_ORDER_STATUSES = new Set<OrderStatus>([
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
])

function orderMatchesIdentityForCoupon(
  order: ServerOrderRecord,
  identity: {
    customerKey?: string
    uid?: string
    phone?: string
    email?: string
  }
): boolean {
  const orderKey = String(order.customerKey || "").trim().toLowerCase()
  if (
    identity.customerKey &&
    orderKey &&
    orderKey === identity.customerKey.trim().toLowerCase()
  ) {
    return true
  }
  const orderUid = String(order.customer?.uid || "").trim()
  if (identity.uid && orderUid && orderUid === identity.uid.trim()) {
    return true
  }
  const orderPhone = normalizePhone10(order.customer?.phone)
  if (
    identity.phone &&
    orderPhone &&
    orderPhone === normalizePhone10(identity.phone)
  ) {
    return true
  }
  const orderEmail = String(order.customer?.email || "").trim().toLowerCase()
  if (
    identity.email &&
    orderEmail &&
    orderEmail === identity.email.trim().toLowerCase()
  ) {
    return true
  }
  return false
}

export async function listMergedCustomerCouponRedemptions(identity: {
  customerKey?: string
  uid?: string
  phone?: string
  email?: string
}): Promise<CouponRedemption[]> {
  if (
    !identity.customerKey &&
    !identity.uid &&
    !identity.phone &&
    !identity.email
  ) {
    return []
  }

  const [sbRes, ordersData] = await Promise.all([
    fetchCustomerCouponRedemptionsFromSupabase(identity),
    listOrders(),
  ])

  const merged = new Map<string, CouponRedemption>()
  for (const r of sbRes.redemptions) {
    const k = `${r.code.toUpperCase()}::${r.orderId}`
    merged.set(k, r)
  }

  for (const o of ordersData.orders) {
    if (!o.couponCode || !REDEEMED_ORDER_STATUSES.has(o.orderStatus)) continue
    if (!orderMatchesIdentityForCoupon(o, identity)) continue
    const code = o.couponCode.trim().toUpperCase()
    const k = `${code}::${o.orderId}`
    if (!merged.has(k)) {
      merged.set(k, {
        code,
        orderId: o.orderId,
        redeemedAt: o.advancePaidAt || o.createdAt || o.updatedAt,
        discountAmount: o.couponDiscount,
        orderTotal: o.finalTotal,
      })
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) =>
      new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime()
  )
}

export async function computeServerQuote({
  items,
  couponCode,
  pinCode,
  paymentMode,
  customer,
}: {
  items: Array<{
    slug: string
    name?: string
    price?: number
    sellingPrice?: number
    image?: string
    qty: number
    category?: string
  }>
  couponCode?: string | null
  pinCode?: string | null
  paymentMode: "ONLINE" | "COD"
  customer?: {
    customerKey?: string
    uid?: string
    phone?: string
    email?: string
  } | null
}) {
  const [resolvedItems, settings] = await Promise.all([
    resolveServerItems(items),
    getPaymentChargeSettings(),
  ])

  let breakdown = calculateOrderBreakdown({
    items: resolvedItems,
    couponCode,
    pinCode,
    paymentMode,
    settings,
  })

  if (couponCode?.trim() && breakdown.appliedCouponCode && customer) {
    const redemptions = await listMergedCustomerCouponRedemptions(customer)
    const validation = await validateCouponUsageForCustomer({
      couponCode: breakdown.appliedCouponCode,
      coupons: settings.coupons || [],
      subtotalRupees: breakdown.subtotalAfterProductDiscount,
      customer,
      redemptions,
    })
    if (!validation.ok) {
      const stripped = calculateOrderBreakdown({
        items: resolvedItems,
        couponCode: null,
        pinCode,
        paymentMode,
        settings,
      })
      breakdown = {
        ...stripped,
        couponMessage: validation.error,
      }
    }
  }

  return { resolvedItems, settings, breakdown }
}

export async function createPendingOrder({
  items,
  couponCode,
  paymentMode,
  paymentMethod,
  customer,
  existingPendingOrderId,
  useWallet = false,
  customerKey,
}: {
  items: Array<{
    slug: string
    name?: string
    price?: number
    sellingPrice?: number
    image?: string
    qty: number
    category?: string
  }>
  couponCode?: string | null
  paymentMode: "ONLINE" | "COD"
  paymentMethod: string
  customer: {
    name: string
    phone: string
    email?: string
    uid?: string
    address: string
    addressLabel?: string
    structuredAddress?: StructuredAddress
    note?: string
  }
  existingPendingOrderId?: string | null
  useWallet?: boolean
  customerKey?: string
}): Promise<{
  order: ServerOrderRecord
  updatedCustomer?: OnlineCustomerProfileRecord | null
  paymentSession: {
    orderId: string
    amountRupees: number
    amountPaise: number
    currency: "INR"
    paymentMode: "ONLINE" | "COD"
    signature: string
  }
}> {
  const pinCode = customer.structuredAddress?.pinCode || ""
  if (existingPendingOrderId) {
    await ensureOrderInStore(existingPendingOrderId)
  }

  const [{ resolvedItems, breakdown }, remoteProfile] = await Promise.all([
    computeServerQuote({
      items,
      couponCode,
      pinCode,
      paymentMode,
      customer: {
        customerKey,
        uid: customer.uid,
        phone: customer.phone,
        email: customer.email,
      },
    }),
    useWallet
      ? pullCustomerProfileFromExternalDbs({
          key: customerKey,
          uid: customer.uid,
          email: customer.email,
          phone: customer.phone,
        })
      : Promise.resolve(null),
  ])

  if (couponCode?.trim() && !breakdown.appliedCouponCode) {
    throw new Error(
      breakdown.couponMessage ||
        `Coupon "${couponCode.trim().toUpperCase()}" is invalid or cannot be applied.`
    )
  }

  if (!breakdown.deliveryAvailable) {
    throw new Error(
      breakdown.deliveryUnavailableReason ||
        "Delivery is unavailable at this PIN code."
    )
  }
  if (paymentMode === "COD" && !breakdown.codEligible) {
    throw new Error(
      breakdown.codIneligibleReason ||
        "Cash on Delivery is unavailable for this order."
    )
  }
  if (paymentMode === "ONLINE" && !breakdown.prepaidEligible) {
    throw new Error("Online prepaid payment is currently disabled.")
  }

  const result = await withStoreLock(async () => {
    const store = await readStore()
    const nowIso = new Date().toISOString()

    // Resolve customer profile & server-authoritative wallet balance
    const phone10 = normalizePhone10(customer.phone)
    const cleanEmail = String(customer.email || "").trim().toLowerCase()
    const cleanUid = String(customer.uid || "").trim()
    const resolvedKey =
      customerKey?.trim() ||
      remoteProfile?.key ||
      phone10 ||
      (cleanEmail ? sanitizeDbKey(cleanEmail) : "") ||
      (cleanUid ? sanitizeDbKey(cleanUid) : "")

    let matchedCustomer = store.customers.find((c) => {
      if (resolvedKey && c.key === resolvedKey) return true
      if (cleanUid && c.uid && c.uid === cleanUid) return true
      if (phone10 && normalizePhone10(c.phone) === phone10) return true
      if (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) return true
      return false
    })

    if (remoteProfile && useWallet) {
      if (!matchedCustomer) {
        matchedCustomer = {
          key: remoteProfile.key || resolvedKey || phone10 || sanitizeDbKey(customer.name),
          uid: remoteProfile.uid || cleanUid || undefined,
          name: remoteProfile.name || customer.name,
          phone: remoteProfile.phone || phone10 || customer.phone,
          email: remoteProfile.email || cleanEmail || undefined,
          address: remoteProfile.address || customer.address,
          walletBalance: Number(remoteProfile.walletBalance || 0),
          walletTransactions: Array.isArray(remoteProfile.walletTransactions)
            ? remoteProfile.walletTransactions
            : [],
          createdAt: remoteProfile.createdAt || nowIso,
          updatedAt: remoteProfile.updatedAt || nowIso,
        }
        store.customers.unshift(matchedCustomer)
      } else {
        const mergedWallet = mergeWalletState(
          matchedCustomer.walletBalance,
          matchedCustomer.walletTransactions,
          remoteProfile.walletBalance,
          remoteProfile.walletTransactions
        )
        matchedCustomer.walletBalance = mergedWallet.balance
        matchedCustomer.walletTransactions = mergedWallet.transactions
      }
    }

    const availableWallet = Math.max(
      0,
      Math.round(Number(matchedCustomer?.walletBalance || 0))
    )
    const maxWalletApplicable = useWallet
      ? Math.min(availableWallet, breakdown.advanceAmount)
      : 0
    const netPayableRupees = Math.max(
      0,
      breakdown.advanceAmount - maxWalletApplicable
    )
    const netPayablePaise = toPaise(netPayableRupees)
    const walletCoversFull = useWallet && maxWalletApplicable > 0 && netPayableRupees === 0

    // Reuse pending order if customer retries same unconfirmed checkout session
    if (existingPendingOrderId && !walletCoversFull) {
      const existing = store.orders.find(
        (o) =>
          o.orderId === existingPendingOrderId &&
          o.orderStatus === "PENDING_PAYMENT"
      )
      if (existing) {
        existing.items = resolvedItems
        existing.priceSnapshot = breakdown
        existing.subtotal = breakdown.totalProductPrice
        existing.productDiscount = breakdown.productDiscount
        existing.couponDiscount = breakdown.couponDiscount
        existing.couponCode = breakdown.appliedCouponCode
        existing.deliveryCharge = breakdown.deliveryCharge
        existing.platformFee = breakdown.platformFee
        existing.packagingFee = breakdown.packagingFee
        existing.finalTotal = breakdown.finalTotal
        existing.finalTotalPaise = breakdown.finalTotalPaise
        existing.paymentMode = paymentMode
        existing.paymentMethod = paymentMethod
        existing.advancePercentage = breakdown.advancePercentage
        existing.advanceAmount = netPayableRupees
        existing.advanceAmountPaise = netPayablePaise
        existing.walletUsed = maxWalletApplicable
        existing.remainingCodAmount = breakdown.remainingCodAmount
        existing.advancePaymentStatus = "PENDING"
        existing.paymentStatus = "PENDING"
        existing.paymentFailureReason = null
        existing.customerKey = matchedCustomer?.key || resolvedKey || undefined
        existing.customer = {
          name: String(customer.name || "").trim(),
          phone: String(customer.phone || "").trim(),
          email: cleanEmail || undefined,
          uid: cleanUid || undefined,
          address: String(customer.address || "").trim(),
          addressLabel: customer.addressLabel,
          structuredAddress: customer.structuredAddress
            ? { ...customer.structuredAddress }
            : undefined,
          note: customer.note?.trim() || undefined,
        }
        existing.updatedAt = nowIso
        await writeStore(store)

        return {
          order: existing,
          instantTxRecord: null,
          updatedCustomer: null,
          paymentSession: {
            orderId: existing.orderId,
            amountRupees: existing.advanceAmount,
            amountPaise: existing.advanceAmountPaise,
            currency: "INR" as const,
            paymentMode: existing.paymentMode,
            signature: signCheckoutIntent({
              orderId: existing.orderId,
              amountPaise: existing.advanceAmountPaise,
              currency: "INR",
              paymentMode: existing.paymentMode,
            }),
          },
        }
      }
    }

    store.sequence += 1
    const orderId = `KBZ-${store.sequence}`

    let walletTxId: string | null = null
    let updatedCustomer: OnlineCustomerProfileRecord | null = null
    let instantTxRecord: PaymentTransactionRecord | null = null

    if (walletCoversFull && matchedCustomer) {
      walletTxId = `WLT-${orderId}`
      const walletDebit: WalletTransaction = {
        id: `WLT-DEB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type: "DEBIT_ORDER",
        amount: maxWalletApplicable,
        orderId,
        note: `Used for order ${orderId}`,
        createdAt: nowIso,
      }
      matchedCustomer.walletBalance = Math.max(
        0,
        (matchedCustomer.walletBalance || 0) - maxWalletApplicable
      )
      matchedCustomer.walletTransactions = [
        walletDebit,
        ...(matchedCustomer.walletTransactions || []),
      ]
      matchedCustomer.updatedAt = nowIso
      updatedCustomer = matchedCustomer

      instantTxRecord = {
        id: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderId,
        transactionType:
          paymentMode === "COD" ? "COD_ADVANCE" : "PREPAID_FULL",
        paymentMethod: "Kherwal Wallet",
        gatewayTransactionId: walletTxId,
        amountPaise: toPaise(maxWalletApplicable),
        amountRupees: maxWalletApplicable,
        currency: "INR",
        status: "PAID",
        verifiedBy: "SERVER_VERIFY",
        note: `Paid ₹${maxWalletApplicable} using Kherwal Wallet`,
        createdAt: nowIso,
      }
      store.transactions.unshift(instantTxRecord)
    }

    const order: ServerOrderRecord = {
      orderId,
      createdAt: nowIso,
      updatedAt: nowIso,
      currency: "INR",
      items: resolvedItems,
      priceSnapshot: breakdown,
      subtotal: breakdown.totalProductPrice,
      productDiscount: breakdown.productDiscount,
      couponDiscount: breakdown.couponDiscount,
      couponCode: breakdown.appliedCouponCode,
      deliveryCharge: breakdown.deliveryCharge,
      platformFee: breakdown.platformFee,
      packagingFee: breakdown.packagingFee,
      finalTotal: breakdown.finalTotal,
      finalTotalPaise: breakdown.finalTotalPaise,
      paymentMode,
      paymentMethod: walletCoversFull
        ? paymentMode === "COD"
          ? `Cash on Delivery (${breakdown.advancePercentage}% Advance via Wallet)`
          : "Kherwal Wallet"
        : paymentMethod,
      advancePercentage: breakdown.advancePercentage,
      advanceAmount: netPayableRupees,
      advanceAmountPaise: netPayablePaise,
      walletUsed: maxWalletApplicable,
      walletTransactionId: walletTxId,
      advancePaymentStatus: walletCoversFull ? "PAID" : "PENDING",
      advanceTransactionId: walletCoversFull ? walletTxId : null,
      advancePaidAt: walletCoversFull ? nowIso : null,
      remainingCodAmount: breakdown.remainingCodAmount,
      codCollectedAmount: 0,
      codCollectionMethod: null,
      codCollectedAt: null,
      paymentStatus: walletCoversFull
        ? paymentMode === "COD" && breakdown.remainingCodAmount > 0
          ? "PARTIAL_PAID"
          : "PAID"
        : "PENDING",
      orderStatus: walletCoversFull ? "CONFIRMED" : "PENDING_PAYMENT",
      paymentFailureReason: null,
      customerKey: matchedCustomer?.key || resolvedKey || undefined,
      customer: {
        name: String(customer.name || "").trim(),
        phone: String(customer.phone || "").trim(),
        email: cleanEmail || undefined,
        uid: cleanUid || undefined,
        address: String(customer.address || "").trim(),
        addressLabel: customer.addressLabel,
        structuredAddress: customer.structuredAddress
          ? { ...customer.structuredAddress }
          : undefined,
        note: customer.note?.trim() || undefined,
      },
      refundRecord: null,
    }

    if (order.orderStatus === "CONFIRMED" && order.couponCode) {
      const atomicRedeem = await redeemCouponAtomicallyInSupabase({
        couponCode: order.couponCode,
        orderId: order.orderId,
        customerKey: order.customerKey,
        customerUid: order.customer.uid,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        customerEmail: order.customer.email,
        subtotalAmount: order.priceSnapshot.subtotalAfterProductDiscount,
        discountAmount: order.couponDiscount,
        orderTotal: order.finalTotal,
      })
      if (!atomicRedeem.ok) {
        throw new Error(
          atomicRedeem.error || "Coupon is no longer eligible for this order."
        )
      }
    }

    store.orders.unshift(order)
    await writeStore(store)

    return {
      order,
      instantTxRecord,
      updatedCustomer,
      paymentSession: {
        orderId: order.orderId,
        amountRupees: order.advanceAmount,
        amountPaise: order.advanceAmountPaise,
        currency: "INR" as const,
        paymentMode: order.paymentMode,
        signature: signCheckoutIntent({
          orderId: order.orderId,
          amountPaise: order.advanceAmountPaise,
          currency: "INR",
          paymentMode: order.paymentMode,
        }),
      },
    }
  })

  await Promise.all([
    syncOrderMutationToExternalDbs({
      order: result.order,
      transaction: result.instantTxRecord,
    }),
    result.updatedCustomer
      ? syncCustomerProfileToExternalDbs(result.updatedCustomer)
      : Promise.resolve(),
  ])
  return {
    order: result.order,
    updatedCustomer: result.updatedCustomer,
    paymentSession: result.paymentSession,
  }
}

function locateOrderInStore(
  store: CommerceStoreFile,
  anyOrderId: string
): ServerOrderRecord | undefined {
  const clean = (anyOrderId || "").trim()
  if (!clean) return undefined
  return store.orders.find(
    (o) =>
      o.orderId === clean ||
      o.paytmOrderId === clean ||
      (Array.isArray(o.paytmAttemptOrderIds) &&
        o.paytmAttemptOrderIds.includes(clean))
  )
}

async function ensureOrderInStore(anyOrderId: string): Promise<void> {
  const clean = (anyOrderId || "").trim()
  if (!clean) return
  const store = await readStore()
  if (!IS_EPHEMERAL_SERVERLESS && locateOrderInStore(store, clean)) return

  await withStoreLock(async () => {
    const latest = await readStore()
    if (!IS_EPHEMERAL_SERVERLESS && locateOrderInStore(latest, clean)) return
    const pulled = await pullOrdersFromExternalDbs({
      orders: latest.orders,
      transactions: latest.transactions,
      refunds: latest.refunds,
    })
    if (pulled.changed) {
      latest.orders = pulled.orders
      latest.transactions = pulled.transactions
      latest.refunds = pulled.refunds
      await writeStore(latest)
    }
  })
}

export async function findOrderByAnyId(
  anyOrderId: string
): Promise<ServerOrderRecord | null> {
  const { orders } = await listOrders()
  const clean = (anyOrderId || "").trim()
  if (!clean) return null
  return (
    orders.find(
      (o) =>
        o.orderId === clean ||
        o.paytmOrderId === clean ||
        (Array.isArray(o.paytmAttemptOrderIds) &&
          o.paytmAttemptOrderIds.includes(clean))
    ) || null
  )
}

export async function assignPaytmAttemptOrderId({
  orderId,
  signature,
}: {
  orderId: string
  signature: string
}): Promise<{ order: ServerOrderRecord; paytmOrderId: string }> {
  await ensureOrderInStore(orderId)

  const result = await withStoreLock(async () => {
    const store = await readStore()
    const order = locateOrderInStore(store, orderId)
    if (!order) {
      throw new Error(`Order "${orderId}" not found.`)
    }
    if (order.orderStatus === "CANCELLED") {
      throw new Error("Cannot initiate payment for a cancelled order.")
    }
    if (order.advancePaymentStatus === "PAID") {
      throw new Error("Payment is already completed for this order.")
    }

    const validSig = verifyCheckoutIntent({
      orderId: order.orderId,
      amountPaise: order.advanceAmountPaise,
      currency: "INR",
      paymentMode: order.paymentMode,
      signature: signature || "",
    })
    if (!validSig) {
      throw new Error("Invalid payment session signature.")
    }

    const existingAttempts = Array.isArray(order.paytmAttemptOrderIds)
      ? order.paytmAttemptOrderIds
      : []
    const attemptIndex = existingAttempts.length + 1
    const paytmOrderId = `${order.orderId}-P${attemptIndex}`

    order.paytmOrderId = paytmOrderId
    order.paytmAttemptOrderIds = [...existingAttempts, paytmOrderId]
    order.updatedAt = new Date().toISOString()

    await writeStore(store)
    return { order, paytmOrderId }
  })

  await syncOrderMutationToExternalDbs({ order: result.order })
  return result
}

export async function verifyAndProcessPayment({
  orderId,
  transactionId,
  amountPaise,
  currency,
  signature,
  outcome = "SUCCESS",
  failureReason,
  verifiedBy = "SERVER_VERIFY",
  skipIntentSignature = false,
  paytmOrderId,
  paytmBankTxnId,
  paytmPaymentMode,
}: {
  orderId: string
  transactionId?: string
  amountPaise: number
  currency: string
  signature?: string
  outcome?: "SUCCESS" | "FAILED" | "CANCELLED"
  failureReason?: string
  verifiedBy?: "SERVER_VERIFY" | "SIGNED_WEBHOOK" | "PAYTM_GATEWAY"
  skipIntentSignature?: boolean
  paytmOrderId?: string
  paytmBankTxnId?: string
  paytmPaymentMode?: string
}): Promise<{
  order: ServerOrderRecord
  transaction: PaymentTransactionRecord | null
}> {
  await ensureOrderInStore(orderId)

  const result = await withStoreLock(async () => {
    const store = await readStore()
    const order = locateOrderInStore(store, orderId)
    if (!order) {
      throw new Error(`Order "${orderId}" not found.`)
    }

    if (order.orderStatus === "CANCELLED") {
      throw new Error("Cannot process payment for a cancelled order.")
    }

    // Verify amount & currency strictly on server
    if (currency !== "INR") {
      throw new Error(`Invalid currency "${currency}". Expected INR.`)
    }
    if (Number(amountPaise) !== order.advanceAmountPaise) {
      throw new Error(
        `Payment amount mismatch: expected ${order.advanceAmountPaise} paise, got ${amountPaise} paise.`
      )
    }
    if (order.advanceAmountPaise > order.finalTotalPaise) {
      throw new Error("Advance payment cannot exceed final order amount.")
    }

    if (!skipIntentSignature) {
      const validSig = verifyCheckoutIntent({
        orderId: order.orderId,
        amountPaise: order.advanceAmountPaise,
        currency: "INR" as const,
        paymentMode: order.paymentMode,
        signature: signature || "",
      })
      if (!validSig) {
        throw new Error("Invalid payment session signature.")
      }
    }

    const nowIso = new Date().toISOString()

    if (outcome === "FAILED" || outcome === "CANCELLED") {
      // Do NOT confirm order or overwrite already-paid order
      if (order.advancePaymentStatus === "PAID") {
        throw new Error("Advance payment is already confirmed for this order.")
      }

      const failStatus = outcome === "CANCELLED" ? "CANCELLED" : "FAILED"
      order.advancePaymentStatus = failStatus
      order.paymentStatus = failStatus
      order.paymentFailureReason =
        failureReason ||
        (outcome === "CANCELLED"
          ? "Payment was cancelled by customer."
          : "Payment verification failed.")
      order.updatedAt = nowIso

      const attemptTx: PaymentTransactionRecord = {
        id: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderId: order.orderId,
        transactionType:
          order.paymentMode === "COD" ? "COD_ADVANCE" : "PREPAID_FULL",
        paymentMethod: order.paymentMethod,
        gatewayTransactionId:
          transactionId?.trim() || `${failStatus}-${Date.now()}`,
        amountPaise: order.advanceAmountPaise,
        amountRupees: order.advanceAmount,
        currency: "INR",
        status: failStatus,
        verifiedBy,
        gateway: verifiedBy === "PAYTM_GATEWAY" ? "PAYTM" : "MANUAL_UPI",
        paytmOrderId: paytmOrderId || order.paytmOrderId || undefined,
        paytmBankTxnId: paytmBankTxnId || undefined,
        note: order.paymentFailureReason || undefined,
        createdAt: nowIso,
      }
      store.transactions.unshift(attemptTx)
      await writeStore(store)
      return { order, transaction: attemptTx }
    }

    // SUCCESS path
    const cleanTxId = (transactionId || "").trim()
    if (!cleanTxId || cleanTxId.length < 6) {
      throw new Error(
        "Valid Transaction / UTR ID (minimum 6 characters) is required for server verification."
      )
    }

    // Prevent duplicate payment processing on same order
    if (order.advancePaymentStatus === "PAID") {
      if (order.advanceTransactionId === cleanTxId) {
        // Idempotent repeat of exact same verified transaction
        const existingTx =
          store.transactions.find(
            (t) =>
              t.orderId === order.orderId &&
              t.gatewayTransactionId === cleanTxId
          ) || null
        return { order, transaction: existingTx }
      }
      throw new Error(
        `Duplicate payment blocked: Order ${order.orderId} is already paid (${order.advanceTransactionId}).`
      )
    }

    // Prevent reuse of an already-settled transaction ID on another order
    const duplicateTxElsewhere = store.transactions.find(
      (t) =>
        t.status === "PAID" &&
        t.gatewayTransactionId.toLowerCase() === cleanTxId.toLowerCase()
    )
    if (duplicateTxElsewhere) {
      throw new Error(
        `Duplicate transaction ID blocked: "${cleanTxId}" is already linked to order ${duplicateTxElsewhere.orderId}.`
      )
    }

    order.advancePaymentStatus = "PAID"
    order.advanceTransactionId = cleanTxId
    order.advancePaidAt = nowIso
    order.paymentFailureReason = null
    if (verifiedBy === "PAYTM_GATEWAY") {
      if (paytmOrderId) order.paytmOrderId = paytmOrderId
      if (paytmBankTxnId) order.paytmBankTxnId = paytmBankTxnId
      if (paytmPaymentMode) {
        order.paytmPaymentMode = paytmPaymentMode
        order.paymentMethod =
          order.paymentMode === "COD"
            ? `Cash on Delivery (${order.advancePercentage}% Advance via Paytm ${paytmPaymentMode})`
            : `Paytm (${paytmPaymentMode})`
      }
    }
    order.orderStatus = "CONFIRMED"
    order.paymentStatus =
      order.paymentMode === "COD" && order.remainingCodAmount > 0
        ? "PARTIAL_PAID"
        : "PAID"
    order.updatedAt = nowIso

    let updatedCustomer: OnlineCustomerProfileRecord | null = null
    if (order.walletUsed && order.walletUsed > 0) {
      const cust = findCustomerForOrder(store, order)
      if (cust) {
        const alreadyDebited = (cust.walletTransactions || []).some(
          (t) => t.type === "DEBIT_ORDER" && t.orderId === order.orderId
        )
        if (!alreadyDebited) {
          const debitAmt = Math.min(
            Math.max(0, Math.round(cust.walletBalance || 0)),
            Math.round(order.walletUsed)
          )
          if (debitAmt > 0) {
            cust.walletBalance = Math.max(0, (cust.walletBalance || 0) - debitAmt)
            cust.walletTransactions = [
              {
                id: `WLT-DEB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                type: "DEBIT_ORDER",
                amount: debitAmt,
                orderId: order.orderId,
                note: `Used on order ${order.orderId}`,
                createdAt: nowIso,
              },
              ...(cust.walletTransactions || []),
            ]
            cust.updatedAt = nowIso
            order.walletUsed = debitAmt
            order.walletTransactionId = `WLT-${order.orderId}`
            updatedCustomer = cust
          }
        }
      }
    }

    if (order.couponCode) {
      const atomicRedeem = await redeemCouponAtomicallyInSupabase({
        couponCode: order.couponCode,
        orderId: order.orderId,
        customerKey: order.customerKey,
        customerUid: order.customer.uid,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        customerEmail: order.customer.email,
        subtotalAmount: order.priceSnapshot.subtotalAfterProductDiscount,
        discountAmount: order.couponDiscount,
        orderTotal: order.finalTotal,
      })
      if (!atomicRedeem.ok && verifiedBy !== "PAYTM_GATEWAY") {
        throw new Error(
          atomicRedeem.error || "Coupon usage limit reached or coupon is no longer valid."
        )
      }
      if (!atomicRedeem.ok) {
        console.warn(
          "[verifyAndProcessPayment] Coupon atomic redeem warning for gateway order:",
          atomicRedeem.error
        )
      }
    }

    const txRecord: PaymentTransactionRecord = {
      id: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderId: order.orderId,
      transactionType:
        order.paymentMode === "COD" ? "COD_ADVANCE" : "PREPAID_FULL",
      paymentMethod: order.paymentMethod,
      gatewayTransactionId: cleanTxId,
      amountPaise: order.advanceAmountPaise,
      amountRupees: order.advanceAmount,
      currency: "INR",
      status: "PAID",
      verifiedBy,
      gateway: verifiedBy === "PAYTM_GATEWAY" ? "PAYTM" : "MANUAL_UPI",
      paytmOrderId: paytmOrderId || order.paytmOrderId || undefined,
      paytmBankTxnId: paytmBankTxnId || undefined,
      createdAt: nowIso,
    }
    store.transactions.unshift(txRecord)
    await writeStore(store)

    return { order, transaction: txRecord, updatedCustomer }
  })

  await Promise.all([
    syncOrderMutationToExternalDbs({
      order: result.order,
      transaction: result.transaction,
    }),
    result.updatedCustomer
      ? syncCustomerProfileToExternalDbs(result.updatedCustomer)
      : Promise.resolve(),
  ])
  return { order: result.order, transaction: result.transaction }
}

export async function processSignedWebhook({
  eventId,
  orderId,
  transactionId,
  amountPaise,
  currency,
  outcome,
  failureReason,
}: {
  eventId: string
  orderId: string
  transactionId?: string
  amountPaise: number
  currency: string
  outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  failureReason?: string
}) {
  if (!eventId || !orderId) {
    throw new Error("Webhook payload requires eventId and orderId.")
  }

  // Check replay protection first inside lock
  const alreadyProcessed = await withStoreLock(async () => {
    const store = await readStore()
    if (store.processedWebhookIds.includes(eventId)) {
      return true
    }
    return false
  })

  if (alreadyProcessed) {
    const store = await readStore()
    const order = store.orders.find((o) => o.orderId === orderId) || null
    return { replayed: true, order }
  }

  const result = await verifyAndProcessPayment({
    orderId,
    transactionId,
    amountPaise,
    currency,
    outcome,
    failureReason,
    verifiedBy: "SIGNED_WEBHOOK",
    skipIntentSignature: true,
  })

  await withStoreLock(async () => {
    const store = await readStore()
    if (!store.processedWebhookIds.includes(eventId)) {
      store.processedWebhookIds.push(eventId)
      await writeStore(store)
    }
  })

  return { replayed: false, order: result.order, transaction: result.transaction }
}

export async function collectCodRemaining({
  orderId,
  collectedAmount,
  collectionMethod,
  note,
}: {
  orderId: string
  collectedAmount: number
  collectionMethod: "Cash" | "UPI"
  note?: string
}): Promise<{
  order: ServerOrderRecord
  transaction: PaymentTransactionRecord
}> {
  await ensureOrderInStore(orderId)

  const result = await withStoreLock(async () => {
    const store = await readStore()
    const order = store.orders.find((o) => o.orderId === orderId)
    if (!order) {
      throw new Error(`Order "${orderId}" not found.`)
    }
    if (order.paymentMode !== "COD") {
      throw new Error("COD collection applies only to Cash on Delivery orders.")
    }
    if (order.advancePaymentStatus !== "PAID") {
      throw new Error("Cannot collect COD before the advance payment is verified.")
    }
    if (order.orderStatus === "CANCELLED") {
      throw new Error("Cannot collect COD for a cancelled order.")
    }
    if (order.remainingCodAmount <= 0) {
      throw new Error("Remaining COD balance is already ₹0 (Fully Paid).")
    }

    const amount = Math.round(Number(collectedAmount) || 0)
    if (amount <= 0 || amount > order.remainingCodAmount) {
      throw new Error(
        `Collected amount must be between ₹1 and ₹${order.remainingCodAmount}.`
      )
    }

    if (!store.settings.allowPartialCodCollection && amount !== order.remainingCodAmount) {
      throw new Error(
        `Partial COD collection is disabled. Full remaining ₹${order.remainingCodAmount} must be collected.`
      )
    }

    const nowIso = new Date().toISOString()
    order.codCollectedAmount += amount
    order.remainingCodAmount = Math.max(0, order.remainingCodAmount - amount)
    order.codCollectionMethod = collectionMethod
    order.codCollectedAt = nowIso

    if (order.remainingCodAmount === 0) {
      order.paymentStatus = "FULLY_PAID"
      if (order.orderStatus !== "DELIVERED") {
        order.orderStatus = "DELIVERED"
      }
    } else {
      order.paymentStatus = "PARTIAL_PAID"
    }
    order.updatedAt = nowIso

    const txRecord: PaymentTransactionRecord = {
      id: `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      orderId: order.orderId,
      transactionType: "COD_COLLECTION",
      paymentMethod: `COD Collection (${collectionMethod})`,
      gatewayTransactionId: `COD-COL-${order.orderId}-${Date.now()}`,
      amountPaise: toPaise(amount),
      amountRupees: amount,
      currency: "INR",
      status: "PAID",
      verifiedBy: "ADMIN_COLLECTION",
      note: note?.trim() || undefined,
      createdAt: nowIso,
    }

    // Keep original advance transaction untouched; append collection audit record
    store.transactions.unshift(txRecord)
    await writeStore(store)

    return { order, transaction: txRecord }
  })

  await syncOrderMutationToExternalDbs({
    order: result.order,
    transaction: result.transaction,
  })
  return result
}

export async function updateOrderDeliveryStatus({
  orderId,
  orderStatus,
}: {
  orderId: string
  orderStatus: OrderStatus
}): Promise<ServerOrderRecord> {
  await ensureOrderInStore(orderId)

  const updated = await withStoreLock(async () => {
    const store = await readStore()
    const order = store.orders.find((o) => o.orderId === orderId)
    if (!order) {
      throw new Error(`Order "${orderId}" not found.`)
    }
    if (orderStatus === "DELIVERED" && order.paymentMode === "COD" && order.remainingCodAmount > 0) {
      throw new Error(
        `Collect remaining ₹${order.remainingCodAmount} COD before marking order DELIVERED.`
      )
    }
    order.orderStatus = orderStatus
    order.updatedAt = new Date().toISOString()
    await writeStore(store)
    return order
  })

  await syncOrderMutationToExternalDbs({ order: updated })
  return updated
}

export async function cancelAndRefundOrder({
  orderId,
  reason,
}: {
  orderId: string
  reason?: string
}): Promise<{
  order: ServerOrderRecord
  refund: RefundRecord | null
  updatedCustomer?: OnlineCustomerProfileRecord | null
}> {
  await ensureOrderInStore(orderId)

  // Check order first so we can pull latest remote customer wallet before locking
  const preStore = await readStore()
  const preOrder = preStore.orders.find((o) => o.orderId === orderId)
  const remoteCustomer = preOrder
    ? await pullCustomerProfileFromExternalDbs({
        key: preOrder.customerKey,
        uid: preOrder.customer.uid,
        email: preOrder.customer.email,
        phone: preOrder.customer.phone,
      })
    : null

  const result = await withStoreLock(async () => {
    const store = await readStore()
    const order = store.orders.find((o) => o.orderId === orderId)
    if (!order) {
      throw new Error(`Order "${orderId}" not found.`)
    }
    if (order.orderStatus === "CANCELLED") {
      return {
        order,
        refund: order.refundRecord || null,
        updatedCustomer: null,
      }
    }
    if (order.orderStatus === "DELIVERED") {
      throw new Error("Delivered orders require manual support return review.")
    }

    const nowIso = new Date().toISOString()
    const paidOnlineAmount =
      (order.advancePaymentStatus === "PAID"
        ? order.advanceAmount + (order.walletUsed || 0)
        : 0) + order.codCollectedAmount

    let refund: RefundRecord | null = null
    let updatedCustomer: OnlineCustomerProfileRecord | null = null

    if (paidOnlineAmount > 0) {
      const eligibility = calculateEligibleRefund({
        paidAmount: paidOnlineAmount,
        createdAt: order.createdAt,
        policy: store.settings.refundPolicy,
      })

      if (
        order.paymentMode === "COD" &&
        !store.settings.refundPolicy.codAdvanceRefundable &&
        order.codCollectedAmount === 0
      ) {
        // Explicit policy note if admin disabled COD advance refund
        refund = null
      } else if (eligibility.eligible) {
        refund = {
          id: `REF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          orderId: order.orderId,
          originalTransactionId: order.advanceTransactionId || undefined,
          refundAmount: eligibility.refundAmount,
          refundAmountPaise: toPaise(eligibility.refundAmount),
          cancellationFee: eligibility.feeDeducted,
          refundTransactionId: `WLT-RFND-${order.orderId}-${Date.now()}`,
          status: "PROCESSED",
          reason:
            reason?.trim() ||
            `${eligibility.reason} Credited ₹${eligibility.refundAmount} to Kherwal Wallet.`,
          refundedAt: nowIso,
        }
        store.refunds.unshift(refund)
        order.advancePaymentStatus = "REFUNDED"
        order.paymentStatus = "REFUNDED"

        // Credit refund amount to customer's Kherwal Wallet (idempotent per orderId)
        let cust = findCustomerForOrder(store, order)
        if (!cust) {
          const phone10 = normalizePhone10(order.customer.phone)
          const cleanEmail = String(order.customer.email || "")
            .trim()
            .toLowerCase()
          const fallbackKey =
            order.customerKey ||
            remoteCustomer?.key ||
            phone10 ||
            (cleanEmail ? sanitizeDbKey(cleanEmail) : "") ||
            sanitizeDbKey(order.customer.name || order.orderId)
          cust = {
            key: fallbackKey,
            uid: order.customer.uid || remoteCustomer?.uid,
            name: order.customer.name || remoteCustomer?.name || "Kherwal Member",
            phone: phone10 || order.customer.phone || "",
            email: cleanEmail || remoteCustomer?.email,
            address: order.customer.address || remoteCustomer?.address || "",
            walletBalance: Number(remoteCustomer?.walletBalance || 0),
            walletTransactions:
              remoteCustomer && Array.isArray(remoteCustomer.walletTransactions)
                ? remoteCustomer.walletTransactions
                : [],
            createdAt: remoteCustomer?.createdAt || nowIso,
            updatedAt: nowIso,
          }
          store.customers.unshift(cust)
        } else if (remoteCustomer) {
          const merged = mergeWalletState(
            cust.walletBalance,
            cust.walletTransactions,
            remoteCustomer.walletBalance,
            remoteCustomer.walletTransactions
          )
          cust.walletBalance = merged.balance
          cust.walletTransactions = merged.transactions
        }

        const alreadyCredited = (cust.walletTransactions || []).some(
          (t) => t.type === "CREDIT_REFUND" && t.orderId === order.orderId
        )
        if (!alreadyCredited) {
          cust.walletBalance =
            Math.max(0, Math.round(cust.walletBalance || 0)) +
            refund.refundAmount
          cust.walletTransactions = [
            {
              id: `WLT-CRD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              type: "CREDIT_REFUND",
              amount: refund.refundAmount,
              orderId: order.orderId,
              note: `Refund from cancelled order ${order.orderId}`,
              createdAt: nowIso,
            },
            ...(cust.walletTransactions || []),
          ]
          cust.updatedAt = nowIso
          order.customerKey = cust.key
          updatedCustomer = cust
        }
      }
    } else {
      order.paymentStatus = "CANCELLED"
    }

    order.orderStatus = "CANCELLED"
    order.refundRecord = refund
    order.updatedAt = nowIso
    // Original payment transactions in store.transactions are NEVER deleted!
    await writeStore(store)
    return { order, refund, updatedCustomer }
  })

  await Promise.all([
    syncOrderMutationToExternalDbs({
      order: result.order,
      refund: result.refund,
    }),
    result.updatedCustomer
      ? syncCustomerProfileToExternalDbs(result.updatedCustomer)
      : Promise.resolve(),
    result.order.couponCode
      ? releaseCouponRedemptionInSupabase(result.order.orderId)
      : Promise.resolve(),
  ])
  return result
}

export async function listOrders(filterIds?: string[]): Promise<{
  orders: ServerOrderRecord[]
  transactions: PaymentTransactionRecord[]
  refunds: RefundRecord[]
}> {
  const store = await readStore()
  const pulled = await pullOrdersFromExternalDbs({
    orders: store.orders,
    transactions: store.transactions,
    refunds: store.refunds,
  })

  if (pulled.changed) {
    await withStoreLock(async () => {
      const latest = await readStore()
      latest.orders = pulled.orders
      latest.transactions = pulled.transactions
      latest.refunds = pulled.refunds
      await writeStore(latest)
    })
  }

  const orders =
    filterIds && filterIds.length > 0
      ? pulled.orders.filter((o) => filterIds.includes(o.orderId))
      : pulled.orders
  return {
    orders,
    transactions: pulled.transactions,
    refunds: pulled.refunds,
  }
}

export async function listCustomerOrders(identity: {
  uid?: string
  email?: string
  phone?: string
  key?: string
}): Promise<ServerOrderRecord[]> {
  const cleanUid = String(identity.uid || "").trim()
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanPhone = normalizePhone10(identity.phone)
  const cleanKey = String(identity.key || "").trim()

  if (!cleanUid && !cleanEmail && !cleanPhone && !cleanKey) {
    return []
  }

  const { orders } = await listOrders()
  return orders.filter((o) => {
    if (cleanUid && o.customer?.uid && o.customer.uid.trim() === cleanUid) {
      return true
    }
    if (
      cleanEmail &&
      o.customer?.email &&
      o.customer.email.trim().toLowerCase() === cleanEmail
    ) {
      return true
    }
    if (cleanPhone && normalizePhone10(o.customer?.phone) === cleanPhone) {
      return true
    }
    if (cleanKey && o.customerKey && o.customerKey === cleanKey) {
      return true
    }
    return false
  })
}

function normalizePhone10(raw?: string): string {
  const digits = String(raw || "").replace(/\D/g, "")
  return digits.length >= 10 ? digits.slice(-10) : digits
}

function sanitizeDbKey(raw: string): string {
  return String(raw || "customer")
    .trim()
    .toLowerCase()
    .replace(/[.#$\[\]/]/g, "_")
    .slice(0, 120)
}

function mergeWalletState(
  localBalance?: number,
  localTxs?: WalletTransaction[],
  remoteBalance?: number,
  remoteTxs?: WalletTransaction[]
): { balance: number; transactions: WalletTransaction[] } {
  const txMap = new Map<string, WalletTransaction>()
  for (const t of localTxs || []) {
    if (t?.id) txMap.set(t.id, t)
  }
  for (const t of remoteTxs || []) {
    if (t?.id && !txMap.has(t.id)) txMap.set(t.id, t)
  }
  const mergedTxs = Array.from(txMap.values()).sort(
    (a, b) =>
      (new Date(b.createdAt).getTime() || 0) -
      (new Date(a.createdAt).getTime() || 0)
  )
  // Compute balance from merged transactions when transactions exist, else take max
  const computedFromTxs =
    mergedTxs.length > 0
      ? mergedTxs.reduce(
          (sum, t) =>
            t.type === "CREDIT_REFUND"
              ? sum + Math.max(0, Number(t.amount) || 0)
              : sum - Math.max(0, Number(t.amount) || 0),
          0
        )
      : Math.max(Number(localBalance || 0), Number(remoteBalance || 0))
  return {
    balance: Math.max(0, Math.round(computedFromTxs)),
    transactions: mergedTxs,
  }
}

function findCustomerForOrder(
  store: CommerceStoreFile,
  order: ServerOrderRecord
): OnlineCustomerProfileRecord | undefined {
  const phone10 = normalizePhone10(order.customer.phone)
  const cleanEmail = String(order.customer.email || "").trim().toLowerCase()
  const cleanUid = String(order.customer.uid || "").trim()
  return store.customers.find((c) => {
    if (order.customerKey && c.key === order.customerKey) return true
    if (cleanUid && c.uid && c.uid === cleanUid) return true
    if (phone10 && normalizePhone10(c.phone) === phone10) return true
    if (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) return true
    return false
  })
}

export async function getCustomerWallet(identity: {
  key?: string
  uid?: string
  email?: string
  phone?: string
}): Promise<{
  customerKey: string
  balance: number
  transactions: WalletTransaction[]
}> {
  const [store, remote] = await Promise.all([
    readStore(),
    pullCustomerProfileFromExternalDbs(identity),
  ])
  const phone10 = normalizePhone10(identity.phone)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()
  const cleanKey = String(identity.key || "").trim()

  const localCust = store.customers.find((c) => {
    if (cleanKey && c.key === cleanKey) return true
    if (cleanUid && c.uid && c.uid === cleanUid) return true
    if (phone10 && normalizePhone10(c.phone) === phone10) return true
    if (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) return true
    return false
  })

  const merged = mergeWalletState(
    localCust?.walletBalance,
    localCust?.walletTransactions,
    remote?.walletBalance,
    remote?.walletTransactions
  )

  return {
    customerKey:
      localCust?.key ||
      remote?.key ||
      cleanKey ||
      phone10 ||
      (cleanEmail ? sanitizeDbKey(cleanEmail) : "") ||
      (cleanUid ? sanitizeDbKey(cleanUid) : ""),
    balance: merged.balance,
    transactions: merged.transactions,
  }
}

export async function upsertCustomerProfileWithStatus(input: {
  uid?: string
  name: string
  phone?: string
  email?: string
  photoUrl?: string
  authProvider?: "phone" | "google"
  address?: string
  structuredAddress?: StructuredAddress | null
  savedAddresses?: SavedAddress[]
  clearAddresses?: boolean
  garmentSizes?: OnlineCustomerProfileRecord["garmentSizes"]
  refundPreference?: OnlineCustomerProfileRecord["refundPreference"]
  appLanguage?: AppLanguage
  notificationPrefs?: OnlineCustomerProfileRecord["notificationPrefs"]
}): Promise<{
  customer: OnlineCustomerProfileRecord
  supabaseOk: boolean
  supabaseError?: string
}> {
  const cleanName = String(input.name || "").trim() || "Kherwal Member"
  const phone10 = normalizePhone10(input.phone)
  const cleanPhone = phone10 || String(input.phone || "").trim()
  const cleanEmail = String(input.email || "").trim().toLowerCase()
  const cleanUid = String(input.uid || "").trim()
  const cleanPhoto = String(input.photoUrl || "").trim()
  const cleanAddress = String(input.address || "").trim()
  const shouldClearAddresses = Boolean(input.clearAddresses)

  const fallbackKey =
    phone10 ||
    (cleanUid ? sanitizeDbKey(cleanUid) : "") ||
    (cleanEmail ? sanitizeDbKey(cleanEmail) : "") ||
    sanitizeDbKey(cleanName)

  const remoteCustomer = await pullCustomerProfileFromExternalDbs({
    key: fallbackKey,
    uid: cleanUid || undefined,
    email: cleanEmail || undefined,
    phone: phone10 || cleanPhone || undefined,
  })

  const saved = await withStoreLock(async () => {
    const store = await readStore()
    const nowIso = new Date().toISOString()

    const existingIdx = store.customers.findIndex((c) => {
      if (cleanUid && c.uid && c.uid === cleanUid) return true
      if (phone10 && normalizePhone10(c.phone) === phone10) return true
      if (cleanEmail && c.email && c.email.toLowerCase() === cleanEmail) return true
      return c.key === fallbackKey
    })

    const existing = existingIdx >= 0 ? store.customers[existingIdx] : null
    const mergedWallet = mergeWalletState(
      existing?.walletBalance,
      existing?.walletTransactions,
      remoteCustomer?.walletBalance,
      remoteCustomer?.walletTransactions
    )
    const nextKey = phone10 || existing?.key || remoteCustomer?.key || fallbackKey

    const fallbackSavedAddresses =
      existing?.savedAddresses ?? remoteCustomer?.savedAddresses
    const nextSavedAddresses = Array.isArray(input.savedAddresses)
      ? input.savedAddresses.length > 0
        ? input.savedAddresses
        : shouldClearAddresses
        ? []
        : fallbackSavedAddresses
      : fallbackSavedAddresses

    const fallbackStructured =
      existing?.structuredAddress ?? remoteCustomer?.structuredAddress
    const nextStructuredAddress =
      input.structuredAddress !== undefined
        ? input.structuredAddress || undefined
        : shouldClearAddresses
        ? undefined
        : fallbackStructured

    const fallbackAddress = existing?.address || remoteCustomer?.address || ""
    const nextAddress = cleanAddress
      ? cleanAddress
      : shouldClearAddresses
      ? ""
      : fallbackAddress

    const nextRecord: OnlineCustomerProfileRecord = {
      key: nextKey,
      uid: cleanUid || existing?.uid || remoteCustomer?.uid,
      name:
        cleanName === "Guest User" && (existing?.name || remoteCustomer?.name)
          ? existing?.name || remoteCustomer?.name || cleanName
          : cleanName,
      phone: cleanPhone || existing?.phone || remoteCustomer?.phone || "",
      email: cleanEmail || existing?.email || remoteCustomer?.email,
      photoUrl: cleanPhoto || existing?.photoUrl || remoteCustomer?.photoUrl,
      authProvider:
        input.authProvider ||
        existing?.authProvider ||
        remoteCustomer?.authProvider,
      address: nextAddress,
      structuredAddress: nextStructuredAddress,
      savedAddresses: nextSavedAddresses,
      garmentSizes:
        input.garmentSizes ||
        existing?.garmentSizes ||
        remoteCustomer?.garmentSizes,
      refundPreference:
        input.refundPreference ||
        existing?.refundPreference ||
        remoteCustomer?.refundPreference,
      appLanguage:
        input.appLanguage || existing?.appLanguage || remoteCustomer?.appLanguage,
      notificationPrefs:
        input.notificationPrefs ||
        existing?.notificationPrefs ||
        remoteCustomer?.notificationPrefs,
      walletBalance: mergedWallet.balance,
      walletTransactions: mergedWallet.transactions,
      createdAt: existing?.createdAt || remoteCustomer?.createdAt || nowIso,
      updatedAt: nowIso,
    }

    if (existingIdx >= 0) {
      store.customers[existingIdx] = nextRecord
    } else {
      store.customers.unshift(nextRecord)
    }

    await writeStore(store)
    return nextRecord
  })

  const syncResult = await syncCustomerProfileToExternalDbs(saved)
  if (!syncResult.supabaseOk) {
    console.error(
      "[commerceStore] Supabase customer sync failed:",
      syncResult.supabaseError
    )
  }
  return {
    customer: saved,
    supabaseOk: syncResult.supabaseOk,
    supabaseError: syncResult.supabaseError,
  }
}

export async function upsertCustomerProfile(
  input: Parameters<typeof upsertCustomerProfileWithStatus>[0]
): Promise<OnlineCustomerProfileRecord> {
  const { customer } = await upsertCustomerProfileWithStatus(input)
  return customer
}

export async function listCustomerProfilesWithMeta(): Promise<{
  customers: OnlineCustomerProfileRecord[]
  supabaseOk: boolean
  supabaseError?: string
}> {
  const store = await readStore()
  const [pulledCustomers, pulledOrders] = await Promise.all([
    pullCustomerProfilesFromExternalDbs(store.customers),
    pullOrdersFromExternalDbs({
      orders: store.orders,
      transactions: store.transactions,
      refunds: store.refunds,
    }),
  ])

  if ((pulledCustomers.supabaseOk && pulledCustomers.changed) || pulledOrders.changed) {
    await withStoreLock(async () => {
      const latest = await readStore()
      if (pulledCustomers.supabaseOk && pulledCustomers.changed) {
        latest.customers = pulledCustomers.customers
      }
      if (pulledOrders.changed) {
        latest.orders = pulledOrders.orders
        latest.transactions = pulledOrders.transactions
        latest.refunds = pulledOrders.refunds
      }
      await writeStore(latest)
    })
  }

  const orders = pulledOrders.orders
  const enriched = pulledCustomers.customers.map((cust) => {
    const custPhone10 = normalizePhone10(cust.phone || cust.key)
    const custEmail = String(cust.email || "").trim().toLowerCase()
    const custUid = String(cust.uid || "").trim()

    const matchingOrders = orders.filter((o) => {
      if (o.customerKey && o.customerKey === cust.key) return true
      if (custUid && o.customer.uid && o.customer.uid === custUid) return true
      const ordPhone = normalizePhone10(o.customer.phone)
      if (custPhone10 && ordPhone && custPhone10 === ordPhone) return true
      const ordEmail = String(o.customer.email || "").trim().toLowerCase()
      if (custEmail && ordEmail && custEmail === ordEmail) return true
      return false
    })

    const activeOrders = matchingOrders.filter(
      (o) => o.orderStatus !== "CANCELLED"
    )
    const computedSpent = activeOrders.reduce(
      (sum, o) => sum + Math.max(0, Number(o.finalTotal || 0)),
      0
    )
    const latestOrderAt =
      matchingOrders[0]?.createdAt || cust.lastOrderAt || null

    return {
      ...cust,
      orderCount: Math.max(Number(cust.orderCount || 0), matchingOrders.length),
      totalSpent: Math.max(Number(cust.totalSpent || 0), computedSpent),
      lastOrderAt: latestOrderAt,
    }
  })

  return {
    customers: enriched,
    supabaseOk: pulledCustomers.supabaseOk,
    supabaseError: pulledCustomers.supabaseError,
  }
}

export async function listCustomerProfiles(): Promise<OnlineCustomerProfileRecord[]> {
  const { customers } = await listCustomerProfilesWithMeta()
  return customers
}

export async function setCustomerBlockedStatus(
  key: string,
  blocked: boolean
): Promise<{
  ok: boolean
  customer?: OnlineCustomerProfileRecord
  supabaseOk: boolean
  supabaseError?: string
}> {
  const cleanKey = String(key || "").trim()
  if (!cleanKey) {
    return { ok: false, supabaseOk: false, supabaseError: "Customer key required." }
  }
  const nowIso = new Date().toISOString()

  const sbRes = await updateSupabaseCustomerBlocked(cleanKey, blocked)
  if (!sbRes.ok) {
    return {
      ok: false,
      supabaseOk: false,
      supabaseError: sbRes.error || "Customer not found in Supabase.",
    }
  }

  const updatedLocal = await withStoreLock(async () => {
    const store = await readStore()
    const idx = store.customers.findIndex((c) => c.key === cleanKey)
    if (idx < 0) return undefined
    const next: OnlineCustomerProfileRecord = {
      ...store.customers[idx],
      blocked,
      blockedAt: blocked ? nowIso : null,
      updatedAt: nowIso,
    }
    store.customers[idx] = next
    await writeStore(store)
    return next
  })

  return {
    ok: true,
    customer: updatedLocal,
    supabaseOk: true,
  }
}

export async function deleteCustomerProfile(identity: {
  key: string
  phone?: string
  email?: string
  uid?: string
}): Promise<{
  ok: boolean
  deletedCount: number
  supabaseOk: boolean
  supabaseError?: string
}> {
  const cleanKey = String(identity.key || "").trim()
  const cleanPhone = normalizePhone10(identity.phone)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()

  if (!cleanKey && !cleanPhone && !cleanEmail && !cleanUid) {
    return {
      ok: false,
      deletedCount: 0,
      supabaseOk: false,
      supabaseError: "Customer key or phone is required.",
    }
  }

  // Delete in Supabase first and wait for confirmation before touching local store
  const sbRes = await deleteSupabaseCustomer({
    key: cleanKey,
    phone: cleanPhone || identity.phone,
    email: cleanEmail || undefined,
    uid: cleanUid || undefined,
  })

  if (!sbRes.ok) {
    return {
      ok: false,
      deletedCount: sbRes.deletedCount,
      supabaseOk: false,
      supabaseError: sbRes.error || "Failed to delete customer from Supabase.",
    }
  }

  await withStoreLock(async () => {
    const store = await readStore()
    const before = store.customers.length
    store.customers = store.customers.filter((c) => {
      if (cleanKey && c.key === cleanKey) return false
      if (cleanUid && c.uid === cleanUid) return false
      if (cleanEmail && c.email?.toLowerCase() === cleanEmail) return false
      if (cleanPhone && normalizePhone10(c.phone) === cleanPhone) return false
      return true
    })
    if (store.customers.length !== before) {
      await writeStore(store)
    }
  })

  return {
    ok: true,
    deletedCount: sbRes.deletedCount,
    supabaseOk: true,
  }
}

export async function clearCustomerAddresses(identity: {
  key?: string
  phone?: string
  email?: string
  uid?: string
}): Promise<{
  ok: boolean
  updatedCount: number
  supabaseOk: boolean
  supabaseError?: string
}> {
  const cleanKey = String(identity.key || "").trim()
  const cleanPhone = normalizePhone10(identity.phone)
  const cleanEmail = String(identity.email || "").trim().toLowerCase()
  const cleanUid = String(identity.uid || "").trim()

  if (!cleanKey && !cleanPhone && !cleanEmail && !cleanUid) {
    return {
      ok: false,
      updatedCount: 0,
      supabaseOk: false,
      supabaseError: "Customer identity is required.",
    }
  }

  const sbRes = await clearSupabaseCustomerAddresses({
    key: cleanKey,
    phone: cleanPhone || identity.phone,
    email: cleanEmail || undefined,
    uid: cleanUid || undefined,
  })

  if (!sbRes.ok) {
    return {
      ok: false,
      updatedCount: sbRes.updatedCount,
      supabaseOk: false,
      supabaseError:
        sbRes.error || "Failed to clear customer addresses in Supabase.",
    }
  }

  const nowIso = new Date().toISOString()
  await withStoreLock(async () => {
    const store = await readStore()
    let changed = false
    store.customers = store.customers.map((c) => {
      const matches =
        (cleanKey && c.key === cleanKey) ||
        (cleanUid && c.uid === cleanUid) ||
        (cleanEmail && c.email?.toLowerCase() === cleanEmail) ||
        (cleanPhone && normalizePhone10(c.phone) === cleanPhone)
      if (!matches) return c
      changed = true
      return {
        ...c,
        address: "",
        structuredAddress: undefined,
        savedAddresses: [],
        updatedAt: nowIso,
      }
    })
    if (changed) {
      await writeStore(store)
    }
  })

  return {
    ok: true,
    updatedCount: sbRes.updatedCount,
    supabaseOk: true,
  }
}
