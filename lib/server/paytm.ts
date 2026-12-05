import PaytmChecksum from "paytmchecksum"

export type PaytmEnvironment = "staging" | "production"

export type PaytmRuntimeConfig = {
  configured: boolean
  mid: string
  merchantKey: string
  website: string
  environment: PaytmEnvironment
  host: string
  callbackUrl?: string
}

export function getPaytmConfig(origin?: string): PaytmRuntimeConfig {
  const mid = (process.env.PAYTM_MID || "").trim()
  const merchantKey = (process.env.PAYTM_MERCHANT_KEY || "").trim()
  const envRaw = (process.env.PAYTM_ENV || "").trim().toLowerCase()
  const isProd =
    envRaw === "production" ||
    envRaw === "prod" ||
    process.env.PAYTM_HOST?.includes("secure.paytmpayments.com") === true ||
    process.env.PAYTM_HOST?.includes("securegw.paytm.in") === true

  const environment: PaytmEnvironment = isProd ? "production" : "staging"
  const host = (
    process.env.PAYTM_HOST ||
    (isProd ? "secure.paytmpayments.com" : "securestage.paytmpayments.com")
  )
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")

  const website = (
    process.env.PAYTM_WEBSITE || (isProd ? "DEFAULT" : "WEBSTAGING")
  ).trim()

  const explicitCallback = (process.env.PAYTM_CALLBACK_URL || "").trim()
  const callbackUrl =
    explicitCallback ||
    (origin ? `${origin.replace(/\/+$/, "")}/api/payments/paytm/callback` : undefined)

  return {
    configured: Boolean(mid && merchantKey),
    mid,
    merchantKey,
    website,
    environment,
    host,
    callbackUrl,
  }
}

export function getPublicPaytmStatus() {
  const cfg = getPaytmConfig()
  return {
    configured: cfg.configured,
    environment: cfg.environment,
    host: cfg.host,
    website: cfg.website,
  }
}

export async function initiatePaytmTransaction({
  paytmOrderId,
  amountRupees,
  customerId,
  customerPhone,
  customerName,
  origin,
}: {
  paytmOrderId: string
  amountRupees: number
  customerId: string
  customerPhone?: string
  customerName?: string
  origin: string
}): Promise<{
  mid: string
  orderId: string
  txnToken: string
  amount: string
  host: string
  website: string
  callbackUrl: string
  environment: PaytmEnvironment
}> {
  const cfg = getPaytmConfig(origin)
  if (!cfg.configured || !cfg.callbackUrl) {
    throw new Error(
      "Paytm Payment Gateway is not configured. Please set PAYTM_MID and PAYTM_MERCHANT_KEY on the server."
    )
  }

  const amountStr = Number(amountRupees).toFixed(2)
  const cleanPhone = (customerPhone || "").replace(/\D/g, "").slice(-10)

  const body: Record<string, unknown> = {
    requestType: "Payment",
    mid: cfg.mid,
    websiteName: cfg.website,
    orderId: paytmOrderId,
    callbackUrl: cfg.callbackUrl,
    txnAmount: {
      value: amountStr,
      currency: "INR",
    },
    userInfo: {
      custId: customerId || `CUST_${paytmOrderId}`,
      ...(cleanPhone.length === 10 ? { mobile: cleanPhone } : {}),
      ...(customerName ? { firstName: customerName.trim().slice(0, 60) } : {}),
    },
  }

  const signature = await PaytmChecksum.generateSignature(
    JSON.stringify(body),
    cfg.merchantKey
  )

  const endpoint = `https://${cfg.host}/theia/api/v1/initiateTransaction?mid=${encodeURIComponent(
    cfg.mid
  )}&orderId=${encodeURIComponent(paytmOrderId)}`

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      body,
      head: { signature },
    }),
    cache: "no-store",
  })

  const data = await res.json().catch(() => null)
  const resultInfo = data?.body?.resultInfo
  const txnToken = data?.body?.txnToken

  if (!res.ok || !txnToken || resultInfo?.resultStatus !== "S") {
    const errMsg =
      resultInfo?.resultMsg ||
      data?.message ||
      `Paytm initiateTransaction failed (HTTP ${res.status})`
    throw new Error(errMsg)
  }

  return {
    mid: cfg.mid,
    orderId: paytmOrderId,
    txnToken,
    amount: amountStr,
    host: cfg.host,
    website: cfg.website,
    callbackUrl: cfg.callbackUrl,
    environment: cfg.environment,
  }
}

export type PaytmStatusResult = {
  resultStatus: "TXN_SUCCESS" | "TXN_FAILURE" | "PENDING" | string
  resultCode: string
  resultMsg: string
  txnId: string
  bankTxnId: string
  orderId: string
  txnAmount: string
  mid: string
  paymentMode: string
  gatewayName: string
  raw: unknown
}

export async function fetchPaytmTransactionStatus(
  paytmOrderId: string
): Promise<PaytmStatusResult> {
  const cfg = getPaytmConfig()
  if (!cfg.configured) {
    throw new Error("Paytm Payment Gateway credentials are not configured.")
  }

  const body = {
    mid: cfg.mid,
    orderId: paytmOrderId,
  }

  const signature = await PaytmChecksum.generateSignature(
    JSON.stringify(body),
    cfg.merchantKey
  )

  const endpoint = `https://${cfg.host}/v3/order/status`
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      body,
      head: { signature },
    }),
    cache: "no-store",
  })

  const data = await res.json().catch(() => null)
  const respBody = data?.body
  const resultInfo = respBody?.resultInfo

  if (!res.ok || !respBody || !resultInfo) {
    throw new Error(
      resultInfo?.resultMsg ||
        `Unable to fetch Paytm transaction status (HTTP ${res.status})`
    )
  }

  if (respBody.mid && String(respBody.mid).trim() !== cfg.mid) {
    throw new Error("Paytm merchant ID (MID) mismatch in status response.")
  }

  return {
    resultStatus: String(resultInfo.resultStatus || "PENDING"),
    resultCode: String(resultInfo.resultCode || ""),
    resultMsg: String(resultInfo.resultMsg || ""),
    txnId: String(respBody.txnId || ""),
    bankTxnId: String(respBody.bankTxnId || ""),
    orderId: String(respBody.orderId || paytmOrderId),
    txnAmount: String(respBody.txnAmount || "0"),
    mid: String(respBody.mid || cfg.mid),
    paymentMode: String(respBody.paymentMode || "PAYTM"),
    gatewayName: String(respBody.gatewayName || "PAYTM"),
    raw: data,
  }
}

export async function verifyPaytmChecksum(
  params: Record<string, string> | string,
  checksumHash: string
): Promise<boolean> {
  const cfg = getPaytmConfig()
  if (!cfg.configured || !checksumHash) return false
  const result = await PaytmChecksum.verifySignature(
    params,
    cfg.merchantKey,
    checksumHash
  )
  return Boolean(result)
}
