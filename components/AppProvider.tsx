"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"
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
import type { ServerOrderRecord } from "@/lib/server/commerceStore"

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
  address: string
  structuredAddress?: StructuredAddress
  isMember: boolean
}

type SaveAddressInput = {
  label: string
  recipientName: string
  phone: string
  structuredAddress: StructuredAddress
  isDefault?: boolean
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
  updateProfile: (next: Partial<UserProfile>) => void
  savedAddresses: SavedAddress[]
  addSavedAddress: (input: SaveAddressInput) => SavedAddress
  updateSavedAddress: (id: string, input: Partial<SaveAddressInput>) => void
  deleteSavedAddress: (id: string) => void
  setDefaultAddress: (id: string) => void
  paymentSettings: PaymentAndChargeSettings
  refreshPaymentSettings: () => Promise<void>
  orders: ServerOrderRecord[]
  recordCustomerOrder: (order: ServerOrderRecord) => void
  refreshOrders: () => Promise<void>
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
  name: "Kherwal Guest",
  phone: "",
  address: "Bahanada, Khunta, Mayurbhanj",
  isMember: true,
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [couponCode, setCouponCode] = useState<string>("")
  const [wishlist, setWishlist] = useState<Product[]>([])
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])
  const [paymentSettings, setPaymentSettings] = useState<PaymentAndChargeSettings>(
    DEFAULT_PAYMENT_CHARGE_SETTINGS
  )
  const [orderIds, setOrderIds] = useState<string[]>([])
  const [orders, setOrders] = useState<ServerOrderRecord[]>([])
  const [hydrated, setHydrated] = useState(false)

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

  const fetchOrdersByIds = useCallback(async (ids: string[]) => {
    if (!ids.length) {
      setOrders([])
      return
    }
    try {
      const res = await fetch(
        `/api/orders?ids=${encodeURIComponent(ids.join(","))}`,
        { cache: "no-store" }
      )
      if (res.ok) {
        const json = await res.json()
        if (Array.isArray(json?.orders)) {
          setOrders(json.orders)
        }
      }
    } catch {
      // keep existing state if offline
    }
  }, [])

  const refreshOrders = useCallback(async () => {
    await fetchOrdersByIds(orderIds)
  }, [fetchOrdersByIds, orderIds])

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("kb_cart")
      const savedCoupon = localStorage.getItem("kb_coupon")
      const savedWishlist = localStorage.getItem("kb_wishlist")
      const savedProfileRaw = localStorage.getItem("kb_profile")
      const savedAddressesRaw = localStorage.getItem("kb_addresses")
      const savedOrderIdsRaw = localStorage.getItem("kb_order_ids")

      if (savedCart) setCart(JSON.parse(savedCart))
      if (savedCoupon) setCouponCode(savedCoupon)
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist))

      let loadedProfile = DEFAULT_PROFILE
      if (savedProfileRaw) {
        loadedProfile = { ...DEFAULT_PROFILE, ...JSON.parse(savedProfileRaw) }
        setProfile(loadedProfile)
      }

      if (savedAddressesRaw) {
        const parsedAddrs = JSON.parse(savedAddressesRaw)
        if (Array.isArray(parsedAddrs)) {
          setSavedAddresses(parsedAddrs)
        }
      } else if (loadedProfile.structuredAddress?.countryId) {
        const migrated: SavedAddress = {
          id: `addr-${Date.now()}`,
          label: "Home",
          recipientName:
            loadedProfile.name === "Kherwal Guest" ? "" : loadedProfile.name,
          phone: loadedProfile.phone || "",
          structuredAddress: loadedProfile.structuredAddress,
          formattedAddress:
            loadedProfile.address ||
            formatStructuredAddress(loadedProfile.structuredAddress),
          isDefault: true,
          createdAt: new Date().toISOString(),
        }
        setSavedAddresses([migrated])
      }

      if (savedOrderIdsRaw) {
        const parsedIds = JSON.parse(savedOrderIdsRaw)
        if (Array.isArray(parsedIds)) {
          setOrderIds(parsedIds)
          fetchOrdersByIds(parsedIds)
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true)
    }

    refreshPaymentSettings()
  }, [fetchOrdersByIds, refreshPaymentSettings])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem("kb_cart", JSON.stringify(cart))
    } catch {}
  }, [cart, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem("kb_coupon", couponCode)
    } catch {}
  }, [couponCode, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem("kb_wishlist", JSON.stringify(wishlist))
    } catch {}
  }, [wishlist, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem("kb_profile", JSON.stringify(profile))
    } catch {}
  }, [profile, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem("kb_addresses", JSON.stringify(savedAddresses))
    } catch {}
  }, [savedAddresses, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem("kb_order_ids", JSON.stringify(orderIds))
    } catch {}
  }, [orderIds, hydrated])

  const syncProfileFromAddress = (addr: SavedAddress) => {
    setProfile((prev) => ({
      ...prev,
      name: addr.recipientName || prev.name,
      phone: addr.phone || prev.phone,
      address: addr.formattedAddress,
      structuredAddress: { ...addr.structuredAddress },
    }))
  }

  const addSavedAddress = (input: SaveAddressInput): SavedAddress => {
    const formatted = formatStructuredAddress(input.structuredAddress)
    const shouldBeDefault = input.isDefault || savedAddresses.length === 0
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

    setSavedAddresses((prev) => {
      const base = shouldBeDefault
        ? prev.map((a) => ({ ...a, isDefault: false }))
        : prev
      return [newAddr, ...base]
    })

    if (shouldBeDefault) {
      syncProfileFromAddress(newAddr)
    }

    return newAddr
  }

  const updateSavedAddress = (id: string, input: Partial<SaveAddressInput>) => {
    let updatedAddresses = savedAddresses.map((address) => {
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

    setSavedAddresses(updatedAddresses)
    const selectedAddress = updatedAddresses.find((address) => address.isDefault)
    if (selectedAddress) syncProfileFromAddress(selectedAddress)
  }

  const deleteSavedAddress = (id: string) => {
    setSavedAddresses((prev) => {
      const filtered = prev.filter((a) => a.id !== id)
      if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
        filtered[0] = { ...filtered[0], isDefault: true }
        syncProfileFromAddress(filtered[0])
      }
      return filtered
    })
  }

  const setDefaultAddress = (id: string) => {
    const updatedAddresses = savedAddresses.map((address) => ({
      ...address,
      isDefault: address.id === id,
    }))
    setSavedAddresses(updatedAddresses)
    const selectedAddress = updatedAddresses.find((address) => address.isDefault)
    if (selectedAddress) syncProfileFromAddress(selectedAddress)
  }

  const addToCart = (product: Product, qty = 1) => {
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
    setCart((prev) => prev.filter((i) => i.slug !== slug))
  }

  const updateQty = (slug: string, qty: number) => {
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
    setWishlist((prev) => {
      const exists = prev.some((p) => p.slug === product.slug)
      if (exists) return prev.filter((p) => p.slug !== product.slug)
      return [product, ...prev]
    })
  }

  const isWishlisted = (slug: string) =>
    wishlist.some((p) => p.slug === slug)

  const updateProfile = (next: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...next }))
  }

  const recordCustomerOrder = (order: ServerOrderRecord) => {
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

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0)
  const cartTotal = cart.reduce(
    (sum, item) => sum + (item.sellingPrice ?? item.price) * item.qty,
    0
  )

  return (
    <AppContext.Provider
      value={{
        cart,
        cartCount,
        cartTotal,
        addToCart,
        removeFromCart,
        updateQty,
        clearCart,
        couponCode,
        setCouponCode,
        wishlist,
        toggleWishlist,
        isWishlisted,
        profile,
        updateProfile,
        savedAddresses,
        addSavedAddress,
        updateSavedAddress,
        deleteSavedAddress,
        setDefaultAddress,
        paymentSettings,
        refreshPaymentSettings,
        orders,
        recordCustomerOrder,
        refreshOrders,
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
