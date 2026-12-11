"use client"

import { useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { ArrowRight, CheckCircle2, Loader2, Lock, ShieldCheck, Smartphone, Store } from "lucide-react"
import { useApp } from "./AppProvider"
import {
  getFirebaseUserPhotoUrl,
  isFirebaseAuthConfigured,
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

function GoogleMark() {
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

export default function OnboardingAuthGate() {
  const pathname = usePathname()
  const router = useRouter()
  const {
    hydrated,
    isAuthenticated,
    onboardingSeen,
    markOnboardingSeen,
    signInAccount,
    markSupabaseSynced,
    profile,
    savedAddresses,
    garmentSizes,
    refundPreference,
    appLanguage,
    notificationPrefs,
    customerAuthSettings,
    authSettingsLoaded,
    setAuthDialogOpen,
  } = useApp()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const phoneEnabled =
    MOBILE_OTP_LOGIN_ACTIVE && customerAuthSettings.phoneOtpEnabled
  const googleEnabled = customerAuthSettings.googleSignInEnabled
  const bothDisabled = !phoneEnabled && !googleEnabled

  if (
    !hydrated ||
    !authSettingsLoaded ||
    isAuthenticated ||
    onboardingSeen ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/bare-admin")
  ) {
    return null
  }

  const handleGoogleSignIn = async () => {
    setError(null)
    if (!googleEnabled) {
      setError("Google Sign-In is currently disabled by the store administrator.")
      return
    }
    const supabaseReady = isSupabaseConfigured()
    const firebaseReady = isFirebaseAuthConfigured()

    if (!supabaseReady && !firebaseReady) {
      setError(
        "Google Sign-In requires Supabase or Firebase configuration. Tap \"Continue as Guest\" to browse now."
      )
      return
    }

    setBusy(true)
    try {
      if (supabaseReady) {
        try {
          await signInWithSupabaseGoogle("/")
          markOnboardingSeen()
          return
        } catch (sbErr) {
          if (!firebaseReady) throw sbErr
        }
      }

      const user = await signInWithGoogleAuth()
      const cleanName = user.displayName || "Kherwal Member"
      const cleanPhone = (user.phoneNumber || "").replace(/\D/g, "").slice(-10)
      const cleanEmail = user.email || undefined
      const cleanPhoto = getFirebaseUserPhotoUrl(user)
      signInAccount({
        provider: "google",
        uid: user.uid,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        photoUrl: cleanPhoto,
        skipAutoSync: true,
      })
      const saved = await persistCustomerProfile({
        key: cleanPhone || user.uid,
        uid: user.uid,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        photoUrl: cleanPhoto,
        authProvider: "google",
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
        setError(saved.error || "Signed in, but could not save profile to Supabase.")
        return
      }
      markOnboardingSeen()
      if (pathname !== "/") {
        router.push("/")
      }
    } catch (err: any) {
      setError(err?.message || "Google Sign-In could not be completed.")
    } finally {
      setBusy(false)
    }
  }

  const handleContinueAsGuest = () => {
    markOnboardingSeen()
    if (pathname !== "/") {
      router.push("/")
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-[90] bg-[#0b2b55]/95 backdrop-blur-xs flex items-end sm:items-center justify-center"
    >
      <div className="w-full max-w-md min-h-[82vh] sm:min-h-0 brand-header-bg text-white flex flex-col justify-between sm:rounded-3xl overflow-hidden shadow-2xl border border-white/15">
        <div className="px-6 pt-10 pb-6 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold">
            <Store className="h-3.5 w-3.5" />
            <span>Bahanada · Khunta · Mayurbhanj</span>
          </div>

          <div className="space-y-2">
            <h1
              id="onboarding-title"
              className="text-2xl font-extrabold tracking-tight leading-snug"
            >
              Welcome to KHERWAL BAZAAR
            </h1>
            <p className="text-xs text-white/80 leading-relaxed">
              Your local destination for traditional handloom, garments, fashion,
              tailoring &amp; printing services.
            </p>
          </div>

          <div className="space-y-2 text-xs text-white/90">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />
              <span>Sync your saved addresses, wishlist &amp; orders</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />
              <span>Fast local delivery with Online &amp; 20% COD checkout</span>
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#34D399] shrink-0" />
              <span>Browse freely anytime as Guest User</span>
            </p>
          </div>
        </div>

        <div className="bg-white text-[#252B35] rounded-t-[28px] sm:rounded-t-[28px] px-6 pt-6 pb-8 space-y-3 shadow-[0_-8px_30px_rgba(0,0,0,0.18)]">
          {error && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 leading-relaxed">
              {error}
            </div>
          )}

          {googleEnabled && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full h-12 rounded-2xl border border-[#E5E7EB] bg-white hover:bg-[#F3F6F9] text-[#252B35] font-bold text-sm shadow-xs flex items-center justify-center gap-2.5 transition disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#173B65]" />
              ) : (
                <GoogleMark />
              )}
              <span>Continue with Google</span>
            </button>
          )}

          {phoneEnabled ? (
            <button
              type="button"
              onClick={() => {
                markOnboardingSeen()
                setAuthDialogOpen(true)
              }}
              className={`w-full h-12 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                googleEnabled
                  ? "border border-[#E5E7EB] bg-[#F3F6F9] hover:bg-[#E5E7EB]/70 text-[#173B65]"
                  : "border border-[#E5E7EB] bg-white hover:bg-[#F3F6F9] text-[#173B65] shadow-xs"
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span>Login with Phone Number (OTP)</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full h-11 rounded-2xl border border-dashed border-[#D1D5DB] bg-[#F3F6F9] text-[#6B7280] font-semibold text-xs flex items-center justify-between px-4 cursor-not-allowed opacity-75"
            >
              <span className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 shrink-0" />
                <span>Mobile Number (OTP)</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-bold text-[#6B7280]">
                <Lock className="h-2.5 w-2.5" />
                Unavailable
              </span>
            </button>
          )}

          {bothDisabled && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-900 leading-relaxed text-center font-medium">
              Customer login &amp; registration are currently disabled. You can browse freely as Guest.
            </div>
          )}

          <button
            type="button"
            onClick={handleContinueAsGuest}
            className="w-full h-12 rounded-2xl bg-[#173B65] hover:bg-[#122E50] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition"
          >
            <span>Continue as Guest / Skip to Home</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-[11px] text-center text-[#6B7280] pt-1">
            You can create or update your profile anytime during checkout or in
            Profile.
          </p>
        </div>
      </div>
    </div>
  )
}
