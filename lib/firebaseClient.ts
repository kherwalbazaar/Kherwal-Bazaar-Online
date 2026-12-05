import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app"
import { getDatabase, ref as dbRef, update as dbUpdate } from "firebase/database"
import {
  getAnalytics,
  isSupported as isAnalyticsSupported,
  type Analytics,
} from "firebase/analytics"
import {
  getAuth,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type Auth,
  type ConfirmationResult,
  type User,
} from "firebase/auth"

const cleanEnv = (val?: string): string =>
  (val || "").trim().replace(/^["']|["']$/g, "").trim()

const rawFirebaseApiKey = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY)
const validFirebaseApiKey =
  rawFirebaseApiKey && /^AIza[0-9A-Za-z_-]{20,}$/.test(rawFirebaseApiKey)
    ? rawFirebaseApiKey
    : "AIzaSyAMmU5PDKf92V9x0NxtO_gfieoRpa4jTz4"

const firebaseConfig = {
  apiKey: validFirebaseApiKey,
  authDomain:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN) ||
    "aia-store-40131.firebaseapp.com",
  databaseURL:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL) ||
    "https://aia-store-40131-default-rtdb.firebaseio.com",
  projectId:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) || "aia-store-40131",
  storageBucket:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET) ||
    "aia-store-40131.firebasestorage.app",
  messagingSenderId:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID) || "290331662057",
  appId:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID) ||
    "1:290331662057:web:ab9fa50602d3d800f04278",
  measurementId:
    cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) || "G-MRDYXJD31W",
}

let analyticsInstance: Analytics | null = null
let analyticsInitPromise: Promise<Analytics | null> | null = null

export function isFirebaseAuthConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  )
}

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseAuthConfigured()) return null
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
}

/**
 * Initializes Firebase Analytics once in supported browser environments.
 */
export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === "undefined") return null
  if (analyticsInstance) return analyticsInstance
  if (!firebaseConfig.measurementId) return null

  const app = getFirebaseApp()
  if (!app) return null

  if (!analyticsInitPromise) {
    analyticsInitPromise = isAnalyticsSupported()
      .then((supported) => {
        if (!supported) return null
        analyticsInstance = getAnalytics(app)
        return analyticsInstance
      })
      .catch(() => null)
  }

  return analyticsInitPromise
}

export function getFirebaseClientAuth(): Auth | null {
  if (typeof window === "undefined") return null
  const app = getFirebaseApp()
  if (!app) return null
  return getAuth(app)
}

export async function signInWithGoogleAuth(): Promise<User> {
  const auth = getFirebaseClientAuth()
  if (!auth) {
    throw new Error(
      "Google Sign-In is not configured yet. Add NEXT_PUBLIC_FIREBASE_* keys or use mobile sign-in."
    )
  }
  const provider = new GoogleAuthProvider()
  const result = await signInWithPopup(auth, provider)
  return result.user
}

export async function sendPhoneOtp(
  phoneE164: string,
  recaptchaContainerId: string
): Promise<ConfirmationResult> {
  const auth = getFirebaseClientAuth()
  if (!auth) {
    throw new Error("Phone OTP is not configured on this environment.")
  }
  const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
    size: "invisible",
  })
  return signInWithPhoneNumber(auth, phoneE164, verifier)
}

export async function signOutFirebaseAuth(): Promise<void> {
  const auth = getFirebaseClientAuth()
  if (!auth) return
  try {
    await signOut(auth)
  } catch {
    // Ignore sign-out errors
  }
}

export function getFirebaseUserPhotoUrl(
  user: User | null | undefined
): string | undefined {
  if (!user) return undefined
  const direct = user.photoURL?.trim()
  if (direct) return direct
  const providerPhoto = user.providerData?.find((p) => p?.photoURL?.trim())
    ?.photoURL?.trim()
  return providerPhoto || undefined
}

export function subscribeFirebaseAuth(
  callback: (user: User | null) => void
): () => void {
  const auth = getFirebaseClientAuth()
  if (!auth) return () => {}
  return onAuthStateChanged(auth, callback)
}

export async function syncFirebaseCustomerProfile(customer: {
  uid?: string
  name: string
  phone?: string
  email?: string
  photoUrl?: string
  authProvider?: "phone" | "google"
  address?: string
}): Promise<void> {
  if (typeof window === "undefined") return
  if (!firebaseConfig.databaseURL) return
  const app = getFirebaseApp()
  if (!app) return

  const digits = String(customer.phone || "").replace(/\D/g, "")
  const phone10 = digits.length >= 10 ? digits.slice(-10) : digits
  const rawKey =
    phone10 ||
    customer.email?.trim().toLowerCase() ||
    customer.uid?.trim() ||
    customer.name.trim().toLowerCase()
  if (!rawKey) return

  const safeKey = rawKey.replace(/[.#$\[\]/]/g, "_").slice(0, 120)
  try {
    const db = getDatabase(app)
    const payload: Record<string, unknown> = {
      key: safeKey,
      name: customer.name.trim() || "Kherwal Member",
      phone: phone10 || customer.phone?.trim() || "",
      address: customer.address?.trim() || "",
      updatedAt: new Date().toISOString(),
    }
    if (customer.uid) payload.uid = customer.uid
    if (customer.email) payload.email = customer.email.trim().toLowerCase()
    if (customer.photoUrl) payload.photoUrl = customer.photoUrl
    if (customer.authProvider) payload.authProvider = customer.authProvider

    await dbUpdate(dbRef(db, `online/customers/${safeKey}`), payload)
  } catch {
    // Non-blocking: server API /api/customers handles primary persistence
  }
}
