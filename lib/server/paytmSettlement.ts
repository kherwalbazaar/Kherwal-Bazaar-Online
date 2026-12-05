import {
  findOrderByAnyId,
  verifyAndProcessPayment,
  type ServerOrderRecord,
} from "./commerceStore"
import { verifyCheckoutIntent } from "./paymentCrypto"
import { fetchPaytmTransactionStatus, type PaytmStatusResult } from "./paytm"

export async function settleOrderWithPaytmStatus({
  anyOrderId,
  signature,
  skipIntentSignature = false,
}: {
  anyOrderId: string
  signature?: string
  skipIntentSignature?: boolean
}): Promise<{
  status: "PAID" | "PENDING" | "FAILED"
  order: ServerOrderRecord
  paytmStatus: PaytmStatusResult
}> {
  const order = await findOrderByAnyId(anyOrderId)
  if (!order) {
    throw new Error(`Order "${anyOrderId}" not found.`)
  }

  if (!skipIntentSignature) {
    const validSig = verifyCheckoutIntent({
      orderId: order.orderId,
      amountPaise: order.advanceAmountPaise,
      currency: "INR",
      paymentMode: order.paymentMode,
      signature: signature || "",
    })
    if (!validSig) {
      throw new Error("Invalid payment session signature.")
    }
  }

  const targetPaytmOrderId =
    (anyOrderId !== order.orderId ? anyOrderId : order.paytmOrderId) ||
    order.orderId

  // Already confirmed in store — return idempotently
  if (order.advancePaymentStatus === "PAID") {
    return {
      status: "PAID",
      order,
      paytmStatus: {
        resultStatus: "TXN_SUCCESS",
        resultCode: "01",
        resultMsg: "Payment already verified",
        txnId: order.advanceTransactionId || "",
        bankTxnId: order.paytmBankTxnId || "",
        orderId: targetPaytmOrderId,
        txnAmount: order.advanceAmount.toFixed(2),
        mid: "",
        paymentMode: order.paytmPaymentMode || "PAYTM",
        gatewayName: "PAYTM",
        raw: null,
      },
    }
  }

  const paytmStatus = await fetchPaytmTransactionStatus(targetPaytmOrderId)

  if (paytmStatus.resultStatus === "TXN_SUCCESS") {
    const txnAmountPaise = Math.round(Number(paytmStatus.txnAmount) * 100)
    if (!Number.isFinite(txnAmountPaise) || txnAmountPaise !== order.advanceAmountPaise) {
      await verifyAndProcessPayment({
        orderId: order.orderId,
        transactionId: paytmStatus.txnId || undefined,
        amountPaise: order.advanceAmountPaise,
        currency: "INR",
        outcome: "FAILED",
        failureReason: `Paytm amount mismatch: expected ₹${order.advanceAmount}, got ₹${paytmStatus.txnAmount}.`,
        verifiedBy: "PAYTM_GATEWAY",
        skipIntentSignature: true,
        paytmOrderId: targetPaytmOrderId,
        paytmBankTxnId: paytmStatus.bankTxnId,
        paytmPaymentMode: paytmStatus.paymentMode,
      })
      throw new Error(
        `Paytm amount mismatch: expected ₹${order.advanceAmount}, got ₹${paytmStatus.txnAmount}.`
      )
    }

    const result = await verifyAndProcessPayment({
      orderId: order.orderId,
      transactionId: paytmStatus.txnId || targetPaytmOrderId,
      amountPaise: txnAmountPaise,
      currency: "INR",
      outcome: "SUCCESS",
      verifiedBy: "PAYTM_GATEWAY",
      skipIntentSignature: true,
      paytmOrderId: targetPaytmOrderId,
      paytmBankTxnId: paytmStatus.bankTxnId,
      paytmPaymentMode: paytmStatus.paymentMode,
    })

    return {
      status: "PAID",
      order: result.order,
      paytmStatus,
    }
  }

  if (paytmStatus.resultStatus === "PENDING") {
    return {
      status: "PENDING",
      order,
      paytmStatus,
    }
  }

  const failedResult = await verifyAndProcessPayment({
    orderId: order.orderId,
    transactionId: paytmStatus.txnId || undefined,
    amountPaise: order.advanceAmountPaise,
    currency: "INR",
    outcome: "FAILED",
    failureReason:
      paytmStatus.resultMsg || "Paytm payment was not completed.",
    verifiedBy: "PAYTM_GATEWAY",
    skipIntentSignature: true,
    paytmOrderId: targetPaytmOrderId,
    paytmBankTxnId: paytmStatus.bankTxnId,
    paytmPaymentMode: paytmStatus.paymentMode,
  })

  return {
    status: "FAILED",
    order: failedResult.order,
    paytmStatus,
  }
}
