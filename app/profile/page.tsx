"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ChevronRight,
  PackageCheck,
  PackageSearch,
  Ruler,
  TicketPercent,
  Plus,
  Pencil,
  Trash2,
  Check,
  LogIn,
  ShieldCheck,
  Bell,
  Languages,
  Landmark,
  Phone,
  Mail,
  Wallet,
} from "lucide-react"
import { useApp } from "@/components/AppProvider"
import { persistCustomerProfile } from "@/lib/supabaseService"
import ProfileAvatar from "@/components/ProfileAvatar"
import AddressForm from "@/components/AddressForm"
import AddressLabelBadge, {
  getAddressLabelIcon,
} from "@/components/AddressLabelBadge"
import WhatsAppIcon from "@/components/WhatsAppIcon"
import {
  CouponsOffersDialog,
  InfoPolicyDialog,
  LanguageDialog,
  NotificationsDialog,
  RefundPreferenceDialog,
  SizesAndFitDialog,
  TrackOrderDialog,
  WalletDialog,
  type InfoPolicyTopic,
} from "@/components/profile/ProfileServiceDialogs"
import {
  EMPTY_STRUCTURED_ADDRESS,
  validateStructuredAddress,
  type SavedAddress,
  type StructuredAddress,
} from "@/lib/address"
import { LANGUAGE_OPTIONS, PROFILE_COPY } from "@/lib/profileTranslations"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

const ADDRESS_LABEL_CHOICES = ["Home", "Shop/Office", "Work", "Custom"] as const
type AddressLabelChoice = (typeof ADDRESS_LABEL_CHOICES)[number]

const DEFAULT_PREFILLED_STRUCTURED: StructuredAddress = {
  ...EMPTY_STRUCTURED_ADDRESS,
  countryId: "IN",
  countryName: "India",
  stateId: "IN-21",
  stateName: "Odisha",
  districtId: "IN-D-365",
  districtName: "Mayurbhanj",
}

const WHATSAPP_SUPPORT_URL = `https://wa.me/919583252256?text=${encodeURIComponent(
  "Hello KHERWAL BAZAAR Support, I need assistance with my order / account."
)}`

export default function ProfilePage() {
  const {
    profile,
    authSession,
    updateProfile,
    syncProfileNow,
    isAuthenticated,
    supabaseVerified,
    supabaseSyncError,
    markSupabaseSynced,
    requireProfileForAction,
    signInAccount,
    signOutAccount,
    clearGuestData,
    garmentSizes,
    refundPreference,
    appLanguage,
    notificationPrefs,
    savedAddresses,
    addSavedAddress,
    updateSavedAddress,
    deleteSavedAddress,
    setDefaultAddress,
    orders,
    walletBalance,
    walletTransactions,
    customerAuthSettings,
    authSettingsLoaded,
    setAuthDialogOpen,
  } = useApp()

  const copy = PROFILE_COPY[appLanguage]
  const activeLanguageLabel =
    LANGUAGE_OPTIONS.find((l) => l.code === appLanguage)?.nativeLabel || "English"

  // Delivery addresses can only be added once a customer profile exists.
  const hasProfileData =
    isAuthenticated &&
    Boolean(
      (profile.name?.trim() && profile.name !== "Guest User") ||
        profile.phone?.trim() ||
        profile.email?.trim() ||
        profile.uid
    )

  const [profileOpen, setProfileOpen] = useState(false)
  const [addressModalOpen, setAddressModalOpen] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [trackOpen, setTrackOpen] = useState(false)
  const [sizesOpen, setSizesOpen] = useState(false)
  const [couponsOpen, setCouponsOpen] = useState(false)
  const [refundOpen, setRefundOpen] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [walletOpen, setWalletOpen] = useState(false)
  const [infoModal, setInfoModal] = useState<InfoPolicyTopic>(null)

  // Account quick edit state
  const [accountName, setAccountName] = useState(profile.name)
  const [accountPhone, setAccountPhone] = useState(profile.phone)
  const [accountEmail, setAccountEmail] = useState(profile.email || "")
  const [savingAccount, setSavingAccount] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)
  const [retryingSync, setRetryingSync] = useState(false)

  // Multi-address modal state
  const [addrLabelChoice, setAddrLabelChoice] =
    useState<AddressLabelChoice>("Home")
  const [customLabel, setCustomLabel] = useState("")
  const [addrName, setAddrName] = useState("")
  const [addrPhone, setAddrPhone] = useState("")
  const [addrDefault, setAddrDefault] = useState(false)
  const [structuredInput, setStructuredInput] = useState<StructuredAddress>(
    DEFAULT_PREFILLED_STRUCTURED
  )
  const [availability, setAvailability] = useState({
    hasStates: true,
    hasDistricts: true,
    hasBlocks: true,
  })
  const [formError, setFormError] = useState<string | null>(null)

  const openProfileEdit = () => {
    setAccountName(profile.name)
    setAccountPhone(profile.phone)
    setAccountEmail(profile.email || "")
    setAccountError(null)
    setProfileOpen(true)
  }

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingAccount) return
    setAccountError(null)

    const cleanName =
      accountName.trim() || (isAuthenticated ? "Kherwal Member" : "Guest User")
    const rawPhone = accountPhone.trim()
    const digits = rawPhone.replace(/\D/g, "")
    if (rawPhone && digits.length < 10) {
      setAccountError("Please enter a valid 10-digit mobile number.")
      return
    }
    const cleanPhone = digits.length >= 10 ? digits.slice(-10) : ""
    const cleanEmail = accountEmail.trim() || undefined

    setSavingAccount(true)
    try {
      if (!isAuthenticated && cleanPhone.length === 10 && cleanName !== "Guest User") {
        signInAccount({
          provider: "phone",
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          skipAutoSync: true,
        })
        const saved = await persistCustomerProfile({
          key: cleanPhone,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          authProvider: "phone",
          address: profile.address,
          structuredAddress: profile.structuredAddress,
          savedAddresses,
          garmentSizes,
          refundPreference,
          appLanguage,
          notificationPrefs,
        })
        markSupabaseSynced(saved.ok, saved.error)
        if (!saved.ok) {
          setAccountError(
            saved.error || "Could not save profile to database. Please try again."
          )
          return
        }
        setProfileOpen(false)
        return
      }
      const result = await updateProfile({
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
      })
      if (isAuthenticated && !result.ok) {
        setAccountError(
          result.error || "Could not save profile to database. Please try again."
        )
        return
      }
      setProfileOpen(false)
    } finally {
      setSavingAccount(false)
    }
  }

  const openAddAddress = () => {
    if (!hasProfileData) {
      requireProfileForAction(
        "Create your profile & save your default delivery address",
        () => {}
      )
      return
    }
    setEditingAddressId(null)
    setAddrLabelChoice(savedAddresses.length === 0 ? "Home" : "Shop/Office")
    setCustomLabel("")
    setAddrName(profile.name === "Guest User" ? "" : profile.name)
    setAddrPhone(profile.phone || "")
    setAddrDefault(savedAddresses.length === 0)
    setStructuredInput({
      ...DEFAULT_PREFILLED_STRUCTURED,
      ...(profile.structuredAddress?.countryId ? profile.structuredAddress : {}),
      village: "",
      fullAddress: "",
      pinCode: "",
    })
    setFormError(null)
    setAddressModalOpen(true)
  }

  const openEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id)
    const normalized = addr.label.trim()
    if (
      normalized === "Home" ||
      normalized === "Shop/Office" ||
      normalized === "Work"
    ) {
      setAddrLabelChoice(normalized)
      setCustomLabel("")
    } else if (normalized.toLowerCase() === "office") {
      setAddrLabelChoice("Shop/Office")
      setCustomLabel("")
    } else {
      setAddrLabelChoice("Custom")
      setCustomLabel(normalized)
    }
    setAddrName(addr.recipientName)
    setAddrPhone(addr.phone)
    setAddrDefault(Boolean(addr.isDefault))
    setStructuredInput({
      ...EMPTY_STRUCTURED_ADDRESS,
      ...addr.structuredAddress,
    })
    setFormError(null)
    setAddressModalOpen(true)
  }

  const saveAddress = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const resolvedLabel =
      addrLabelChoice === "Custom" ? customLabel.trim() : addrLabelChoice

    if (!resolvedLabel) {
      setFormError("Please enter a custom address label (e.g. Village Home).")
      return
    }
    if (!addrName.trim()) {
      setFormError("Please enter recipient full name.")
      return
    }
    const addrError = validateStructuredAddress(structuredInput, availability)
    if (addrError) {
      setFormError(addrError)
      return
    }
    const cleanPhone = addrPhone.replace(/\D/g, "")
    if (cleanPhone.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.")
      return
    }

    const cleanStruct: StructuredAddress = {
      ...structuredInput,
      pinCode: structuredInput.pinCode.trim(),
    }

    if (editingAddressId) {
      updateSavedAddress(editingAddressId, {
        label: resolvedLabel,
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        structuredAddress: cleanStruct,
        isDefault: addrDefault,
      })
    } else {
      addSavedAddress({
        label: resolvedLabel,
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        structuredAddress: cleanStruct,
        isDefault: addrDefault,
      })
    }
    setAddressModalOpen(false)
  }

  const handlePrimaryBottomAction = async () => {
    if (isAuthenticated) {
      await signOutAccount()
    } else {
      clearGuestData()
    }
  }

  const sizeSummary = [
    garmentSizes.topShirt && `Top ${garmentSizes.topShirt}`,
    garmentSizes.bottomTrouser && `Bottom ${garmentSizes.bottomTrouser}`,
    garmentSizes.footwear,
  ]
    .filter(Boolean)
    .join(" · ")

  const refundSummary =
    refundPreference.method === "UPI"
      ? refundPreference.upiId || "Not set"
      : refundPreference.accountNumber
        ? `A/C ••${refundPreference.accountNumber.slice(-4)}`
        : "Not set"

  const notificationSummary =
    notificationPrefs.orderUpdates && notificationPrefs.offersAndPromos
      ? "All enabled"
      : notificationPrefs.orderUpdates
        ? "Orders only"
        : notificationPrefs.offersAndPromos
          ? "Offers only"
          : "Muted"

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Dark Navy Header & Account / Guest Status */}
      <div className="px-4 pt-5 pb-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-full bg-white p-1 shadow-md flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-full bg-[#F3F6F9] overflow-hidden flex items-center justify-center text-[#173B65]">
                <ProfileAvatar
                  photoUrl={profile.photoUrl || authSession?.photoUrl}
                  name={profile.name}
                  isAuthenticated={isAuthenticated}
                  className="w-full h-full"
                  iconClassName="w-8 h-8"
                />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-white font-bold text-lg leading-tight truncate">
                  {isAuthenticated ? profile.name : "Guest User"}
                </h1>
                {isAuthenticated &&
                  (supabaseVerified ? (
                    <span
                      title="All profile & delivery address data saved in Supabase"
                      className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shrink-0 bg-[#087F5B]"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={retryingSync}
                      onClick={async () => {
                        setRetryingSync(true)
                        try {
                          const res = await syncProfileNow()
                          if (!res.ok) {
                            markSupabaseSynced(
                              false,
                              res.error || "Failed to sync profile to Supabase."
                            )
                          }
                        } finally {
                          setRetryingSync(false)
                        }
                      }}
                      title={
                        supabaseSyncError ||
                        "Profile not yet synced to Supabase. Tap to sync now."
                      }
                      className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shrink-0 bg-amber-500/90 hover:bg-amber-500 transition disabled:opacity-60"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {retryingSync ? "Syncing..." : "Syncing · Retry"}
                    </button>
                  ))}
              </div>

              {isAuthenticated ? (
                <div className="mt-1 space-y-0.5 text-xs text-white/80">
                  {profile.phone && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Phone className="w-3 h-3 shrink-0" />
                      <span>{profile.phone}</span>
                    </p>
                  )}
                  {profile.email && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3 h-3 shrink-0" />
                      <span className="truncate">{profile.email}</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-white/80 mt-0.5 leading-snug">
                  {copy.guestSubtitle}
                </p>
              )}
              {isAuthenticated && !supabaseVerified && supabaseSyncError && (
                <p className="mt-1 text-[11px] text-amber-200 leading-snug break-words">
                  Sync error: {supabaseSyncError}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!hasProfileData) {
                requireProfileForAction(
                  "Create your profile to view your wallet balance",
                  () => {}
                )
                return
              }
              setWalletOpen(true)
            }}
            aria-label={
              hasProfileData
                ? `Kherwal Wallet balance ₹${walletBalance.toLocaleString()}`
                : "Wallet balance hidden until you create a profile"
            }
            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span
              className={
                hasProfileData ? "" : "blur-[5px] select-none"
              }
              aria-hidden={!hasProfileData}
            >
              ₹{walletBalance.toLocaleString()}
            </span>
          </button>
        </div>

        {!isAuthenticated && (
          authSettingsLoaded &&
          !customerAuthSettings.phoneOtpEnabled &&
          !customerAuthSettings.googleSignInEnabled ? (
            <div className="rounded-xl border border-amber-300/40 bg-amber-500/20 px-3 py-2 text-center text-[11px] font-semibold text-amber-100">
              Customer login &amp; registration are currently disabled by the store.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  requireProfileForAction(
                    "Create your profile, delivery address & fit preferences",
                    () => {}
                  )
                }
                className="w-full bg-[#087F5B] hover:bg-[#066749] text-white font-bold text-xs py-2.5 px-3 rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Create Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthDialogOpen(true)}
                className="w-full bg-white hover:bg-[#F3F6F9] text-[#173B65] font-bold text-xs py-2.5 px-3 rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition"
              >
                <LogIn className="w-4 h-4" />
                <span>{copy.loginCta}</span>
              </button>
            </div>
          )
        )}
      </div>

      {/* Crisp White Rounded Content Sheet */}
      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-5 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] space-y-6">
        {/* Saved Delivery Addresses Section */}
        <section aria-labelledby="saved-addresses-heading" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2
              id="saved-addresses-heading"
              className="text-sm font-bold text-[#252B35]"
            >
              {copy.savedAddresses} ({savedAddresses.length})
            </h2>
            <button
              type="button"
              onClick={openAddAddress}
              disabled={!hasProfileData}
              title={
                hasProfileData
                  ? undefined
                  : "Create your profile first to add an address"
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#173B65] hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline"
            >
              <Plus className="w-3.5 h-3.5" />
              {copy.addAddress}
            </button>
          </div>

          {savedAddresses.length === 0 ? (
            <div className="rounded-2xl bg-[#F3F6F9] border border-dashed border-[#E5E7EB] p-4 text-center space-y-2.5">
              <p className="text-xs text-[#6B7280] leading-relaxed">
                Save Home, Shop/Office, or custom Odisha / Mayurbhanj delivery
                addresses for fast 1-tap checkout.
              </p>
              {!hasProfileData && (
                <p className="text-[11px] font-medium text-[#B45309]">
                  Create your profile first to add a delivery address.
                </p>
              )}
              <button
                type="button"
                onClick={openAddAddress}
                disabled={!hasProfileData}
                title={
                  hasProfileData
                    ? undefined
                    : "Create your profile first to add an address"
                }
                className="inline-flex items-center gap-1.5 bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-4 py-2 rounded-full transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#173B65]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Delivery Address
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`rounded-2xl border p-3 transition ${
                    addr.isDefault
                      ? "bg-[#EEF3F8] border-[#173B65]"
                      : "bg-white border-[#E5E7EB] shadow-xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <AddressLabelBadge label={addr.label} />
                      {addr.isDefault && (
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B]">
                          Default
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(addr.id)}
                          className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#173B65] hover:text-[#173B65] flex items-center gap-0.5"
                        >
                          <Check className="w-3 h-3" />
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditAddress(addr)}
                        className="p-1.5 text-[#6B7280] hover:text-[#173B65]"
                        aria-label={`Edit ${addr.label}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedAddress(addr.id)}
                        className="p-1.5 text-[#6B7280] hover:text-red-600"
                        aria-label={`Delete ${addr.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 space-y-0.5">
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
              ))}

              <button
                type="button"
                onClick={openAddAddress}
                disabled={!hasProfileData}
                title={
                  hasProfileData
                    ? undefined
                    : "Create your profile first to add an address"
                }
                className="w-full py-2.5 rounded-xl border border-dashed border-[#173B65]/35 bg-[#F3F6F9] hover:bg-[#EEF3F8] text-[#173B65] text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#F3F6F9]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Delivery Address
              </button>
            </div>
          )}
        </section>

        {/* My Services (No bottom-nav duplicates) */}
        <section aria-labelledby="my-services-heading">
          <h2
            id="my-services-heading"
            className="text-sm font-bold text-[#252B35]"
          >
            {copy.myServices}
          </h2>
          <div className="grid grid-cols-4 gap-2 mt-3 text-center">
            <Link
              href="/orders"
              className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl hover:bg-[#F3F6F9] group transition"
            >
              <div className="relative w-10 h-10 rounded-xl bg-[#F3F6F9] group-hover:bg-white border border-[#E5E7EB] flex items-center justify-center text-[#173B65]">
                <PackageCheck className="w-5 h-5 stroke-[1.8]" />
                {orders.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#087F5B] text-white text-[9px] font-bold flex items-center justify-center">
                    {orders.length}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#252B35] font-medium leading-tight">
                {copy.myOrders}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl hover:bg-[#F3F6F9] group transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F3F6F9] group-hover:bg-white border border-[#E5E7EB] flex items-center justify-center text-[#173B65]">
                <PackageSearch className="w-5 h-5 stroke-[1.8]" />
              </div>
              <span className="text-[11px] text-[#252B35] font-medium leading-tight">
                {copy.trackOrder}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSizesOpen(true)}
              className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl hover:bg-[#F3F6F9] group transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F3F6F9] group-hover:bg-white border border-[#E5E7EB] flex items-center justify-center text-[#173B65]">
                <Ruler className="w-5 h-5 stroke-[1.8]" />
              </div>
              <span className="text-[11px] text-[#252B35] font-medium leading-tight">
                {copy.mySizes}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCouponsOpen(true)}
              className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl hover:bg-[#F3F6F9] group transition"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F3F6F9] group-hover:bg-white border border-[#E5E7EB] flex items-center justify-center text-[#173B65]">
                <TicketPercent className="w-5 h-5 stroke-[1.8]" />
              </div>
              <span className="text-[11px] text-[#252B35] font-medium leading-tight">
                {copy.couponsOffers}
              </span>
            </button>
          </div>
          {sizeSummary && (
            <p className="mt-2 text-[11px] text-[#6B7280] bg-[#F3F6F9] rounded-xl px-3 py-1.5">
              Saved fit: <span className="font-semibold text-[#252B35]">{sizeSummary}</span>
            </p>
          )}
        </section>

        {/* Settings List */}
        <section aria-labelledby="settings-heading">
          <h2 id="settings-heading" className="text-sm font-bold text-[#252B35] mb-1">
            {copy.settings}
          </h2>
          <div className="divide-y divide-[#E5E7EB]">
            <button
              type="button"
              onClick={openProfileEdit}
              className="w-full py-3 flex items-center justify-between gap-2 text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span className="flex items-center gap-2.5">
                <ProfileAvatar
                  photoUrl={profile.photoUrl || authSession?.photoUrl}
                  name={profile.name}
                  isAuthenticated={isAuthenticated}
                  className="w-4 h-4"
                  iconClassName="w-4 h-4 text-[#6B7280]"
                />
                <span>{copy.editAccount}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span className="max-w-[110px] truncate">
                  {profile.phone || profile.name}
                </span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setRefundOpen(true)}
              className="w-full py-3 flex items-center justify-between gap-2 text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span className="flex items-center gap-2.5">
                <Landmark className="w-4 h-4 text-[#6B7280]" />
                <span>{copy.refundDetails}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span className="max-w-[160px] truncate">
                  {walletTransactions.length > 0
                    ? `${refundSummary} · ${walletTransactions.length} txns`
                    : refundSummary}
                </span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLanguageOpen(true)}
              className="w-full py-3 flex items-center justify-between gap-2 text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span className="flex items-center gap-2.5">
                <Languages className="w-4 h-4 text-[#6B7280]" />
                <span>{copy.appLanguage}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span>{activeLanguageLabel}</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="w-full py-3 flex items-center justify-between gap-2 text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-[#6B7280]" />
                <span>{copy.notifications}</span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span>{notificationSummary}</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </section>

        {/* Others & Support List */}
        <section aria-labelledby="others-heading">
          <h2 id="others-heading" className="text-sm font-bold text-[#252B35] mb-1">
            {copy.others}
          </h2>
          <div className="divide-y divide-[#E5E7EB]">
            <Link
              href="/new-arrivals"
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>{copy.newArrivals}</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </Link>

            <a
              href={WHATSAPP_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#087F5B] transition"
            >
              <span className="flex items-center gap-2">
                <WhatsAppIcon className="w-4 h-4 text-[#087F5B]" />
                <span>{copy.whatsappSupport}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </a>

            <button
              type="button"
              onClick={() => setInfoModal("contact")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>{copy.contactUs}</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>

            <button
              type="button"
              onClick={() => setInfoModal("about")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>{copy.information}</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>

            <button
              type="button"
              onClick={() => setInfoModal("refund")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>{copy.returnPolicy}</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>

            <button
              type="button"
              onClick={() => setInfoModal("privacy")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>{copy.privacyPolicy}</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>

            <button
              type="button"
              onClick={() => setInfoModal("terms")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>{copy.termsConditions}</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>
          </div>
        </section>

        {/* Destructive Sign Out / Clear Guest Data Action */}
        <div className="pt-1">
          <button
            type="button"
            onClick={handlePrimaryBottomAction}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold text-sm py-3 rounded-full shadow-sm transition active:scale-[0.99]"
          >
            {isAuthenticated ? copy.signOut : copy.clearGuestData}
          </button>
        </div>
      </div>

      {/* Edit Account Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-[#173B65]">
              Edit Account Name &amp; Phone
            </DialogTitle>
            <DialogDescription>
              Update your display name, mobile number, and email.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveAccount} className="space-y-3">
            <div>
              <label
                htmlFor="account-name"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Full Name
              </label>
              <input
                id="account-name"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="Your name"
              />
            </div>
            <div>
              <label
                htmlFor="account-phone"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Mobile Number
              </label>
              <input
                id="account-phone"
                type="tel"
                value={accountPhone}
                onChange={(e) => setAccountPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="10-digit mobile number"
              />
            </div>
            <div>
              <label
                htmlFor="account-email"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Email (optional)
              </label>
              <input
                id="account-email"
                type="email"
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="you@example.com"
              />
            </div>
            {accountError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {accountError}
              </div>
            )}
            <button
              type="submit"
              disabled={savingAccount}
              className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition disabled:opacity-60"
            >
              {savingAccount ? "Saving to Database..." : "Save Account"}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Saved Address Dialog */}
      <Dialog open={addressModalOpen} onOpenChange={setAddressModalOpen}>
        <DialogContent className="max-w-md rounded-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#173B65]">
              {editingAddressId ? "Edit Saved Address" : "Add Delivery Address"}
            </DialogTitle>
            <DialogDescription>
              Save Home, Shop/Office, Work, or custom delivery addresses for
              quick checkout.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveAddress} className="space-y-3">
            <div>
              <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
                Address Label <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {ADDRESS_LABEL_CHOICES.map((tag) => {
                  const Icon = getAddressLabelIcon(
                    tag === "Custom" ? "Other" : tag
                  )
                  const active = addrLabelChoice === tag
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setAddrLabelChoice(tag)}
                      className={`py-2 px-1 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                        active
                          ? "bg-[#173B65] text-white border-[#173B65] shadow-xs"
                          : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB] hover:border-[#173B65]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tag}</span>
                    </button>
                  )
                })}
              </div>

              {addrLabelChoice === "Custom" && (
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="Enter custom label (e.g. Hostel, Village Home)"
                  aria-label="Custom address label"
                  className="mt-2 w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="modal-addr-name"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Recipient Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="modal-addr-name"
                type="text"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="Recipient name"
                required
              />
            </div>

            <AddressForm
              value={structuredInput}
              onChange={setStructuredInput}
              phone={addrPhone}
              onPhoneChange={setAddrPhone}
              showPhone
              onAvailabilityChange={setAvailability}
            />

            <label className="flex items-center gap-2 text-xs text-[#252B35] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={addrDefault}
                onChange={(e) => setAddrDefault(e.target.checked)}
                className="rounded border-[#E5E7EB] text-[#173B65] focus:ring-[#173B65]"
              />
              <span>Set as default delivery address</span>
            </label>

            {formError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              {editingAddressId ? "Update Address" : "Save Address"}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Services & Settings Dialogs */}
      <TrackOrderDialog open={trackOpen} onOpenChange={setTrackOpen} />
      <SizesAndFitDialog open={sizesOpen} onOpenChange={setSizesOpen} />
      <CouponsOffersDialog open={couponsOpen} onOpenChange={setCouponsOpen} />
      <RefundPreferenceDialog open={refundOpen} onOpenChange={setRefundOpen} />
      <LanguageDialog open={languageOpen} onOpenChange={setLanguageOpen} />
      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
      />
      <WalletDialog open={walletOpen} onOpenChange={setWalletOpen} />
      <InfoPolicyDialog
        topic={infoModal}
        onClose={() => setInfoModal(null)}
      />
    </div>
  )
}
