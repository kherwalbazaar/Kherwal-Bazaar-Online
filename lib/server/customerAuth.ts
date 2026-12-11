import type { NextRequest } from "next/server"
import { pullCustomerProfileFromExternalDbs } from "@/lib/server/externalDbSync"

const DEFAULT_SUPABASE_URL = "https://fwzdgblpujqddqdlhpdr.supabase.co"
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_LsC3BfQJTZ0Ul4apZq-eQw_diJVu6Cl"
const DEFAULT_FIREBASE_API_KEY = "AIzaSyAMmU5PDKf92V9x0NxtO_gfieoRpa4jTz4"

function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "").trim()
}

export type VerifiedCustomerAuth = {
  source: "supabase" | "firebase"
  uid: string
  email?: string
  phone?: string
}

export async function verifyAuthenticatedCustomer(
  request: NextRequest
): Promise<VerifiedCustomerAuth | null> {
  const authHeader = request.headers.get("authorization") || ""
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i)
  const supabaseToken = bearerMatch?.[1]?.trim()

  if (supabaseToken) {
    const sbUrl = (
      cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
      cleanEnv(process.env.SUPABASE_URL) ||
      DEFAULT_SUPABASE_URL
    ).replace(/\/+$/, "")
    const sbApiKey =
      cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
      cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ||
      cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
      DEFAULT_SUPABASE_ANON_KEY

    try {
      const res = await fetch(`${sbUrl}/auth/v1/user`, {
        headers: {
          apikey: sbApiKey,
          Authorization: `Bearer ${supabaseToken}`,
        },
        cache: "no-store",
      })
      if (res.ok) {
        const user = (await res.json()) as {
          id?: string
          email?: string
          phone?: string
        }
        if (user?.id) {
          return {
            source: "supabase",
            uid: user.id,
            email: user.email?.trim().toLowerCase() || undefined,
            phone: user.phone?.replace(/\D/g, "").slice(-10) || undefined,
          }
        }
      }
    } catch (err) {
      console.error("[CustomerAuth] Supabase token verification failed:", err)
    }
  }

  const firebaseToken = (request.headers.get("x-firebase-token") || "").trim()
  if (firebaseToken) {
    const rawKey = cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY)
    const apiKey =
      rawKey && /^AIza[0-9A-Za-z_-]{20,}$/.test(rawKey)
        ? rawKey
        : DEFAULT_FIREBASE_API_KEY
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: firebaseToken }),
          cache: "no-store",
        }
      )
      if (res.ok) {
        const data = (await res.json()) as {
          users?: Array<{
            localId?: string
            email?: string
            phoneNumber?: string
          }>
        }
        const fbUser = data?.users?.[0]
        if (fbUser?.localId) {
          return {
            source: "firebase",
            uid: fbUser.localId,
            email: fbUser.email?.trim().toLowerCase() || undefined,
            phone:
              fbUser.phoneNumber?.replace(/\D/g, "").slice(-10) || undefined,
          }
        }
      }
    } catch (err) {
      console.error("[CustomerAuth] Firebase token verification failed:", err)
    }
  }

  return null
}

export async function resolveScopedIdentity(auth: VerifiedCustomerAuth) {
  const existing = await pullCustomerProfileFromExternalDbs({
    uid: auth.uid,
    email: auth.email,
    phone: auth.phone,
  })
  const cleanPhone =
    auth.phone ||
    existing?.phone?.replace(/\D/g, "").slice(-10) ||
    undefined
  const key = existing?.key || cleanPhone || auth.uid
  return {
    key,
    uid: auth.uid,
    email: auth.email || existing?.email?.toLowerCase(),
    phone: cleanPhone,
  }
}
