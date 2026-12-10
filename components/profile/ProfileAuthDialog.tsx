"use client"

import { useEffect, useState } from "react"
import type { ConfirmationResult } from "firebase/auth"
import { Smartphone, Mail, ShieldCheck, Loader2, Lock } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  getFirebaseUserPhotoUrl,
  isFirebaseAuthConfigured,
  sendPhoneOtp,
  signInWithGoogleAuth,
} from "@/lib/firebaseClient"
import {
  isSupabaseConfigured,
  signInWithSupabaseGoogle,
} from "@/lib/supabaseClient"
import { persistCustomerProfile } from "@/lib/supabaseService"
import { useApp } from "@/components/AppProvider"

interface ProfileAuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function ProfileAuthDialog({
  open,
  onOpenChange,
}: ProfileAuthDialogProps) {
  const {
    profile,
    signInAccount,
    markSupabaseSynced,
    savedAddresses,
    garmentSizes,
    refundPreference,
    appLanguage,
    notificationPrefs,
    customerAuthSettings,
    authSettingsLoaded,
  } = useApp()

  const phoneEnabled = customerAuthSettings.phoneOtpEnabled
  const googleEnabled = customerAuthSettings.googleSignInEnabled
  const bothDisabled = authSettingsLoaded && !phoneEnabled && !googleEnabled

  const persistProfileToSupabase = (input: {
    provider: "phone" | "google"
    uid?: string
    name: string
    phone: string
    email?: string
    photoUrl?: string
  }) =>
    persistCustomerProfile({
      uid: input.uid,
      name: input.name,
      phone: input.phone,
      email: input.email,
      photoUrl: input.photoUrl,
      authProvider: input.provider,
      address: profile.address,
      structuredAddress: profile.structuredAddress,
      savedAddresses,
      garmentSizes,
      refundPreference,
      appLanguage,
      notificationPrefs,
    })
  const firebaseReady = isFirebaseAuthConfigured()

  const [mode, setMode] = useState<"phone" | "google">("phone")
  const [name, setName] = useState(
    profile.name === "Guest User" ? "" : profile.name
  )
  const [phone, setPhone] = useState(profile.phone || "")
  const [email, setEmail] = useState(profile.email || "")
  const [otp, setOtp] = useState("")
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!authSettingsLoaded) return
    if (mode === "phone" && !phoneEnabled && googleEnabled) {
      setMode("google")
      setError(null)
    } else if (mode === "google" && !googleEnabled && phoneEnabled) {
      setMode("phone")
      setError(null)
    }
  }, [authSettingsLoaded, mode, phoneEnabled, googleEnabled])

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!phoneEnabled) {
      setError("Phone Number Login (OTP) is currently disabled.")
      return
    }

    const digits = phone.replace(/\D/g, "")
    if (digits.length < 10) {
      setError("Please enter a valid 10-digit mobile number.")
      return
    }

    if (firebaseReady) {
      setBusy(true)
      try {
        if (!confirmation) {
          const e164 = digits.length === 10 ? `+91${digits}` : `+${digits}`
          const result = await sendPhoneOtp(e164, "kb-recaptcha-container")
          setConfirmation(result)
        } else {
          if (otp.trim().length < 6) {
            setError("Please enter the 6-digit OTP code.")
            setBusy(false)
            return
          }
          const cred = await confirmation.confirm(otp.trim())
          const nextAccount = {
            provider: "phone" as const,
            uid: cred.user.uid,
            name: name.trim() || cred.user.displayName || "Kherwal Member",
            phone: digits.slice(-10),
            email: email.trim() || cred.user.email || undefined,
          }
          signInAccount({ ...nextAccount, skipAutoSync: true })
          const saved = await persistProfileToSupabase(nextAccount)
          markSupabaseSynced(saved.ok, saved.error)
          if (!saved.ok) {
            setError(saved.error || "Could not save profile to Supabase.")
            return
          }
          setConfirmation(null)
          setOtp("")
          onOpenChange(false)
        }
      } catch (err: any) {
        setError(err?.message || "OTP verification failed. Please try again.")
      } finally {
        setBusy(false)
      }
      return
    }

    if (!name.trim()) {
      setError("Please enter your full name to continue.")
      return
    }

    setBusy(true)
    try {
      const nextAccount = {
        provider: "phone" as const,
        name: name.trim(),
        phone: digits.slice(-10),
        email: email.trim() || undefined,
      }
      signInAccount({ ...nextAccount, skipAutoSync: true })
      const saved = await persistProfileToSupabase(nextAccount)
      markSupabaseSynced(saved.ok, saved.error)
      if (!saved.ok) {
        setError(saved.error || "Could not save profile to Supabase.")
        return
      }
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError(null)
    if (!googleEnabled) {
      setError("Google Sign-In is currently disabled.")
      return
    }
    const supabaseReady = isSupabaseConfigured()
    if (!supabaseReady && !firebaseReady) {
      setError(
        "Google Sign-In requires Supabase or Firebase credentials. You can sign in right now using the Mobile tab."
      )
      return
    }
    setBusy(true)
    try {
      if (supabaseReady) {
        try {
          await signInWithSupabaseGoogle("/")
          return
        } catch (sbErr) {
          if (!firebaseReady) throw sbErr
        }
      }

      const user = await signInWithGoogleAuth()
      const nextAccount = {
        provider: "google" as const,
        uid: user.uid,
        name: user.displayName || name.trim() || "Kherwal Member",
        phone: user.phoneNumber || phone.replace(/\D/g, "").slice(-10),
        email: user.email || undefined,
        photoUrl: getFirebaseUserPhotoUrl(user),
      }
      signInAccount({ ...nextAccount, skipAutoSync: true })
      const saved = await persistProfileToSupabase(nextAccount)
      markSupabaseSynced(saved.ok, saved.error)
      if (!saved.ok) {
        setError(saved.error || "Could not save profile to Supabase.")
        return
      }
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message || "Could not sign in with Google.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-[#173B65]">
            Sign In to Kherwal Bazaar
          </DialogTitle>
          <DialogDescription>
            Sync your saved addresses, cart, wishlist, and order history.
          </DialogDescription>
        </DialogHeader>

        {!authSettingsLoaded ? (
          <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-[#6B7280]">
            <Loader2 className="w-5 h-5 animate-spin text-[#173B65]" />
            <span>Loading available sign-in methods...</span>
          </div>
        ) : bothDisabled ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center space-y-2">
            <div className="mx-auto w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-amber-900">
              Customer Login &amp; Registration Disabled
            </p>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Customer login and new account registration are currently disabled by the store administrator.
            </p>
          </div>
        ) : (
          <>
            {phoneEnabled && googleEnabled && (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F3F6F9] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("phone")
                    setError(null)
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    mode === "phone"
                      ? "bg-white text-[#173B65] shadow-xs"
                      : "text-[#6B7280] hover:text-[#252B35]"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{firebaseReady ? "Phone OTP" : "Mobile Sign In"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("google")
                    setError(null)
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    mode === "google"
                      ? "bg-white text-[#173B65] shadow-xs"
                      : "text-[#6B7280] hover:text-[#252B35]"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Google</span>
                </button>
              </div>
            )}

            {phoneEnabled && (!googleEnabled || mode === "phone") ? (
              <form onSubmit={handlePhoneSubmit} className="space-y-3">
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    Full Name {!firebaseReady && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-[11px] font-semibold text-[#252B35] mb-1"
                  >
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={Boolean(confirmation)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none disabled:opacity-60"
                    required
                  />
                </div>

                {!confirmation && (
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-[11px] font-semibold text-[#252B35] mb-1"
                    >
                      Email <span className="text-[#6B7280] font-normal">(optional)</span>
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                    />
                  </div>
                )}

                {firebaseReady && confirmation && (
                  <div>
                    <label
                      htmlFor="auth-otp"
                      className="block text-[11px] font-semibold text-[#252B35] mb-1"
                    >
                      Enter 6-Digit OTP <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                      required
                    />
                  </div>
                )}

                {!firebaseReady && (
                  <p className="text-[11px] text-[#6B7280] bg-[#F3F6F9] rounded-xl px-3 py-2 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#087F5B] shrink-0 mt-0.5" />
                    <span>
                      Signs in directly on this device and syncs your local addresses,
                      cart, wishlist, and orders. SMS OTP activates once Firebase keys
                      are configured.
                    </span>
                  </p>
                )}

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {firebaseReady
                      ? confirmation
                        ? "Verify OTP & Sign In"
                        : "Send OTP"
                      : "Continue & Sync Account"}
                  </span>
                </button>
                <div id="kb-recaptcha-container" />
              </form>
            ) : (
              <div className="space-y-3 pt-1">
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Sign in with your Google account to sync your profile, addresses,
                  wishlist, and orders across sessions.
                </p>

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={busy}
                  className="w-full border border-[#E5E7EB] bg-white hover:bg-[#F3F6F9] text-[#252B35] font-semibold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Continue with Google</span>
                </button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
