"use client"

import { useEffect, useState } from "react"
import type { ConfirmationResult } from "firebase/auth"
import { Smartphone, ShieldCheck, Loader2, Lock } from "lucide-react"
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
import {
  MOBILE_OTP_LOGIN_ACTIVE,
  persistCustomerProfile,
} from "@/lib/supabaseService"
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

  // Mobile OTP remains inactive while MOBILE_OTP_LOGIN_ACTIVE is false
  const phoneEnabled =
    MOBILE_OTP_LOGIN_ACTIVE && customerAuthSettings.phoneOtpEnabled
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

  const [mode, setMode] = useState<"google" | "phone">("google")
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
    if (open) {
      setMode("google")
      setError(null)
      setConfirmation(null)
      setOtp("")
    }
  }, [open])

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
      <DialogContent className="max-w-sm rounded-3xl p-0 overflow-hidden border-0 shadow-2xl">
        <div className="brand-header-bg px-6 pt-6 pb-5 text-white">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#34D399]" />
            <span>Secure Account Access</span>
          </div>
          <DialogHeader className="text-left space-y-1">
            <DialogTitle className="text-white text-lg font-extrabold tracking-tight">
              Login or Sign Up
            </DialogTitle>
            <DialogDescription className="text-white/80 text-xs leading-relaxed">
              Sign in to save delivery addresses, track orders, and sync your
              account across devices.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-4 bg-white">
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
                Customer login and new account registration are currently disabled
                by the store administrator.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Primary Option 1: Google Sign-In prominently at the top */}
              {googleEnabled && (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={busy}
                    className="w-full h-12 rounded-2xl border border-[#D1D5DB] bg-white hover:bg-[#F8FAFC] hover:border-[#173B65]/40 text-[#1F2937] font-bold text-sm shadow-sm transition flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:opacity-60"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#173B65]" />
                    ) : (
                      <svg
                        className="w-5 h-5 shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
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
                    )}
                    <span>Continue with Google</span>
                  </button>
                  <p className="text-[11px] text-center text-[#6B7280]">
                    Recommended · Instant 1-tap login &amp; signup
                  </p>
                </div>
              )}

              {/* Divider */}
              <div className="flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                <span className="h-px flex-1 bg-[#E5E7EB]" />
                <span>or</span>
                <span className="h-px flex-1 bg-[#E5E7EB]" />
              </div>

              {/* Secondary Option 2: Mobile Number / OTP (disabled & inactive for now, ready for future enablement) */}
              {phoneEnabled ? (
                <div className="space-y-3">
                  {googleEnabled && mode !== "phone" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("phone")
                        setError(null)
                      }}
                      className="w-full h-11 rounded-2xl border border-[#E5E7EB] bg-[#F3F6F9] hover:bg-[#E5E7EB]/70 text-[#173B65] font-semibold text-xs flex items-center justify-center gap-2 transition"
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>
                        {firebaseReady ? "Continue with Mobile OTP" : "Mobile Sign In"}
                      </span>
                    </button>
                  ) : (
                    <form onSubmit={handlePhoneSubmit} className="space-y-3">
                      <div>
                        <label
                          htmlFor="auth-name"
                          className="block text-[11px] font-semibold text-[#252B35] mb-1"
                        >
                          Full Name{" "}
                          {!firebaseReady && <span className="text-red-500">*</span>}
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
                            Email{" "}
                            <span className="text-[#6B7280] font-normal">
                              (optional)
                            </span>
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
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="w-full h-11 rounded-2xl border border-dashed border-[#D1D5DB] bg-[#F3F6F9] text-[#6B7280] font-semibold text-xs flex items-center justify-between px-3.5 cursor-not-allowed opacity-70"
                  >
                    <span className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 shrink-0" />
                      <span>Mobile Number (OTP)</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-bold text-[#6B7280]">
                      <Lock className="w-2.5 h-2.5" />
                      Unavailable
                    </span>
                  </button>
                  <p className="text-[11px] text-center text-[#6B7280] leading-relaxed">
                    Mobile OTP login is currently disabled. Please continue with
                    Google above.
                  </p>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
