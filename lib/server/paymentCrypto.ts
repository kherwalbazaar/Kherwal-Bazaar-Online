import crypto from "node:crypto"

// Server-only signing secret; never expose to client bundles.
const SERVER_SECRET =
  process.env.PAYMENT_WEBHOOK_SECRET ||
  process.env.PAYMENT_GATEWAY_SECRET ||
  "kbz_server_internal_hmac_secret_2026_v1"

export function signCheckoutIntent({
  orderId,
  amountPaise,
  currency,
  paymentMode,
}: {
  orderId: string
  amountPaise: number
  currency: string
  paymentMode: "ONLINE" | "COD"
}): string {
  const payload = `${orderId}|${amountPaise}|${currency}|${paymentMode}`
  return crypto
    .createHmac("sha256", SERVER_SECRET)
    .update(payload)
    .digest("hex")
}

export function verifyCheckoutIntent({
  orderId,
  amountPaise,
  currency,
  paymentMode,
  signature,
}: {
  orderId: string
  amountPaise: number
  currency: string
  paymentMode: "ONLINE" | "COD"
  signature: string
}): boolean {
  if (!signature || typeof signature !== "string") return false
  const expected = signCheckoutIntent({
    orderId,
    amountPaise,
    currency,
    paymentMode,
  })
  const a = Buffer.from(expected, "utf8")
  const b = Buffer.from(signature.trim(), "utf8")
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function signWebhookPayload(rawBody: string): string {
  return crypto
    .createHmac("sha256", SERVER_SECRET)
    .update(rawBody)
    .digest("hex")
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  if (!signatureHeader) return false
  const expected = signWebhookPayload(rawBody)
  const cleanHeader = signatureHeader.replace(/^sha256=/i, "").trim()
  const a = Buffer.from(expected, "utf8")
  const b = Buffer.from(cleanHeader, "utf8")
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}
