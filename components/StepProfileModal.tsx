"use client"

import { useEffect, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Lock,
  MapPin,
  User,
  X,
} from "lucide-react"
import { useApp } from "./AppProvider"
import { supabase, signInWithSupabaseGoogle } from "@/lib/supabaseClient"
import {
  MOBILE_OTP_LOGIN_ACTIVE,
  persistCustomerProfile,
} from "@/lib/supabaseService"
import type { StructuredAddress } from "@/lib/address"

const STEP_LABELS = ["Account", "Address", "Review"] as const
const ADDRESS_TAGS = ["Home", "Shop/Office", "Other"] as const

function GoogleBadgeIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.07H12Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.96-.9 6.62-2.42l-3.3-2.56c-.91.61-2.07.98-3.32.98-2.55 0-4.72-1.72-5.49-4.04H3.1v2.64A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#4A90E2"
        d="M6.51 13.96A5.99 5.99 0 0 1 6.2 12c0-.68.12-1.34.31-1.96V7.4H3.1A10 10 0 0 0 2 12c0 1.61.39 3.13 1.1 4.6l3.41-2.64Z"
      />
      <path
        fill="#FBBC05"
        d="M12 6c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 2.99 14.7 2 12 2A10 10 0 0 0 3.1 7.4l3.41 2.64C7.28 7.72 9.45 6 12 6Z"
      />
    </svg>
  )
}

export default function StepProfileModal() {
  const {
    profile,
    garmentSizes,
    savedAddresses,
    refundPreference,
    appLanguage,
    notificationPrefs,
    profileGateOpen,
    profileGateReason,
    closeProfileGate,
    completeProfileGate,
    signInAccount,
    addSavedAddress,
    markSupabaseSynced,
    customerAuthSettings,
    authSettingsLoaded,
  } = useApp()

  const phoneEnabled =
    MOBILE_OTP_LOGIN_ACTIVE && customerAuthSettings.phoneOtpEnabled
  const googleEnabled = customerAuthSettings.googleSignInEnabled
  const bothDisabled = authSettingsLoaded && !phoneEnabled && !googleEnabled

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [error, setError] = useState<string | null>(null)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [saving, setSaving] = useState(false)

  // Step 1: Identity
  const [fullName, setFullName] = useState("")
  const [mobile, setMobile] = useState("")
  const [email, setEmail] = useState("")
  const [authUid, setAuthUid] = useState<string | undefined>(undefined)
  const [authPhoto, setAuthPhoto] = useState<string | undefined>(undefined)

  // Step 2: Delivery Address
  const [addressTag, setAddressTag] =
    useState<(typeof ADDRESS_TAGS)[number]>("Home")
  const [customTag, setCustomTag] = useState("")
  const [streetVillage, setStreetVillage] = useState("")
  const [landmark, setLandmark] = useState("")
  const [cityBlock, setCityBlock] = useState("")
  const [district, setDistrict] = useState("Mayurbhanj")
  const [stateName, setStateName] = useState("Odisha")
  const [pinCode, setPinCode] = useState("")

  useEffect(() => {
    if (!profileGateOpen) return
    setStep(1)
    setError(null)
    setFullName(profile.name === "Guest User" ? "" : profile.name)
    setMobile(profile.phone || "")
    setEmail(profile.email || "")
    setAuthUid(profile.uid)
    setAuthPhoto(profile.photoUrl)
    setAddressTag("Home")
    setCustomTag("")
    setStreetVillage(profile.structuredAddress?.village || "")
    setLandmark("")
    setCityBlock(profile.structuredAddress?.blockName || "")
    setDistrict(profile.structuredAddress?.districtName || "Mayurbhanj")
    setStateName(profile.structuredAddress?.stateName || "Odisha")
    setPinCode(profile.structuredAddress?.pinCode || "")
  }, [profileGateOpen, profile])

  useEffect(() => {
    if (!profileGateOpen || !supabase) return

    const client = supabase
    const syncFromSession = async () => {
      const { data } = await client.auth.getUser()
      const user = data?.user
      if (!user) return
      setAuthUid(user.id)
      const meta = user.user_metadata || {}
      const avatar =
        (typeof meta.avatar_url === "string" && meta.avatar_url) ||
        (typeof meta.picture === "string" && meta.picture) ||
        undefined
      if (avatar) setAuthPhoto(avatar)
      const displayName =
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        ""
      if (displayName) setFullName((prev) => prev || displayName)
      if (user.email) setEmail((prev) => prev || user.email!)
      const rawPhone =
        (typeof meta.phone === "string" && meta.phone) || user.phone || ""
      if (rawPhone) {
        const clean = rawPhone.replace(/\D/g, "").slice(-10)
        if (clean) setMobile((prev) => prev || clean)
      }
    }

    void syncFromSession()
  }, [profileGateOpen])

  if (!profileGateOpen) {
    return null
  }

  const handleGoogleAutofill = async () => {
    setError(null)
    if (!googleEnabled) {
      setError("Google Sign-In is currently disabled by the store administrator.")
      return
    }
    if (!supabase) {
      setError("Supabase is not configured.")
      return
    }
    setGoogleBusy(true)
    try {
      const currentPath =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/"
      await signInWithSupabaseGoogle(currentPath || "/")
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not sign in with Google via Supabase."
      )
      setGoogleBusy(false)
    }
  }

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (bothDisabled) {
      setError("Customer login and registration are currently disabled.")
      return
    }
    if (!phoneEnabled && !authUid) {
      setError("Please sign in with Google to continue.")
      return
    }
    if (!fullName.trim()) {
      setError("Please enter your full name.")
      return
    }
    const cleanPhone = mobile.replace(/\D/g, "")
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number.")
      return
    }
    setMobile(cleanPhone)
    setStep(2)
  }

  const handleStep2Next = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (addressTag === "Other" && !customTag.trim()) {
      setError("Please enter a label for your address (e.g. Village Home).")
      return
    }
    if (!streetVillage.trim()) {
      setError("Please enter House / Village / Street.")
      return
    }
    if (!cityBlock.trim()) {
      setError("Please enter City / Block (e.g. Khunta / Bahanada).")
      return
    }
    if (!district.trim()) {
      setError("Please enter your District.")
      return
    }
    if (!stateName.trim()) {
      setError("Please enter your State.")
      return
    }
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setError("Please enter a valid 6-digit PIN Code (e.g. 757104).")
      return
    }
    setStep(3)
  }

  const resolvedAddressLabel =
    addressTag === "Other" ? customTag.trim() || "Other" : addressTag

  const handleFinish = async () => {
    if (saving) return
    if (bothDisabled) {
      setError("Customer login and registration are currently disabled.")
      return
    }
    setError(null)
    setSaving(true)

    try {
      const cleanPhone = mobile.replace(/\D/g, "").slice(-10)
      const cleanName = fullName.trim()
      const cleanEmail = email.trim() || undefined
      const cleanDistrict = district.trim()
      const cleanState = stateName.trim()
      const cleanBlock = cityBlock.trim()
      const cleanVillage = streetVillage.trim()
      const cleanLandmark = landmark.trim()
      const cleanPin = pinCode.trim()
      const authProvider: "google" | "phone" = authUid ? "google" : "phone"

      const structuredAddress: StructuredAddress = {
        countryId: "IN",
        countryName: "India",
        stateId:
          cleanState.toLowerCase() === "odisha"
            ? "IN-21"
            : cleanState.toLowerCase().replace(/\s+/g, "-"),
        stateName: cleanState,
        districtId:
          cleanDistrict.toLowerCase() === "mayurbhanj"
            ? "IN-D-365"
            : cleanDistrict.toLowerCase().replace(/\s+/g, "-"),
        districtName: cleanDistrict,
        blockId:
          cleanBlock.toLowerCase().includes("khunta")
            ? "IN-B-3499"
            : cleanBlock.toLowerCase().replace(/\s+/g, "-"),
        blockName: cleanBlock,
        blockLgdCode: null,
        village: cleanVillage,
        fullAddress: cleanLandmark ? `Near ${cleanLandmark}` : "",
        pinCode: cleanPin,
      }

      const formattedAddress = [
        cleanLandmark ? `Near ${cleanLandmark}` : "",
        cleanVillage,
        cleanBlock,
        cleanDistrict,
        cleanState,
        `PIN ${cleanPin}`,
      ]
        .filter(Boolean)
        .join(", ")

      signInAccount({
        provider: authProvider,
        uid: authUid,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        photoUrl: authPhoto,
        skipAutoSync: true,
      })

      const createdRes = await addSavedAddress(
        {
          label: resolvedAddressLabel,
          recipientName: cleanName,
          phone: cleanPhone,
          structuredAddress,
          isDefault: true,
        },
        { skipSync: true }
      )
      const createdAddress = createdRes.address!

      const nextSavedAddresses = [
        createdAddress,
        ...savedAddresses.map((a) => ({ ...a, isDefault: false })),
      ]

      const result = await persistCustomerProfile({
        key: cleanPhone || authUid,
        uid: authUid,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        photoUrl: authPhoto,
        authProvider,
        address: formattedAddress,
        structuredAddress,
        savedAddresses: nextSavedAddresses,
        garmentSizes,
        refundPreference,
        appLanguage,
        notificationPrefs,
      })

      markSupabaseSynced(result.ok, result.error)
      if (!result.ok) {
        setError(
          result.error ||
            "Could not save profile to Supabase. Please check your connection and try again."
        )
        return
      }

      completeProfileGate()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="step-profile-title"
      className="fixed inset-0 z-[85] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={closeProfileGate}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="brand-header-bg text-white px-5 pt-4 pb-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-white/80">
                Step {step} of 3 · {STEP_LABELS[step - 1]}
              </span>
              <h2 id="step-profile-title" className="text-base font-extrabold mt-0.5">
                Create Your Profile
              </h2>
              {profileGateReason && (
                <p className="text-[11px] text-white/80 mt-0.5">
                  {profileGateReason}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={closeProfileGate}
              aria-label="Close profile setup"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  idx <= step ? "bg-[#34D399]" : "bg-white/25"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!authSettingsLoaded ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-[#6B7280]">
              <Loader2 className="w-5 h-5 animate-spin text-[#173B65]" />
              <span>Loading authentication options...</span>
            </div>
          ) : bothDisabled ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#252B35]">
                  Customer Login &amp; Registration Disabled
                </h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Customer login and new account registration are currently disabled by the store administrator.
                </p>
              </div>
              <button
                type="button"
                onClick={closeProfileGate}
                className="w-full h-11 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white font-bold text-xs transition"
              >
                Close
              </button>
            </div>
          ) : (
          <>
          {step === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-3">
              {googleEnabled && (
                <>
                  <button
                    type="button"
                    onClick={handleGoogleAutofill}
                    disabled={googleBusy}
                    className="w-full h-11 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F3F6F9] text-[#252B35] font-semibold text-xs flex items-center justify-center gap-2 transition disabled:opacity-60"
                  >
                    {googleBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#173B65]" />
                    ) : (
                      <GoogleBadgeIcon />
                    )}
                    <span>Continue with Google</span>
                  </button>

                  {phoneEnabled && (
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[#6B7280]">
                      <span className="h-px flex-1 bg-[#E5E7EB]" />
                      <span>or enter your details</span>
                      <span className="h-px flex-1 bg-[#E5E7EB]" />
                    </div>
                  )}
                </>
              )}

              {!phoneEnabled && googleEnabled && !authUid ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="w-full h-10 rounded-xl border border-dashed border-[#D1D5DB] bg-[#F3F6F9] text-[#6B7280] font-semibold text-xs flex items-center justify-between px-3 cursor-not-allowed opacity-75"
                  >
                    <span>Mobile Number (OTP)</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-bold text-[#6B7280]">
                      <Lock className="w-2.5 h-2.5" />
                      Unavailable
                    </span>
                  </button>
                  <p className="rounded-xl bg-[#F3F6F9] border border-[#E5E7EB] px-3 py-2 text-[11px] text-[#6B7280] text-center leading-relaxed">
                    Mobile OTP login is currently disabled. Tap &ldquo;Continue with Google&rdquo; above to create or access your profile.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="step-full-name"
                      className="block text-[11px] font-semibold text-[#252B35] mb-1"
                    >
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="step-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="step-mobile"
                      className="block text-[11px] font-semibold text-[#252B35] mb-1"
                    >
                      Mobile Number (10 digits) <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="step-mobile"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={mobile}
                      onChange={(e) =>
                        setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder="10-digit mobile number"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="step-email"
                      className="block text-[11px] font-semibold text-[#252B35] mb-1"
                    >
                      Email <span className="text-[#6B7280] font-normal">(optional)</span>
                    </label>
                    <input
                      id="step-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <span>Next: Delivery Address</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleStep2Next} className="space-y-3">
              <div>
                <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
                  Address Label <span className="text-red-500">*</span>
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {ADDRESS_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setAddressTag(tag)}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold transition ${
                        addressTag === tag
                          ? "bg-[#173B65] text-white border-[#173B65]"
                          : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB]"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                {addressTag === "Other" && (
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    placeholder="Custom label (e.g. Village Home, Hostel)"
                    aria-label="Custom address label"
                    className="mt-2 w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="step-street"
                  className="block text-[11px] font-semibold text-[#252B35] mb-1"
                >
                  House / Village / Street <span className="text-red-500">*</span>
                </label>
                <input
                  id="step-street"
                  type="text"
                  value={streetVillage}
                  onChange={(e) => setStreetVillage(e.target.value)}
                  placeholder="e.g. Bahanada Lamp Chhaka"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="step-landmark"
                  className="block text-[11px] font-semibold text-[#252B35] mb-1"
                >
                  Landmark <span className="text-[#6B7280] font-normal">(optional)</span>
                </label>
                <input
                  id="step-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Near High School / Temple"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="step-block"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    City / Block <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="step-block"
                    type="text"
                    value={cityBlock}
                    onChange={(e) => setCityBlock(e.target.value)}
                    placeholder="e.g. Khunta"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="step-district"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    District <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="step-district"
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Mayurbhanj"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="step-state"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    State <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="step-state"
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Odisha"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="step-pin"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    6-digit PIN Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="step-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) =>
                      setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    placeholder="e.g. 757104"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null)
                    setStep(1)
                  }}
                  className="px-4 h-11 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#252B35] hover:bg-[#F3F6F9] flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-[#173B65] hover:bg-[#122E50] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <span>Next: Review</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB] p-3.5 space-y-2 text-xs">
                <p className="font-bold text-[#173B65] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>
                    {fullName} • {mobile}
                  </span>
                </p>
                <p className="text-[11px] text-[#6B7280] flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-[#087F5B] shrink-0 mt-0.5" />
                  <span>
                    <strong>{resolvedAddressLabel}:</strong>{" "}
                    {[
                      landmark.trim() ? `Near ${landmark.trim()}` : "",
                      streetVillage.trim(),
                      cityBlock.trim(),
                      district.trim(),
                      stateName.trim(),
                      `PIN ${pinCode.trim()}`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setStep(2)}
                  className="px-4 h-11 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#252B35] hover:bg-[#F3F6F9] flex items-center gap-1 disabled:opacity-60"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleFinish}
                  className="flex-1 h-11 rounded-xl bg-[#087F5B] hover:bg-[#066749] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{saving ? "Saving to Supabase..." : "Save & Continue"}</span>
                </button>
              </div>
            </div>
          )}
          </>
          )}
        </div>
      </div>
    </div>
  )
}
