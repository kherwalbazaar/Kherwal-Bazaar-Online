"use client"

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import type { Product } from "@/lib/getProducts"
import {
  formatStructuredAddress,
  type SavedAddress,
  type StructuredAddress,
} from "@/lib/address"
import {
  DEFAULT_PAYMENT_CHARGE_SETTINGS,
  type PaymentAndChargeSettings,
} from "@/lib/pricing"
import type {
  ServerOrderRecord,
  WalletTransaction,
} from "@/lib/server/commerceStore"
import type { AppLanguage } from "@/lib/profileTranslations"
import { normalizeGuestName } from "@/lib/constants"
import {
  getFirebaseIdToken,
  getFirebaseUserPhotoUrl,
  initFirebaseAnalytics,
  isFirebaseAuthConfigured,
  signOutFirebaseAuth,
  subscribeFirebaseAuth,
} from "@/lib/firebaseClient"
import {
  extractSupabaseUserProfile,
  getSupabaseAccessToken,
  signOutSupabaseAuth,
  subscribeSupabaseAuth,
} from "@/lib/supabaseClient"
import {
  clearCustomerAddressesInDb,
  DEFAULT_CUSTOMER_AUTH_SETTINGS,
  deleteCustomerAccountInDb,
  fetchMyOrdersFromServer,
  fetchSupabaseCustomerByIdentity,
  fetchSupabaseCustomerAuthSettings,
  subscribeStorefrontRealtime,
  upsertSupabaseCustomer,
  type CustomerAuthSettings,
} from "@/lib/supabaseService"

export type CartItem = {
  slug: string
  name: string
  price: number
  sellingPrice?: number
  image: string
  qty: number
  category?: string
}

export type UserProfile = {
  name: string
  phone: string
  email?: string
  uid?: string
  photoUrl?: string
  authProvider?: "guest" | "phone" | "google"
  address: string
  structuredAddress?: StructuredAddress
  isMember: boolean
}

export type AuthSession = {
  isAuthenticated: boolean
  provider: "phone" | "google"
  uid?: string
  name: string
  phone: string
  email?: string
  photoUrl?: string
  signedInAt: string
}

export type GarmentSizes = {
  topShirt: string
  bottomTrouser: string
  footwear: string
  notes: string
}

export type RefundPreference = {
  method: "UPI" | "BANK"
  upiId: string
  accountHolder: string
  accountNumber: string
  ifsc: string
}

export type NotificationPreferences = {
  orderUpdates: boolean
  offersAndPromos: boolean
}

type SaveAddressInput = {
  label: string
  recipientName: string
  phone: string
  structuredAddress: StructuredAddress
  isDefault?: boolean
}

export type FeedbackToast = {
  id: number
  type: "success" | "error"
  message: string
}

type AppContextValue = {
  cart: CartItem[]
  cartCount: number
  cartTotal: number
  addToCart: (product: Product, qty?: number) => void
  removeFromCart: (slug: string) => void
  updateQty: (slug: string, qty: number) => void
  clearCart: () => void
  couponCode: string
  setCouponCode: (code: string) => void
  wishlist: Product[]
  toggleWishlist: (product: Product) => void
  isWishlisted: (slug: string) => boolean
  profile: UserProfile
  updateProfile: (
    next: Partial<UserProfile>
  ) => Promise<{ ok: boolean; error?: string }>
  syncProfileNow: () => Promise<{ ok: boolean; error?: string }>
  authSession: AuthSession | null
  isAuthenticated: boolean
  supabaseVerified: boolean
  supabaseSyncError: string | null
  markSupabaseSynced: (verified: boolean, error?: string | null) => void
  hydrated: boolean
  onboardingSeen: boolean
  markOnboardingSeen: () => void
  profileGateOpen: boolean
  profileGateReason: string | null
  requireProfileForAction: (reason: string, action: () => void) => void
  closeProfileGate: () => void
  completeProfileGate: () => void
  signInAccount: (input: {
    provider: "phone" | "google"
    uid?: string
    name: string
    phone?: string
    email?: string
    photoUrl?: string
    skipAutoSync?: boolean
  }) => void
  signOutAccount: () => Promise<{ ok: boolean; error?: string }>
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>
  clearGuestData: () => void
  garmentSizes: GarmentSizes
  updateGarmentSizes: (next: Partial<GarmentSizes>) => void
  refundPreference: RefundPreference
  updateRefundPreference: (next: Partial<RefundPreference>) => void
  appLanguage: AppLanguage
  setAppLanguage: (lang: AppLanguage) => void
  notificationPrefs: NotificationPreferences
  updateNotificationPrefs: (next: Partial<NotificationPreferences>) => void
  savedAddresses: SavedAddress[]
  addSavedAddress: (
    input: SaveAddressInput,
    options?: { skipSync?: boolean }
  ) => Promise<{ ok: boolean; address?: SavedAddress; error?: string }>
  updateSavedAddress: (
    id: string,
    input: Partial<SaveAddressInput>
  ) => Promise<{ ok: boolean; error?: string }>
  deleteSavedAddress: (id: string) => Promise<{ ok: boolean; error?: string }>
  setDefaultAddress: (id: string) => Promise<{ ok: boolean; error?: string }>
  feedbackToast: FeedbackToast | null
  showFeedbackToast: (type: "success" | "error", message: string) => void
  dismissFeedbackToast: () => void
  paymentSettings: PaymentAndChargeSettings
  refreshPaymentSettings: () => Promise<void>
  customerAuthSettings: CustomerAuthSettings
  authSettingsLoaded: boolean
  refreshCustomerAuthSettings: () => Promise<void>
  authDialogOpen: boolean
  setAuthDialogOpen: (open: boolean) => void
  orders: ServerOrderRecord[]
  recordCustomerOrder: (order: ServerOrderRecord) => void
  refreshOrders: () => Promise<void>
  walletBalance: number
  walletTransactions: WalletTransaction[]
  refreshWallet: () => Promise<void>
  cartOpen: boolean
  setCartOpen: (open: boolean) => void
  checkoutItems: CartItem[] | null
  setCheckoutItems: (items: CartItem[] | null) => void
  latestPlacedOrder: ServerOrderRecord | null
  setLatestPlacedOrder: (order: ServerOrderRecord | null) => void
  notificationsOpen: boolean
  setNotificationsOpen: (open: boolean) => void
  messagesOpen: boolean
  setMessagesOpen: (open: boolean) => void
}

const DEFAULT_PROFILE: UserProfile = {
  name: "Guest User",
  phone: "",
  email: "",
  authProvider: "guest",
  address: "",
  isMember: true,
}

const DEFAULT_GARMENT_SIZES: GarmentSizes = {
  topShirt: "",
  bottomTrouser: "",
  footwear: "",
  notes: "",
}

const DEFAULT_REFUND_PREFERENCE: RefundPreference = {
  method: "UPI",
  upiId: "",
  accountHolder: "",
  accountNumber: "",
  ifsc: "",
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  orderUpdates: true,
  offersAndPromos: true,
}

const LEGACY_LOCAL_STORAGE_KEYS = [
  "kb_cart",
  "kb_coupon",
  "kb_wishlist",
  "kb_profile",
  "kb_auth_session",
  "kb_onboarding_seen",
  "kb_garment_sizes",
  "kb_refund_pref",
  "kb_app_language",
  "kb_notification_prefs",
  "kb_addresses",
  "kb_order_ids",
  "kherwal_selected_location",
] as const

function clearLegacyLocalStorage(): void {
  if (typeof window === "undefined") return
  try {
    for (const k of LEGACY_LOCAL_STORAGE_KEYS) {
      localStorage.removeItem(k)
    }
  } catch {}
}

function getScopedStorageKey(uid: string, kind: "cart" | "wishlist"): string {
  return `kb_auth_${kind}_${uid}`
}

function clearScopedUserStorage(uid?: string | null): void {
  if (typeof window === "undefined" || !uid) return
  try {
    localStorage.removeItem(getScopedStorageKey(uid, "cart"))
    localStorage.removeItem(getScopedStorageKey(uid, "wishlist"))
  } catch {}
}

function readScopedUserStorage<T>(
  uid: string,
  kind: "cart" | "wishlist",
  fallback: T
): T {
  if (typeof window === "undefined" || !uid) return fallback
  try {
    const raw = localStorage.getItem(getScopedStorageKey(uid, kind))
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T) : fallback
  } catch {
    return fallback
  }
}

function writeScopedUserStorage(
  uid: string,
  kind: "cart" | "wishlist",
  value: unknown
): void {
  if (typeof window === "undefined" || !uid) return
  try {
    localStorage.setItem(getScopedStorageKey(uid, kind), JSON.stringify(value))
  } catch {}
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [cart, setCart] = useState<CartItem[]>([])
  const [couponCode, setCouponCode] = useState<string>("")
  const [wishlist, setWishlist] = useState<Product[]>([])
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [authSession, setAuthSession] = useState<AuthSession | null>(null)
  const [onboardingSeen, setOnboardingSeen] = useState<boolean>(true)
  const [profileGateOpen, setProfileGateOpen] = useState(false)
  const [profileGateReason, setProfileGateReason] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)
  const [garmentSizes, setGarmentSizes] = useState<GarmentSizes>(DEFAULT_GARMENT_SIZES)
  const [refundPreference, setRefundPreference] = useState<RefundPreference>(
    DEFAULT_REFUND_PREFERENCE
  )
  const [appLanguage, setAppLanguageState] = useState<AppLanguage>("en")
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFS
  )
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])
  const [paymentSettings, setPaymentSettings] = useState<PaymentAndChargeSettings>(
    DEFAULT_PAYMENT_CHARGE_SETTINGS
  )
  const [customerAuthSettings, setCustomerAuthSettings] =
    useState<CustomerAuthSettings>(DEFAULT_CUSTOMER_AUTH_SETTINGS)
  const [authSettingsLoaded, setAuthSettingsLoaded] = useState(false)
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [orderIds, setOrderIds] = useState<string[]>([])
  const [orders, setOrders] = useState<ServerOrderRecord[]>([])
  const [walletBalance, setWalletBalance] = useState<number>(0)
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([])
  const [supabaseVerified, setSupabaseVerified] = useState(false)
  const [supabaseSyncError, setSupabaseSyncError] = useState<string | null>(null)
  const [feedbackToast, setFeedbackToast] = useState<FeedbackToast | null>(null)
  const [supabaseAuthChecked, setSupabaseAuthChecked] = useState(false)
  const [firebaseAuthChecked, setFirebaseAuthChecked] = useState(
    () => !isFirebaseAuthConfigured()
  )
  const [hydrated, setHydrated] = useState(false)
  const feedbackToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSyncedProfileKeyRef = useRef<string>("")
  const clearAddressesRef = useRef<boolean>(false)
  const pendingExplicitSyncRef = useRef<boolean>(false)
  const lastVerifiedAtRef = useRef<number>(0)
  const didInitialVerifyRef = useRef<boolean>(false)
  const profileRef = useRef<UserProfile>(DEFAULT_PROFILE)
  const authSessionRef = useRef<AuthSession | null>(null)
  const savedAddressesRef = useRef<SavedAddress[]>([])
  const syncProfilePayloadRef = useRef<
    (
      targetProfile: UserProfile,
      targetSession: AuthSession | null,
      options?: {
        force?: boolean
        savedAddressesOverride?: SavedAddress[]
        clearAddressesOverride?: boolean
      }
    ) => Promise<{ ok: boolean; error?: string }>
  >(async () => ({ ok: true }))
  profileRef.current = profile
  authSessionRef.current = authSession
  savedAddressesRef.current = savedAddresses

  const dismissFeedbackToast = useCallback(() => {
    if (feedbackToastTimerRef.current) {
      clearTimeout(feedbackToastTimerRef.current)
      feedbackToastTimerRef.current = null
    }
    setFeedbackToast(null)
  }, [])

  const showFeedbackToast = useCallback(
    (type: "success" | "error", message: string) => {
      if (feedbackToastTimerRef.current) {
        clearTimeout(feedbackToastTimerRef.current)
      }
      setFeedbackToast({ id: Date.now(), type, message })
      feedbackToastTimerRef.current = setTimeout(() => {
        setFeedbackToast(null)
        feedbackToastTimerRef.current = null
      }, 3600)
    },
    []
  )

  const markSupabaseSynced = useCallback(
    (verified: boolean, error?: string | null) => {
      if (verified) {
        lastVerifiedAtRef.current = Date.now()
        setSupabaseVerified(true)
        setSupabaseSyncError(null)
      } else {
        setSupabaseVerified(false)
        setSupabaseSyncError(error ?? null)
      }
    },
    []
  )

  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutItems, setCheckoutItems] = useState<CartItem[] | null>(null)
  const [latestPlacedOrder, setLatestPlacedOrder] =
    useState<ServerOrderRecord | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [messagesOpen, setMessagesOpen] = useState(false)

  const refreshPaymentSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/payment-charges", {
        cache: "no-store",
      })
      if (res.ok) {
        const json = await res.json()
        if (json?.data) {
          setPaymentSettings(json.data)
        }
      }
    } catch {
      // fallback to defaults
    }
  }, [])

  const refreshCustomerAuthSettings = useCallback(async () => {
    try {
      const loaded = await fetchSupabaseCustomerAuthSettings(
        DEFAULT_CUSTOMER_AUTH_SETTINGS
      )
      setCustomerAuthSettings(loaded)
    } catch {
      // keep existing or default settings
    } finally {
      setAuthSettingsLoaded(true)
    }
  }, [])

  const refreshOrders = useCallback(async () => {
    if (!authSessionRef.current?.isAuthenticated) {
      setOrders([])
      return
    }
    const res = await fetchMyOrdersFromServer()
    if (res.ok) {
      setOrders(res.orders as ServerOrderRecord[])
    }
  }, [])

  const refreshWallet = useCallback(async () => {
    if (!authSessionRef.current?.isAuthenticated) {
      setWalletBalance(0)
      setWalletTransactions([])
      return
    }
    const uid = (profile.uid || authSession?.uid || "").trim()
    const email = (profile.email || authSession?.email || "").trim()
    const phone = (profile.phone || authSession?.phone || "").trim()
    if (!uid && !email && !phone) return

    try {
      const qs = new URLSearchParams()
      if (uid) qs.set("uid", uid)
      if (email) qs.set("email", email)
      if (phone) qs.set("phone", phone)
      const res = await fetch(`/api/wallet?${qs.toString()}`, {
        cache: "no-store",
      })
      if (res.ok) {
        const json = await res.json()
        setWalletBalance(Math.max(0, Math.round(Number(json?.balance || 0))))
        setWalletTransactions(
          Array.isArray(json?.transactions) ? json.transactions : []
        )
      }
    } catch {
      // keep existing wallet state if offline
    }
  }, [
    profile.uid,
    profile.email,
    profile.phone,
    authSession?.uid,
    authSession?.email,
    authSession?.phone,
  ])

  const resetAccountStateToGuest = useCallback((previousUid?: string | null) => {
    clearScopedUserStorage(previousUid)
    clearLegacyLocalStorage()
    lastSyncedProfileKeyRef.current = ""
    clearAddressesRef.current = false
    pendingExplicitSyncRef.current = false
    didInitialVerifyRef.current = false
    authSessionRef.current = null
    profileRef.current = DEFAULT_PROFILE
    savedAddressesRef.current = []
    setSupabaseVerified(false)
    setSupabaseSyncError(null)
    setAuthSession(null)
    setProfile(DEFAULT_PROFILE)
    setCart([])
    setCouponCode("")
    setWishlist([])
    setOrderIds([])
    setOrders([])
    setSavedAddresses([])
    setWalletBalance(0)
    setWalletTransactions([])
    setGarmentSizes(DEFAULT_GARMENT_SIZES)
    setRefundPreference(DEFAULT_REFUND_PREFERENCE)
    setNotificationPrefs(DEFAULT_NOTIFICATION_PREFS)
    setAppLanguageState("en")
    setCheckoutItems(null)
    setLatestPlacedOrder(null)
  }, [])

  useEffect(() => {
    if (!hydrated || !authSession?.isAuthenticated) return
    void refreshWallet()
    void refreshOrders()
  }, [hydrated, authSession?.isAuthenticated, refreshWallet, refreshOrders])

  useEffect(() => {
    // Wipe any legacy unscoped guest/previous-user localStorage data immediately
    clearLegacyLocalStorage()
    refreshPaymentSettings()
    void refreshCustomerAuthSettings()
    const timer = setTimeout(() => {
      setHydrated(true)
    }, 1500)
    return () => clearTimeout(timer)
  }, [refreshPaymentSettings, refreshCustomerAuthSettings])

  useEffect(() => {
    if (supabaseAuthChecked && firebaseAuthChecked) {
      setHydrated(true)
    }
  }, [supabaseAuthChecked, firebaseAuthChecked])

  useEffect(() => {
    if (!hydrated) return
    if (!authSession?.isAuthenticated || !authSession.uid) return
    writeScopedUserStorage(authSession.uid, "cart", cart)
  }, [cart, hydrated, authSession?.isAuthenticated, authSession?.uid])

  useEffect(() => {
    if (!hydrated) return
    if (!authSession?.isAuthenticated || !authSession.uid) return
    writeScopedUserStorage(authSession.uid, "wishlist", wishlist)
  }, [wishlist, hydrated, authSession?.isAuthenticated, authSession?.uid])

  const syncProfilePayload = useCallback(
    async (
      targetProfile: UserProfile,
      targetSession: AuthSession | null,
      options?: {
        force?: boolean
        savedAddressesOverride?: SavedAddress[]
        clearAddressesOverride?: boolean
      }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!targetSession?.isAuthenticated) {
        return { ok: true }
      }

      const effectiveSavedAddresses =
        options?.savedAddressesOverride ?? savedAddresses
      const allowClearAddresses =
        options?.clearAddressesOverride ?? clearAddressesRef.current

      const cleanName = (targetProfile.name || targetSession.name || "").trim()
      const cleanPhone = (targetProfile.phone || targetSession.phone || "").trim()
      const cleanEmail = (targetProfile.email || targetSession.email || "").trim()
      const cleanUid = (targetProfile.uid || targetSession.uid || "").trim()
      const cleanPhoto = (targetProfile.photoUrl || targetSession.photoUrl || "").trim()
      const cleanProvider =
        targetProfile.authProvider && targetProfile.authProvider !== "guest"
          ? targetProfile.authProvider
          : targetSession.provider
      const cleanAddress = (targetProfile.address || "").trim()

      if (
        !cleanUid &&
        !cleanPhone &&
        !cleanEmail &&
        (!cleanName || cleanName === "Guest User")
      ) {
        return { ok: false, error: "Profile identity is required to save." }
      }

      const fingerprint = JSON.stringify({
        uid: cleanUid,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        photoUrl: cleanPhoto,
        authProvider: cleanProvider,
        address: cleanAddress,
        structuredAddress: targetProfile.structuredAddress ?? null,
        savedAddresses: effectiveSavedAddresses,
        garmentSizes,
        refundPreference,
        appLanguage,
        notificationPrefs,
      })

      if (!options?.force && lastSyncedProfileKeyRef.current === fingerprint) {
        return { ok: true }
      }
      lastSyncedProfileKeyRef.current = fingerprint
      setSupabaseSyncError(null)

      const payload = {
        uid: cleanUid || undefined,
        name: cleanName || "Kherwal Member",
        phone: cleanPhone,
        email: cleanEmail || undefined,
        photoUrl: cleanPhoto || undefined,
        authProvider: cleanProvider,
        address: cleanAddress,
        structuredAddress: targetProfile.structuredAddress,
        savedAddresses: effectiveSavedAddresses,
        clearAddresses: allowClearAddresses,
        garmentSizes,
        refundPreference,
        appLanguage,
        notificationPrefs,
      }

      const digits = cleanPhone.replace(/\D/g, "")
      const phone10 = digits.length >= 10 ? digits.slice(-10) : digits
      const customerKey =
        phone10 ||
        cleanUid ||
        (cleanEmail
          ? cleanEmail.toLowerCase().replace(/[.#$\[\]/]/g, "_").slice(0, 120)
          : "") ||
        cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "_")

      let apiOk = false
      let apiSbOk = false
      let sbOk = false
      let lastError: string | undefined

      try {
        const res = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        if (!res.ok) {
          const errBody = await res.text().catch(() => "")
          lastError = `Failed to save profile (HTTP ${res.status})`
          console.error(
            `[ProfileSync] POST /api/customers failed (HTTP ${res.status}):`,
            errBody
          )
        } else {
          apiOk = true
          const json = await res.json().catch(() => null)
          if (json?.supabaseOk === true) {
            apiSbOk = true
          } else if (json?.supabaseError) {
            lastError = String(json.supabaseError)
          }
        }
      } catch (err) {
        lastError = "Network error while saving profile."
        console.error("[ProfileSync] Network error calling /api/customers:", err)
      }

      try {
        const sbRes = await upsertSupabaseCustomer({
          phone_or_key: customerKey,
          uid: cleanUid || null,
          name: payload.name,
          phone: phone10 || cleanPhone,
          email: cleanEmail ? cleanEmail.toLowerCase() : null,
          photo_url: cleanPhoto || null,
          auth_provider: cleanProvider,
          address: cleanAddress,
          structured_address: targetProfile.structuredAddress ?? null,
          ...(effectiveSavedAddresses.length > 0 || allowClearAddresses
            ? { saved_addresses: effectiveSavedAddresses }
            : {}),
          garment_sizes: garmentSizes,
          refund_preference: refundPreference,
          app_language: appLanguage,
          notification_prefs: notificationPrefs,
        })
        if (!sbRes.ok) {
          lastError = sbRes.error || lastError
          console.error(
            "[ProfileSync] Direct Supabase online_customers upsert failed:",
            sbRes.error
          )
        } else if (sbRes.fullSynced !== false && sbRes.data) {
          sbOk = true
        } else if (sbRes.error) {
          lastError = sbRes.error
          console.error(
            "[ProfileSync] Supabase extended online_customers sync failed:",
            sbRes.error
          )
        }
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : "Supabase sync exception."
        lastError = lastError || errMsg
        console.error(
          "[ProfileSync] Exception during Supabase online_customers upsert:",
          err
        )
      }

      if (lastSyncedProfileKeyRef.current === fingerprint) {
        if (sbOk || apiSbOk) {
          clearAddressesRef.current = false
          markSupabaseSynced(true)
          return { ok: true }
        }
        const finalError =
          lastError || "Could not save profile to Supabase database."
        markSupabaseSynced(false, finalError)
        lastSyncedProfileKeyRef.current = ""
        return {
          ok: false,
          error: finalError,
        }
      }

      return { ok: sbOk || apiSbOk, error: lastError }
    },
    [
      savedAddresses,
      garmentSizes,
      refundPreference,
      appLanguage,
      notificationPrefs,
      markSupabaseSynced,
    ]
  )
  syncProfilePayloadRef.current = syncProfilePayload

  useEffect(() => {
    if (!hydrated || !authSession?.isAuthenticated) {
      if (!authSession?.isAuthenticated) {
        lastSyncedProfileKeyRef.current = ""
        pendingExplicitSyncRef.current = false
      }
      return
    }

    // Never auto-upsert stale localStorage profile back to Supabase on mount/refresh.
    // Only sync when the user explicitly modifies their profile, addresses, or preferences.
    if (!pendingExplicitSyncRef.current) return
    pendingExplicitSyncRef.current = false

    void syncProfilePayload(profile, authSession)
  }, [
    hydrated,
    authSession,
    profile,
    syncProfilePayload,
  ])

  // On initial mount/hydration only, verify a restored local session against Supabase
  // online_customers without resurrecting a deleted customer row.
  useEffect(() => {
    if (!hydrated || !authSession?.isAuthenticated || didInitialVerifyRef.current) {
      return
    }
    didInitialVerifyRef.current = true
    let active = true
    void fetchSupabaseCustomerByIdentity({
      uid: profile.uid || authSession.uid,
      email: profile.email || authSession.email,
      phone: profile.phone || authSession.phone,
    }).then((remote) => {
      if (!active) return
      if (Date.now() - lastVerifiedAtRef.current < 4000) return
      setSupabaseVerified(Boolean(remote))
    })
    return () => {
      active = false
    }
  }, [
    hydrated,
    authSession?.isAuthenticated,
    authSession?.uid,
    authSession?.email,
    authSession?.phone,
    profile.uid,
    profile.email,
    profile.phone,
  ])

  const applySupabaseCustomerRecord = useCallback(
    (
      remote: Awaited<ReturnType<typeof fetchSupabaseCustomerByIdentity>>,
      fallbackAuth: {
        uid: string
        name: string
        phone: string
        email?: string
        photoUrl?: string
      }
    ) => {
      if (!remote) return
      const remoteName = remote.name?.trim()
      const validRemoteName =
        remoteName &&
        remoteName !== "Guest User" &&
        remoteName !== "Kherwal Member"
          ? remoteName
          : undefined

      const resolvedName = validRemoteName || fallbackAuth.name
      const resolvedPhone = remote.phone || fallbackAuth.phone || ""
      const resolvedEmail = remote.email || fallbackAuth.email || undefined
      const resolvedPhoto = remote.photo_url || fallbackAuth.photoUrl || undefined
      const nextAddresses = Array.isArray(remote.saved_addresses)
        ? remote.saved_addresses
        : []

      setProfile((prev) => ({
        ...prev,
        uid: fallbackAuth.uid,
        name: resolvedName || prev.name,
        phone: resolvedPhone,
        email: resolvedEmail,
        photoUrl: resolvedPhoto,
        address: remote.address || "",
        structuredAddress: remote.structured_address || undefined,
      }))
      setAuthSession((curr) =>
        curr?.isAuthenticated && curr.uid === fallbackAuth.uid
          ? {
              ...curr,
              name: resolvedName || curr.name,
              phone: resolvedPhone,
              email: resolvedEmail,
              photoUrl: resolvedPhoto,
            }
          : curr
      )
      savedAddressesRef.current = nextAddresses
      setSavedAddresses(nextAddresses)
      setGarmentSizes({
        ...DEFAULT_GARMENT_SIZES,
        ...(remote.garment_sizes || {}),
      })
      setRefundPreference({
        ...DEFAULT_REFUND_PREFERENCE,
        ...(remote.refund_preference || {}),
      })
      if (
        remote.app_language === "en" ||
        remote.app_language === "or" ||
        remote.app_language === "sat"
      ) {
        setAppLanguageState(remote.app_language)
      }
      if (remote.notification_prefs) {
        setNotificationPrefs({
          ...DEFAULT_NOTIFICATION_PREFS,
          ...remote.notification_prefs,
        })
      }
    },
    []
  )

  useEffect(() => {
    const unsubscribe = subscribeSupabaseAuth((session, event) => {
      const sbUser = extractSupabaseUserProfile(session?.user)
      if (!sbUser) {
        setSupabaseAuthChecked(true)
        if (event === "SIGNED_OUT") {
          resetAccountStateToGuest(authSessionRef.current?.uid)
        }
        return
      }

      const previousUid = authSessionRef.current?.uid
      if (previousUid && previousUid !== sbUser.uid) {
        resetAccountStateToGuest(previousUid)
      }

      let oauthPending = false
      try {
        oauthPending = sessionStorage.getItem("kb_oauth_pending") === "1"
        if (oauthPending) sessionStorage.removeItem("kb_oauth_pending")
      } catch {}

      const nextSession: AuthSession = {
        isAuthenticated: true,
        provider: "google",
        uid: sbUser.uid,
        name: sbUser.name,
        phone: sbUser.phone,
        email: sbUser.email,
        photoUrl: sbUser.photoUrl,
        signedInAt: new Date().toISOString(),
      }
      authSessionRef.current = nextSession
      setAuthSession(nextSession)
      setOnboardingSeen(true)

      setProfile({
        ...DEFAULT_PROFILE,
        uid: sbUser.uid,
        authProvider: "google",
        name: sbUser.name,
        phone: sbUser.phone,
        email: sbUser.email,
        photoUrl: sbUser.photoUrl,
      })

      setCart(readScopedUserStorage<CartItem[]>(sbUser.uid, "cart", []))
      setWishlist(readScopedUserStorage<Product[]>(sbUser.uid, "wishlist", []))

      // Hydrate profile, saved addresses, preferences & orders from Supabase
      void Promise.all([
        fetchSupabaseCustomerByIdentity({
          uid: sbUser.uid,
          email: sbUser.email,
          phone: sbUser.phone,
        }),
        fetchMyOrdersFromServer(),
      ]).then(([remote, ordersRes]) => {
        if (ordersRes.ok) {
          setOrders(ordersRes.orders as ServerOrderRecord[])
        }
        if (remote) {
          markSupabaseSynced(true)
          applySupabaseCustomerRecord(remote, sbUser)
        } else if (oauthPending || event === "SIGNED_IN") {
          const targetProfile: UserProfile = {
            ...DEFAULT_PROFILE,
            uid: sbUser.uid,
            authProvider: "google",
            name: sbUser.name,
            phone: sbUser.phone,
            email: sbUser.email,
            photoUrl: sbUser.photoUrl,
          }
          void syncProfilePayloadRef.current(targetProfile, nextSession, {
            force: true,
            savedAddressesOverride: [],
            clearAddressesOverride: true,
          })
        } else if (Date.now() - lastVerifiedAtRef.current >= 4000) {
          setSupabaseVerified(false)
        }
        setSupabaseAuthChecked(true)
      })
    })
    return () => unsubscribe()
  }, [applySupabaseCustomerRecord, markSupabaseSynced, resetAccountStateToGuest])

  useEffect(() => {
    const unsubscribe = subscribeStorefrontRealtime({
      onOrdersChange: () => {
        void refreshOrders()
      },
      onSettingsChange: () => {
        void refreshPaymentSettings()
      },
      onAuthSettingsChange: (nextAuthSettings) => {
        if (nextAuthSettings) {
          setCustomerAuthSettings(nextAuthSettings)
          setAuthSettingsLoaded(true)
          return
        }
        void refreshCustomerAuthSettings()
      },
      onProductsChange: () => {
        void fetch("/api/catalog?refresh=1", { cache: "no-store" })
          .then(() => {
            router.refresh()
            window.dispatchEvent(new CustomEvent("kb:catalog-updated"))
          })
          .catch(() => {})
      },
      onCategoriesChange: () => {
        void fetch("/api/catalog?refresh=1", { cache: "no-store" })
          .then(() => {
            router.refresh()
            window.dispatchEvent(new CustomEvent("kb:catalog-updated"))
          })
          .catch(() => {})
      },
    })
    return () => unsubscribe()
  }, [refreshOrders, refreshPaymentSettings, refreshCustomerAuthSettings, router])

  useEffect(() => {
    void initFirebaseAnalytics()
    const unsubscribe = subscribeFirebaseAuth((fbUser) => {
      if (!fbUser) {
        setFirebaseAuthChecked(true)
        return
      }
      const provider: "phone" | "google" = fbUser.email ? "google" : "phone"
      const nextName =
        fbUser.displayName?.trim() ||
        (fbUser.phoneNumber ? `Member ${fbUser.phoneNumber.slice(-4)}` : "Kherwal Member")
      const nextPhone = fbUser.phoneNumber || ""
      const nextEmail = fbUser.email || ""
      const nextPhoto = getFirebaseUserPhotoUrl(fbUser) || ""

      const previousUid = authSessionRef.current?.uid
      if (previousUid && previousUid !== fbUser.uid) {
        resetAccountStateToGuest(previousUid)
      }

      const nextSession: AuthSession = {
        isAuthenticated: true,
        provider,
        uid: fbUser.uid,
        name: nextName,
        phone: nextPhone,
        email: nextEmail || undefined,
        photoUrl: nextPhoto || undefined,
        signedInAt: new Date().toISOString(),
      }
      authSessionRef.current = nextSession
      setAuthSession(nextSession)
      setOnboardingSeen(true)
      setProfile({
        ...DEFAULT_PROFILE,
        uid: fbUser.uid,
        authProvider: provider,
        name: nextName,
        phone: nextPhone,
        email: nextEmail || undefined,
        photoUrl: nextPhoto || undefined,
      })

      setCart(readScopedUserStorage<CartItem[]>(fbUser.uid, "cart", []))
      setWishlist(readScopedUserStorage<Product[]>(fbUser.uid, "wishlist", []))

      // Hydrate saved addresses, preferences & orders from Supabase when signing in via Firebase
      void Promise.all([
        fetchSupabaseCustomerByIdentity({
          uid: fbUser.uid,
          email: nextEmail,
          phone: nextPhone,
        }),
        fetchMyOrdersFromServer(),
      ]).then(([remote, ordersRes]) => {
        if (ordersRes.ok) {
          setOrders(ordersRes.orders as ServerOrderRecord[])
        }
        if (remote) {
          markSupabaseSynced(true)
          applySupabaseCustomerRecord(remote, {
            uid: fbUser.uid,
            name: nextName,
            phone: nextPhone,
            email: nextEmail || undefined,
            photoUrl: nextPhoto || undefined,
          })
        } else if (Date.now() - lastVerifiedAtRef.current >= 4000) {
          setSupabaseVerified(false)
        }
        setFirebaseAuthChecked(true)
      })
    })
    return () => unsubscribe()
  }, [applySupabaseCustomerRecord, markSupabaseSynced, resetAccountStateToGuest])

  const buildProfileFromAddress = (
    base: UserProfile,
    addr: SavedAddress
  ): UserProfile => ({
    ...base,
    name: addr.recipientName || base.name,
    phone: addr.phone || base.phone,
    address: addr.formattedAddress,
    structuredAddress: { ...addr.structuredAddress },
  })

  const addSavedAddress = async (
    input: SaveAddressInput,
    options?: { skipSync?: boolean }
  ): Promise<{ ok: boolean; address?: SavedAddress; error?: string }> => {
    const currentAddresses = savedAddressesRef.current
    const formatted = formatStructuredAddress(input.structuredAddress)
    const shouldBeDefault = input.isDefault || currentAddresses.length === 0
    const newAddr: SavedAddress = {
      id: `addr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: String(input.label ?? "").trim() || "Home",
      recipientName: String(input.recipientName ?? "").trim(),
      phone: String(input.phone ?? "").trim(),
      structuredAddress: { ...input.structuredAddress },
      formattedAddress: formatted,
      isDefault: shouldBeDefault,
      createdAt: new Date().toISOString(),
    }

    const baseList = shouldBeDefault
      ? currentAddresses.map((a) => ({ ...a, isDefault: false }))
      : currentAddresses
    const nextAddresses = [newAddr, ...baseList]
    const nextProfile = shouldBeDefault
      ? buildProfileFromAddress(profileRef.current, newAddr)
      : profileRef.current

    if (authSessionRef.current?.isAuthenticated && !options?.skipSync) {
      const syncRes = await syncProfilePayload(nextProfile, authSessionRef.current, {
        force: true,
        savedAddressesOverride: nextAddresses,
        clearAddressesOverride: false,
      })
      if (!syncRes.ok) {
        return {
          ok: false,
          error:
            syncRes.error ||
            "Could not save address to database. Please try again.",
        }
      }
    }

    clearAddressesRef.current = false
    pendingExplicitSyncRef.current = false
    savedAddressesRef.current = nextAddresses
    setSavedAddresses(nextAddresses)
    if (shouldBeDefault) {
      profileRef.current = nextProfile
      setProfile(nextProfile)
    }

    return { ok: true, address: newAddr }
  }

  const updateSavedAddress = async (
    id: string,
    input: Partial<SaveAddressInput>
  ): Promise<{ ok: boolean; error?: string }> => {
    const currentAddresses = savedAddressesRef.current
    let updatedAddresses = currentAddresses.map((address) => {
      if (address.id !== id) {
        return input.isDefault ? { ...address, isDefault: false } : address
      }

      const nextStructured = input.structuredAddress
        ? { ...input.structuredAddress }
        : address.structuredAddress
      return {
        ...address,
        label:
          input.label !== undefined
            ? String(input.label ?? "").trim() || address.label
            : address.label,
        recipientName:
          input.recipientName !== undefined
            ? String(input.recipientName ?? "").trim()
            : address.recipientName,
        phone:
          input.phone !== undefined
            ? String(input.phone ?? "").trim()
            : address.phone,
        structuredAddress: nextStructured,
        formattedAddress: formatStructuredAddress(nextStructured),
        isDefault:
          input.isDefault !== undefined ? input.isDefault : address.isDefault,
      }
    })

    if (
      updatedAddresses.length > 0 &&
      !updatedAddresses.some((address) => address.isDefault)
    ) {
      updatedAddresses = updatedAddresses.map((address, index) => ({
        ...address,
        isDefault: index === 0,
      }))
    }

    const selectedAddress = updatedAddresses.find((address) => address.isDefault)
    const nextProfile = selectedAddress
      ? buildProfileFromAddress(profileRef.current, selectedAddress)
      : profileRef.current

    if (authSessionRef.current?.isAuthenticated) {
      const syncRes = await syncProfilePayload(nextProfile, authSessionRef.current, {
        force: true,
        savedAddressesOverride: updatedAddresses,
        clearAddressesOverride: false,
      })
      if (!syncRes.ok) {
        return {
          ok: false,
          error:
            syncRes.error ||
            "Could not update address in database. Please try again.",
        }
      }
    }

    clearAddressesRef.current = false
    pendingExplicitSyncRef.current = false
    savedAddressesRef.current = updatedAddresses
    setSavedAddresses(updatedAddresses)
    if (selectedAddress) {
      profileRef.current = nextProfile
      setProfile(nextProfile)
    }
    return { ok: true }
  }

  const deleteSavedAddress = async (
    id: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const currentAddresses = savedAddressesRef.current
    const filtered = currentAddresses.filter((a) => a.id !== id)
    let nextProfile = profileRef.current

    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0] = { ...filtered[0], isDefault: true }
      nextProfile = buildProfileFromAddress(profileRef.current, filtered[0])
    } else if (filtered.length === 0) {
      nextProfile = {
        ...profileRef.current,
        address: "",
        structuredAddress: undefined,
      }
    } else {
      const activeDefault = filtered.find((a) => a.isDefault)
      if (activeDefault) {
        nextProfile = buildProfileFromAddress(profileRef.current, activeDefault)
      }
    }

    if (authSessionRef.current?.isAuthenticated) {
      const syncRes = await syncProfilePayload(nextProfile, authSessionRef.current, {
        force: true,
        savedAddressesOverride: filtered,
        clearAddressesOverride: filtered.length === 0,
      })
      if (!syncRes.ok) {
        showFeedbackToast(
          "error",
          syncRes.error || "Could not delete address from database."
        )
        return {
          ok: false,
          error: syncRes.error || "Could not delete address from database.",
        }
      }
    }

    clearAddressesRef.current = filtered.length === 0
    pendingExplicitSyncRef.current = false
    savedAddressesRef.current = filtered
    profileRef.current = nextProfile
    setSavedAddresses(filtered)
    setProfile(nextProfile)
    return { ok: true }
  }

  const setDefaultAddress = async (
    id: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const updatedAddresses = savedAddressesRef.current.map((address) => ({
      ...address,
      isDefault: address.id === id,
    }))
    const selectedAddress = updatedAddresses.find((address) => address.isDefault)
    const nextProfile = selectedAddress
      ? buildProfileFromAddress(profileRef.current, selectedAddress)
      : profileRef.current

    if (authSessionRef.current?.isAuthenticated) {
      const syncRes = await syncProfilePayload(nextProfile, authSessionRef.current, {
        force: true,
        savedAddressesOverride: updatedAddresses,
        clearAddressesOverride: false,
      })
      if (!syncRes.ok) {
        showFeedbackToast(
          "error",
          syncRes.error || "Could not update default address in database."
        )
        return {
          ok: false,
          error:
            syncRes.error || "Could not update default address in database.",
        }
      }
    }

    clearAddressesRef.current = false
    pendingExplicitSyncRef.current = false
    savedAddressesRef.current = updatedAddresses
    setSavedAddresses(updatedAddresses)
    if (selectedAddress) {
      profileRef.current = nextProfile
      setProfile(nextProfile)
    }
    return { ok: true }
  }

  const addToCart = (product: Product, qty = 1) => {
    if (!authSessionRef.current?.isAuthenticated) return
    setCart((prev) => {
      const existing = prev.find((i) => i.slug === product.slug)
      if (existing) {
        return prev.map((i) =>
          i.slug === product.slug ? { ...i, qty: i.qty + qty } : i
        )
      }
      return [
        ...prev,
        {
          slug: product.slug,
          name: product.name,
          price: product.price,
          sellingPrice: product.sellingPrice,
          image: product.image,
          qty,
          category: product.category,
        },
      ]
    })
  }

  const removeFromCart = (slug: string) => {
    if (!authSessionRef.current?.isAuthenticated) return
    setCart((prev) => prev.filter((i) => i.slug !== slug))
  }

  const updateQty = (slug: string, qty: number) => {
    if (!authSessionRef.current?.isAuthenticated) return
    if (qty <= 0) {
      removeFromCart(slug)
      return
    }
    setCart((prev) =>
      prev.map((i) => (i.slug === slug ? { ...i, qty } : i))
    )
  }

  const clearCart = () => setCart([])

  const toggleWishlist = (product: Product) => {
    if (!authSessionRef.current?.isAuthenticated) return
    setWishlist((prev) => {
      const exists = prev.some((p) => p.slug === product.slug)
      if (exists) return prev.filter((p) => p.slug !== product.slug)
      return [product, ...prev]
    })
  }

  const isWishlisted = (slug: string) =>
    Boolean(authSession?.isAuthenticated) &&
    wishlist.some((p) => p.slug === slug)

  const updateProfile = async (
    next: Partial<UserProfile>
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSessionRef.current?.isAuthenticated) {
      return { ok: false, error: "Authentication required." }
    }
    const updated = { ...profile, ...next }
    setProfile(updated)
    const nextSession: AuthSession = {
      ...authSessionRef.current,
      name: updated.name,
      phone: updated.phone,
      email: updated.email,
    }
    setAuthSession(nextSession)
    return syncProfilePayload(updated, nextSession, { force: true })
  }

  const syncProfileNow = useCallback(async () => {
    const activeSession = authSessionRef.current
    const activeProfile = profileRef.current
    if (!activeSession?.isAuthenticated) return { ok: true }
    return syncProfilePayload(activeProfile, activeSession, { force: true })
  }, [syncProfilePayload])

  const signInAccount = (input: {
    provider: "phone" | "google"
    uid?: string
    name: string
    phone?: string
    email?: string
    photoUrl?: string
    skipAutoSync?: boolean
  }) => {
    const cleanName = input.name.trim() || "Kherwal Member"
    const cleanPhone = (input.phone || "").trim()
    const cleanEmail = (input.email || "").trim()
    const cleanPhoto = (input.photoUrl || "").trim()
    const nextSession: AuthSession = {
      isAuthenticated: true,
      provider: input.provider,
      uid: input.uid,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail || undefined,
      photoUrl: cleanPhoto || undefined,
      signedInAt: new Date().toISOString(),
    }
    const nextProfile: UserProfile = {
      ...profileRef.current,
      uid: input.uid ?? profileRef.current.uid,
      authProvider: input.provider,
      name: cleanName,
      phone: cleanPhone || profileRef.current.phone,
      email: cleanEmail || profileRef.current.email,
      photoUrl: cleanPhoto || profileRef.current.photoUrl,
    }
    const previousUid = authSessionRef.current?.uid
    if (previousUid && input.uid && previousUid !== input.uid) {
      resetAccountStateToGuest(previousUid)
    }
    authSessionRef.current = nextSession
    profileRef.current = nextProfile
    if (!input.skipAutoSync) {
      pendingExplicitSyncRef.current = true
    }
    setAuthSession(nextSession)
    setOnboardingSeen(true)
    setProfile(nextProfile)
  }

  const markOnboardingSeen = useCallback(() => {
    setOnboardingSeen(true)
  }, [])

  const requireProfileForAction = useCallback(
    (reason: string, action: () => void) => {
      if (authSession?.isAuthenticated) {
        action()
        return
      }
      setProfileGateReason(reason)
      setPendingAction(() => action)
      setProfileGateOpen(true)
    },
    [authSession?.isAuthenticated]
  )

  const closeProfileGate = useCallback(() => {
    setProfileGateOpen(false)
    setProfileGateReason(null)
    setPendingAction(null)
  }, [])

  const completeProfileGate = useCallback(() => {
    const actionToRun = pendingAction
    setProfileGateOpen(false)
    setProfileGateReason(null)
    setPendingAction(null)
    if (actionToRun) {
      setTimeout(() => {
        actionToRun()
      }, 0)
    }
  }, [pendingAction])

  const signOutAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    const previousUid = authSessionRef.current?.uid
    if (authSessionRef.current?.isAuthenticated) {
      const hasToken = Boolean(
        (await getSupabaseAccessToken()) || (await getFirebaseIdToken())
      )
      if (hasToken) {
        const dbRes = await clearCustomerAddressesInDb()
        if (!dbRes.ok) {
          return {
            ok: false,
            error:
              dbRes.error ||
              "Could not remove saved addresses from database during logout.",
          }
        }
      }
    }
    await Promise.all([signOutFirebaseAuth(), signOutSupabaseAuth()])
    resetAccountStateToGuest(previousUid)
    return { ok: true }
  }

  const deleteAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    const previousUid = authSessionRef.current?.uid
    const dbRes = await deleteCustomerAccountInDb()
    if (!dbRes.ok) {
      return {
        ok: false,
        error:
          dbRes.error ||
          "Could not permanently delete your account from database.",
      }
    }
    await Promise.all([signOutFirebaseAuth(), signOutSupabaseAuth()])
    resetAccountStateToGuest(previousUid)
    return { ok: true }
  }

  const clearGuestData = () => {
    resetAccountStateToGuest(authSessionRef.current?.uid)
  }

  const updateGarmentSizes = (next: Partial<GarmentSizes>) => {
    pendingExplicitSyncRef.current = Boolean(authSession?.isAuthenticated)
    setGarmentSizes((prev) => ({ ...prev, ...next }))
  }

  const updateRefundPreference = (next: Partial<RefundPreference>) => {
    pendingExplicitSyncRef.current = Boolean(authSession?.isAuthenticated)
    setRefundPreference((prev) => ({ ...prev, ...next }))
  }

  const setAppLanguage = (lang: AppLanguage) => {
    pendingExplicitSyncRef.current = Boolean(authSession?.isAuthenticated)
    setAppLanguageState(lang)
  }

  const updateNotificationPrefs = (next: Partial<NotificationPreferences>) => {
    pendingExplicitSyncRef.current = Boolean(authSession?.isAuthenticated)
    setNotificationPrefs((prev) => ({ ...prev, ...next }))
  }

  const recordCustomerOrder = (order: ServerOrderRecord) => {
    if (!authSessionRef.current?.isAuthenticated) return
    setOrderIds((prev) =>
      prev.includes(order.orderId) ? prev : [order.orderId, ...prev]
    )
    setOrders((prev) => {
      const idx = prev.findIndex((o) => o.orderId === order.orderId)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = order
        return copy
      }
      return [order, ...prev]
    })

    if (order.orderStatus === "CONFIRMED") {
      const orderedSlugs = new Set(order.items.map((i) => i.slug))
      setCart((prev) => prev.filter((i) => !orderedSlugs.has(i.slug)))
      setProfile((prev) => ({
        ...prev,
        name: order.customer.name || prev.name,
        phone: order.customer.phone || prev.phone,
        address: order.customer.address || prev.address,
        structuredAddress: order.customer.structuredAddress
          ? { ...order.customer.structuredAddress }
          : prev.structuredAddress,
      }))
      setLatestPlacedOrder(order)
    }
  }

  const isAuthenticated = Boolean(authSession?.isAuthenticated)
  const visibleCart = isAuthenticated ? cart : []
  const visibleWishlist = isAuthenticated ? wishlist : []
  const visibleSavedAddresses = isAuthenticated ? savedAddresses : []
  const visibleOrders = isAuthenticated ? orders : []
  const cartCount = visibleCart.reduce((sum, item) => sum + item.qty, 0)
  const cartTotal = visibleCart.reduce(
    (sum, item) => sum + (item.sellingPrice ?? item.price) * item.qty,
    0
  )

  return (
    <AppContext.Provider
      value={{
        cart: visibleCart,
        cartCount,
        cartTotal,
        addToCart,
        removeFromCart,
        updateQty,
        clearCart,
        couponCode: isAuthenticated ? couponCode : "",
        setCouponCode,
        wishlist: visibleWishlist,
        toggleWishlist,
        isWishlisted,
        profile: isAuthenticated ? profile : DEFAULT_PROFILE,
        updateProfile,
        syncProfileNow,
        authSession,
        isAuthenticated,
        supabaseVerified,
        supabaseSyncError,
        markSupabaseSynced,
        hydrated,
        onboardingSeen,
        markOnboardingSeen,
        profileGateOpen,
        profileGateReason,
        requireProfileForAction,
        closeProfileGate,
        completeProfileGate,
        signInAccount,
        signOutAccount,
        deleteAccount,
        clearGuestData,
        garmentSizes,
        updateGarmentSizes,
        refundPreference,
        updateRefundPreference,
        appLanguage,
        setAppLanguage,
        notificationPrefs,
        updateNotificationPrefs,
        savedAddresses: visibleSavedAddresses,
        addSavedAddress,
        updateSavedAddress,
        deleteSavedAddress,
        setDefaultAddress,
        feedbackToast,
        showFeedbackToast,
        dismissFeedbackToast,
        paymentSettings,
        refreshPaymentSettings,
        customerAuthSettings,
        authSettingsLoaded,
        refreshCustomerAuthSettings,
        authDialogOpen,
        setAuthDialogOpen,
        orders: visibleOrders,
        recordCustomerOrder,
        refreshOrders,
        walletBalance: isAuthenticated ? walletBalance : 0,
        walletTransactions: isAuthenticated ? walletTransactions : [],
        refreshWallet,
        cartOpen,
        setCartOpen,
        checkoutItems,
        setCheckoutItems,
        latestPlacedOrder,
        setLatestPlacedOrder,
        notificationsOpen,
        setNotificationsOpen,
        messagesOpen,
        setMessagesOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider")
  }
  return ctx
}
