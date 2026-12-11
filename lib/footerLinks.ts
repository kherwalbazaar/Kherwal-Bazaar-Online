import { supabase } from "@/lib/supabaseClient"

export type FooterSocialPlatform =
  | "whatsapp"
  | "playstore"
  | "website"
  | "youtube"
  | "instagram"
  | "facebook"
  | "telegram"
  | "x"
  | "custom"

export type FooterSocialVisibility = "all" | "website" | "apk"

export type FooterSocialLinkConfig = {
  id: string
  platform: FooterSocialPlatform
  label: string
  tooltip: string
  url: string
  iconType: "preset" | "image"
  iconUrl?: string
  visibility: FooterSocialVisibility
  isActive: boolean
  sortOrder: number
}

const VALID_PLATFORMS = new Set<FooterSocialPlatform>([
  "whatsapp",
  "playstore",
  "website",
  "youtube",
  "instagram",
  "facebook",
  "telegram",
  "x",
  "custom",
])

const VALID_VISIBILITY = new Set<FooterSocialVisibility>(["all", "website", "apk"])
const FALLBACK_ROW_ID = "online_social_links"

function normalizeConfiguredUrl(raw?: string): string {
  const trimmed = (raw || "").trim()
  if (!trimmed || trimmed === "#") return ""
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return trimmed
  }
  return ""
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false
  const code = "code" in error ? String((error as { code?: unknown }).code || "") : ""
  const message =
    "message" in error ? String((error as { message?: unknown }).message || "") : ""
  const lower = message.toLowerCase()
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    message.includes("Could not find the table") ||
    lower.includes("does not exist")
  )
}

/**
 * Centralized fallback footer destination URLs.
 * Live links created in Admin Panel -> Online -> Social Media override these
 * automatically via Supabase.
 */
export const FOOTER_LINK_URLS = {
  website: normalizeConfiguredUrl(
    process.env.NEXT_PUBLIC_WEBSITE_URL || "https://kherwalbazaar.in"
  ),
  whatsapp: normalizeConfiguredUrl(
    process.env.NEXT_PUBLIC_WHATSAPP_URL ||
      "https://wa.me/919583252256?text=Hello%20KHERWAL%20BAZAAR%2C%20I%20need%20assistance."
  ),
  playstore: normalizeConfiguredUrl(
    process.env.NEXT_PUBLIC_PLAY_STORE_URL ||
      process.env.NEXT_PUBLIC_ANDROID_APK_URL ||
      "https://play.google.com/store/apps/details?id=com.kherwalbazaar.app"
  ),
  youtube: normalizeConfiguredUrl(
    process.env.NEXT_PUBLIC_YOUTUBE_URL || "https://www.youtube.com/@kherwalbazaar"
  ),
  instagram: normalizeConfiguredUrl(
    process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://www.instagram.com/kherwalbazaar/"
  ),
  facebook: normalizeConfiguredUrl(
    process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com/kherwalbazaar/"
  ),
} as const

export function getDefaultFooterSocialLinks(): FooterSocialLinkConfig[] {
  return [
    {
      id: "social-whatsapp-default",
      platform: "whatsapp",
      label: "WhatsApp",
      tooltip: "Chat with us on WhatsApp",
      url: FOOTER_LINK_URLS.whatsapp,
      iconType: "preset",
      visibility: "all",
      isActive: Boolean(FOOTER_LINK_URLS.whatsapp),
      sortOrder: 0,
    },
    {
      id: "social-website-default",
      platform: "website",
      label: "Website",
      tooltip: "Open Kherwal Bazaar Website",
      url: FOOTER_LINK_URLS.website,
      iconType: "preset",
      visibility: "all",
      isActive: Boolean(FOOTER_LINK_URLS.website),
      sortOrder: 1,
    },
    {
      id: "social-playstore-default",
      platform: "playstore",
      label: "Google Play",
      tooltip: "Get Kherwal Bazaar on Google Play",
      url: FOOTER_LINK_URLS.playstore,
      iconType: "preset",
      visibility: "all",
      isActive: Boolean(FOOTER_LINK_URLS.playstore),
      sortOrder: 2,
    },
    {
      id: "social-youtube-default",
      platform: "youtube",
      label: "YouTube",
      tooltip: "Visit our official YouTube channel",
      url: FOOTER_LINK_URLS.youtube,
      iconType: "preset",
      visibility: "all",
      isActive: Boolean(FOOTER_LINK_URLS.youtube),
      sortOrder: 3,
    },
    {
      id: "social-instagram-default",
      platform: "instagram",
      label: "Instagram",
      tooltip: "Follow us on Instagram",
      url: FOOTER_LINK_URLS.instagram,
      iconType: "preset",
      visibility: "all",
      isActive: Boolean(FOOTER_LINK_URLS.instagram),
      sortOrder: 4,
    },
    {
      id: "social-facebook-default",
      platform: "facebook",
      label: "Facebook",
      tooltip: "Follow us on Facebook",
      url: FOOTER_LINK_URLS.facebook,
      iconType: "preset",
      visibility: "all",
      isActive: Boolean(FOOTER_LINK_URLS.facebook),
      sortOrder: 5,
    },
  ]
}

function normalizeRemoteLink(
  raw: Record<string, unknown>,
  index: number
): FooterSocialLinkConfig {
  const rawPlatform = String(raw.platform || "custom").toLowerCase() as FooterSocialPlatform
  const platform: FooterSocialPlatform = VALID_PLATFORMS.has(rawPlatform)
    ? rawPlatform
    : "custom"
  const rawVis = String(raw.visibility || "all").toLowerCase() as FooterSocialVisibility
  const visibility: FooterSocialVisibility = VALID_VISIBILITY.has(rawVis)
    ? rawVis
    : "all"
  const iconType =
    raw.icon_type === "image" || raw.iconType === "image" ? "image" : "preset"
  const label = String(raw.name || raw.label || "Link").trim() || "Link"

  return {
    id: String(raw.id || `social-${index}`),
    platform,
    label,
    tooltip: String(raw.tooltip || label).trim(),
    url: normalizeConfiguredUrl(String(raw.url || "")),
    iconType,
    iconUrl: String(raw.icon_url ?? raw.iconUrl ?? "").trim(),
    visibility,
    isActive:
      typeof raw.is_active === "boolean"
        ? raw.is_active
        : typeof raw.isActive === "boolean"
          ? raw.isActive
          : true,
    sortOrder: Number.isFinite(Number(raw.sort_order ?? raw.sortOrder))
      ? Number(raw.sort_order ?? raw.sortOrder)
      : index,
  }
}

export async function fetchFooterSocialLinks(): Promise<FooterSocialLinkConfig[]> {
  if (!supabase) return getDefaultFooterSocialLinks()

  try {
    const { data, error } = await supabase
      .from("online_social_links")
      .select("*")
      .order("sort_order", { ascending: true })

    if (!error) {
      if (!Array.isArray(data) || data.length === 0) {
        return getDefaultFooterSocialLinks()
      }
      return data
        .map((row, idx) => normalizeRemoteLink(row as Record<string, unknown>, idx))
        .sort((a, b) => a.sortOrder - b.sortOrder)
    }

    if (!isMissingTableError(error)) {
      return getDefaultFooterSocialLinks()
    }

    const { data: fbData, error: fbError } = await supabase
      .from("shop_settings")
      .select("id, shop")
      .eq("id", FALLBACK_ROW_ID)
      .maybeSingle()

    if (fbError || !fbData?.shop || typeof fbData.shop !== "object") {
      return getDefaultFooterSocialLinks()
    }

    const rawList = Array.isArray((fbData.shop as { links?: unknown }).links)
      ? ((fbData.shop as { links: unknown[] }).links)
      : []
    if (rawList.length === 0) return getDefaultFooterSocialLinks()

    return rawList
      .map((row, idx) =>
        normalizeRemoteLink((row || {}) as Record<string, unknown>, idx)
      )
      .sort((a, b) => a.sortOrder - b.sortOrder)
  } catch {
    return getDefaultFooterSocialLinks()
  }
}

export function subscribeFooterSocialLinksRealtime(onChange: () => void): () => void {
  if (!supabase) return () => {}

  const channel = supabase
    .channel("storefront-footer-social-links")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "online_social_links" },
      () => onChange()
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "shop_settings",
        filter: `id=eq.${FALLBACK_ROW_ID}`,
      },
      () => onChange()
    )
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}

/**
 * Detects whether the app is currently running inside an Android APK wrapper
 * (Android WebView, TWA, Capacitor, Cordova, or React Native WebView).
 */
export function isOpenedInAndroidApk(): boolean {
  if (typeof window === "undefined") return false
  try {
    const win = window as unknown as Record<string, unknown>
    const ua = navigator.userAgent || ""
    const isAndroid = /\bAndroid\b/i.test(ua)

    if (
      typeof win.Android !== "undefined" ||
      typeof win.ReactNativeWebView !== "undefined" ||
      typeof win.cordova !== "undefined" ||
      typeof win.Median !== "undefined" ||
      Boolean(
        (win.Capacitor as { isNativePlatform?: () => boolean } | undefined)
          ?.isNativePlatform?.()
      )
    ) {
      return isAndroid || typeof win.Android !== "undefined"
    }

    if (document.referrer?.startsWith("android-app://")) {
      return true
    }

    if (isAndroid) {
      if (/\bwv\b/i.test(ua) || /; wv\)/i.test(ua)) {
        return true
      }
      if (/Version\/\d+\.\d+\s+Chrome\//i.test(ua) && !/\bEdgA?\//i.test(ua)) {
        return true
      }
      if (window.matchMedia?.("(display-mode: standalone)")?.matches) {
        return true
      }
    }

    const params = new URLSearchParams(window.location.search)
    const appParam = (params.get("app") || params.get("source") || "").toLowerCase()
    if (appParam === "android" || appParam === "android_apk" || appParam === "apk") {
      return true
    }
  } catch {
    return false
  }
  return false
}

export function filterActiveFooterSocialLinks(
  links: FooterSocialLinkConfig[],
  isAndroidApk: boolean
): FooterSocialLinkConfig[] {
  return links.filter((item) => {
    if (!item.isActive || !item.url) return false
    if (item.visibility === "website" && isAndroidApk) return false
    if (item.visibility === "apk" && !isAndroidApk) return false
    return true
  })
}
