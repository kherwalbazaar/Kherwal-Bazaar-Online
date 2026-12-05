import type { ServerOrderRecord } from "./server/commerceStore"

export function buildWhatsAppOrderLink(name: string, price: number) {
  const phone = "9583252256"
  const msg = `Hii KHERWAL BAZAAR I want to order ${name} ₹${price}`
  const encoded = encodeURIComponent(msg)
  return `https://wa.me/91${phone}?text=${encoded}`
}

export function buildCartWhatsAppOrderUrl(
  items: Array<{
    name: string
    qty: number
    price: number
    sellingPrice?: number
  }>,
  profile: { name?: string; phone?: string; address?: string }
) {
  const total = items.reduce(
    (sum, item) => sum + (item.sellingPrice ?? item.price) * item.qty,
    0
  )
  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} x${item.qty} = ₹${(
        (item.sellingPrice ?? item.price) * item.qty
      ).toLocaleString()}`
  )
  const msg = [
    `Hello *KHERWAL BAZAAR*, I want to place an order:`,
    "",
    ...lines,
    "",
    `Total: *₹${total.toLocaleString()}*`,
    profile.name ? `Name: ${profile.name}` : "",
    profile.phone ? `Phone: ${profile.phone}` : "",
    profile.address ? `Address: ${profile.address}` : "",
  ]
    .filter(Boolean)
    .join("\n")

  return `https://wa.me/919583252256?text=${encodeURIComponent(msg)}`
}

export function buildOrderReceiptWhatsAppUrl(order: ServerOrderRecord) {
  const lines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} x${item.qty} = ₹${(
        (item.sellingPrice ?? item.price) * item.qty
      ).toLocaleString()}`
  )

  const isCod = order.paymentMode === "COD"

  const msg = [
    `*KHERWAL BAZAAR - ORDER RECEIPT*`,
    `Order ID: *${order.orderId}*`,
    `Order Status: ${order.orderStatus}`,
    `Payment Mode: ${isCod ? "Cash on Delivery" : "Online Prepaid (100%)"}`,
    `Payment Method: ${order.paymentMethod}`,
    order.advanceTransactionId
      ? `${isCod ? "Advance" : "Transaction"} / UTR ID: *${order.advanceTransactionId}*`
      : "",
    "",
    `*Items:*`,
    ...lines,
    "",
    `Product Price: ₹${order.subtotal.toLocaleString()}`,
    order.productDiscount > 0
      ? `Product Discount: -₹${order.productDiscount.toLocaleString()}`
      : "",
    order.couponDiscount > 0
      ? `Coupon Discount (${order.couponCode || ""}): -₹${order.couponDiscount.toLocaleString()}`
      : "",
    `Delivery Charges: ${order.deliveryCharge === 0 ? "Free" : `₹${order.deliveryCharge.toLocaleString()}`}`,
    order.platformFee > 0 ? `Platform Fee: ₹${order.platformFee.toLocaleString()}` : "",
    order.packagingFee > 0
      ? `Packaging Fee: ₹${order.packagingFee.toLocaleString()}`
      : "",
    `Final Total: *₹${order.finalTotal.toLocaleString()}*`,
    "",
    isCod
      ? `Advance Paid (${order.advancePercentage}%): *₹${order.advanceAmount.toLocaleString()}* (${order.advancePaymentStatus})`
      : `Paid Online: *₹${order.finalTotal.toLocaleString()}* (${order.paymentStatus})`,
    isCod
      ? `Remaining COD: *₹${order.remainingCodAmount.toLocaleString()}*`
      : `Remaining COD: ₹0`,
    "",
    `*Delivery Details:*`,
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}`,
    order.customer.note ? `Note: ${order.customer.note}` : "",
  ]
    .filter(Boolean)
    .join("\n")

  return `https://wa.me/919583252256?text=${encodeURIComponent(msg)}`
}
