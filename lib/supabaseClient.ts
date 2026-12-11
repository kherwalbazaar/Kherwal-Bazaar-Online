import {
  createClient,
  type Session,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js"

const DEFAULT_SUPABASE_URL = "https://fwzdgblpujqddqdlhpdr.supabase.co"
const DEFAULT_SUPABASE_ANON_KEY =
  "sb_publishable_LsC3BfQJTZ0Ul4apZq-eQw_diJVu6Cl"

const cleanEnv = (val?: string): string =>
  (val || "").trim().replace(/^["']|["']$/g, "").trim()

const envUrl =
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) ||
  cleanEnv(process.env.SUPABASE_URL)
const envKey =
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
  cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)

const supabaseUrl = envUrl || DEFAULT_SUPABASE_URL
const supabaseAnonKey = envKey || DEFAULT_SUPABASE_ANON_KEY

function getJwtProjectRef(jwt: string): string | null {
  try {
    const parts = jwt.split(".")
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const json =
      typeof atob === "function"
        ? atob(base64)
        : Buffer.from(base64, "base64").toString("utf8")
    const parsed = JSON.parse(json) as { ref?: string }
    return parsed.ref || null
  } catch {
    return null
  }
}

function validateUrlAndKeyMatch(url: string, key: string): void {
  if (!envUrl || !envKey) {
    console.warn(
      "[Supabase] NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY missing in env; using project fwzdgblpujqddqdlhpdr fallback."
    )
  }
  try {
    const hostRef = new URL(url).hostname.split(".")[0]
    const jwtRef = getJwtProjectRef(key)
    if (jwtRef && hostRef && jwtRef !== hostRef) {
      console.error(
        `[Supabase] Configuration mismatch! URL project ref "${hostRef}" does not match API key ref "${jwtRef}".`
      )
    }
  } catch {
    console.error(`[Supabase] Invalid NEXT_PUBLIC_SUPABASE_URL: "${url}"`)
  }
}

validateUrlAndKeyMatch(supabaseUrl, supabaseAnonKey)

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey)
}

export function getSupabaseConfigInfo() {
  return {
    url: supabaseUrl,
    usingEnvUrl: Boolean(envUrl),
    usingEnvKey: Boolean(envKey),
  }
}

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: "no-store",
          }),
      },
    })
  : null

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment."
    )
  }
  return supabase
}

export function describeSupabaseError(
  error: unknown,
  fallback = "Supabase operation failed."
): string {
  if (!isSupabaseConfigured()) {
    return "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
  }
  const msg =
    error && typeof error === "object" && "message" in error
      ? String((error as { message?: unknown }).message || "")
      : typeof error === "string"
        ? error
        : ""
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code || "")
      : ""

  if (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("Could not find the table")
  ) {
    return "Supabase tables missing. Run supabase/online_admin_schema.sql in Supabase SQL Editor."
  }
  if (code === "42501" || msg.toLowerCase().includes("row-level security")) {
    return "Supabase RLS policy blocked this operation. Apply the policies from supabase/online_admin_schema.sql."
  }
  return msg || fallback
}

export function extractSupabaseUserProfile(user: User | null | undefined): {
  uid: string
  name: string
  email?: string
  phone: string
  photoUrl?: string
} | null {
  if (!user) return null
  const meta = (user.user_metadata || {}) as Record<string, unknown>
  const name = String(
    meta.full_name || meta.name || user.email?.split("@")[0] || "Kherwal Member"
  ).trim()
  const photoUrl =
    String(meta.avatar_url || meta.picture || "").trim() || undefined
  const email = user.email?.trim() || undefined
  const phone = user.phone?.trim() || ""
  return {
    uid: user.id,
    name,
    email,
    phone,
    photoUrl,
  }
}

async function isSupabaseGoogleProviderEnabled(): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
      cache: "no-store",
      signal: controller.signal,
    }).finally(() => clearTimeout(timer))
    if (!res.ok) return false
    const json = (await res.json()) as { external?: { google?: boolean } }
    return json?.external?.google === true
  } catch {
    return false
  }
}

export async function signInWithSupabaseGoogle(redirectPath = "/"): Promise<void> {
  const googleEnabled = await isSupabaseGoogleProviderEnabled()
  if (!googleEnabled) {
    throw new Error(
      "Google provider is not enabled in Supabase Auth yet."
    )
  }

  const client = getSupabaseClient()
  const origin = typeof window !== "undefined" ? window.location.origin : ""
  const redirectTo = origin
    ? `${origin}${redirectPath.startsWith("/") ? redirectPath : `/${redirectPath}`}`
    : undefined

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      ...(redirectTo ? { redirectTo } : {}),
      skipBrowserRedirect: true,
      // Always show Google's account chooser so the customer can pick which
      // Gmail account to continue with, even if only one is signed in.
      queryParams: { prompt: "select_account" },
    },
  })
  if (error) {
    console.error("[Supabase] Google OAuth failed:", error)
    throw new Error(describeSupabaseError(error, "Google sign-in failed."))
  }
  if (!data?.url) {
    throw new Error("Supabase did not return an OAuth redirect URL.")
  }
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem("kb_oauth_pending", "1")
    } catch {}
    window.location.assign(data.url)
  }
}

export async function signOutSupabaseAuth(): Promise<void> {
  if (!supabase) return
  try {
    await supabase.auth.signOut()
  } catch (err) {
    console.error("[Supabase] Sign out error:", err)
  }
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  if (!supabase) return null
  try {
    const { data } = await supabase.auth.getSession()
    return data?.session?.access_token || null
  } catch {
    return null
  }
}

export function subscribeSupabaseAuth(
  callback: (session: Session | null, event?: string) => void
): () => void {
  if (!supabase) {
    callback(null, "INITIAL_SESSION")
    return () => {}
  }

  void supabase.auth
    .getSession()
    .then(({ data, error }) => {
      if (error) {
        console.error("[Supabase] getSession error:", error)
        callback(null, "INITIAL_SESSION")
        return
      }
      callback(data?.session ?? null, "INITIAL_SESSION")
    })
    .catch((err) => {
      console.error("[Supabase] getSession exception:", err)
      callback(null, "INITIAL_SESSION")
    })

  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(session, event)
  })
  return () => data.subscription.unsubscribe()
}
