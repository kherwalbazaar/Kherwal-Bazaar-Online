"use client"

import Link from "next/link"
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Sparkles,
  MessageCircle,
  Phone,
  MapPin,
  Zap,
  Lock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { useApp } from "./AppProvider"
import OnlineCheckoutModal from "./OnlineCheckoutModal"
import ProfileAuthDialog from "./profile/ProfileAuthDialog"
import WhatsAppIcon from "./WhatsAppIcon"

export default function GlobalDrawers() {
  const {
    cart,
    cartTotal,
    updateQty,
    removeFromCart,
    clearCart,
    cartOpen,
    setCartOpen,
    setCheckoutItems,
    requireProfileForAction,
    notificationsOpen,
    setNotificationsOpen,
    messagesOpen,
    setMessagesOpen,
    authDialogOpen,
    setAuthDialogOpen,
    feedbackToast,
    dismissFeedbackToast,
  } = useApp()

  return (
    <>
      {/* Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px] flex justify-center items-end sm:items-center"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="brand-header-bg px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5" />
                <div>
                  <h2 className="font-bold text-base leading-tight">My Cart</h2>
                  <p className="text-[11px] text-white/80">
                    {cart.length} {cart.length === 1 ? "item" : "items"} in bag
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                aria-label="Close cart"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cart.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[#F3F6F9] text-[#173B65] flex items-center justify-center">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <div className="font-semibold text-[#252B35]">Your cart is empty</div>
                  <p className="text-xs text-[#6B7280] max-w-[230px] mx-auto">
                    Explore our latest collection and add items to place an online order.
                  </p>
                  <Link
                    href="/new-arrivals"
                    onClick={() => setCartOpen(false)}
                    className="inline-block bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition"
                  >
                    Browse Products
                  </Link>
                </div>
              ) : (
                cart.map((item) => {
                  const unitPrice = item.sellingPrice ?? item.price
                  return (
                    <div
                      key={item.slug}
                      className="flex items-start gap-3 bg-[#F3F6F9] border border-[#E5E7EB] rounded-2xl p-2.5"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover bg-white shrink-0 border border-[#E5E7EB]"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setCartOpen(false)}
                          className="text-xs font-semibold text-[#252B35] line-clamp-2 hover:text-[#173B65]"
                        >
                          {item.name}
                        </Link>
                        <div className="text-sm font-bold text-[#173B65] mt-0.5">
                          ₹{(unitPrice * item.qty).toLocaleString()}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQty(item.slug, item.qty - 1)}
                              className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#252B35] hover:bg-gray-50"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold w-5 text-center text-[#252B35]">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.slug, item.qty + 1)}
                              className="w-6 h-6 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#252B35] hover:bg-gray-50"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              requireProfileForAction(
                                "Complete your profile to proceed with Buy Now",
                                () => setCheckoutItems([item])
                              )
                            }
                            className="inline-flex items-center gap-1 bg-[#173B65] hover:bg-[#122E50] text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg shadow-sm transition active:scale-95"
                          >
                            <Zap className="w-3 h-3" />
                            Buy Now
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.slug)}
                        className="p-1.5 text-[#6B7280] hover:text-red-600 transition"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#E5E7EB] p-4 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6B7280]">Items Subtotal</span>
                  <span className="text-lg font-extrabold text-[#252B35]">
                    ₹{cartTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="px-3.5 py-3 rounded-xl border border-[#173B65] text-xs font-semibold text-[#173B65] hover:bg-[#F3F6F9] flex items-center justify-center transition"
                  >
                    View Cart
                  </Link>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="px-3.5 py-3 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#6B7280] hover:bg-[#F3F6F9] transition"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      requireProfileForAction(
                        "Complete your profile to proceed to Checkout",
                        () => setCheckoutItems(cart)
                      )
                    }
                    className="flex-1 bg-[#173B65] hover:bg-[#122E50] text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Checkout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Online-Only Checkout & Order Placed Confirmation Modal */}
      <OnlineCheckoutModal />

      {/* Customer Login Dialog (accessible across storefront & real-time auth settings) */}
      <ProfileAuthDialog open={authDialogOpen} onOpenChange={setAuthDialogOpen} />

      {/* Notifications / Offers Drawer */}
      {notificationsOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px] flex justify-center items-end sm:items-center"
          onClick={() => setNotificationsOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="brand-header-bg px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <h2 className="font-bold text-base">Offers & Updates</h2>
              </div>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
              <div className="p-3.5 rounded-2xl bg-[#E6F4EF] border border-[#087F5B]/20">
                <div className="text-xs font-bold text-[#087F5B]">Festive Shopping Offer 🎉</div>
                <p className="text-xs text-[#252B35] mt-1 leading-relaxed">
                  OFFER ଅଫର୍ OFFER ଦୀପାବଳୀ ଉପଲକ୍ଷେ 1000 ଟଙ୍କାର Shopping ଉପରେ ଆକର୍ଷଣୀୟ ଉପହାର ।
                </p>
              </div>
              <Link
                href="/new-arrivals"
                onClick={() => setNotificationsOpen(false)}
                className="block p-3.5 rounded-2xl bg-[#F3F6F9] hover:bg-[#E5E7EB]/60 transition"
              >
                <div className="text-xs font-bold text-[#252B35]">New Arrivals Just Dropped</div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  Check out the latest traditional & modern collections in Bahanada.
                </p>
              </Link>
              <Link
                href="/category"
                onClick={() => setNotificationsOpen(false)}
                className="block p-3.5 rounded-2xl bg-[#F3F6F9] hover:bg-[#E5E7EB]/60 transition"
              >
                <div className="text-xs font-bold text-[#252B35]">Traditional & Handloom Garments</div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  Explore Men&apos;s, Women&apos;s, Kids, T-Shirts, Blouses & Handloom Gamchhas.
                </p>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Messages / Contact Support Drawer */}
      {messagesOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px] flex justify-center items-end sm:items-center"
          onClick={() => setMessagesOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="brand-header-bg px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5" />
                <h2 className="font-bold text-base">Contact Kherwal Bazaar</h2>
              </div>
              <button
                type="button"
                onClick={() => setMessagesOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
                aria-label="Close contact"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#F3F6F9] border border-[#E5E7EB]">
                <MapPin className="w-5 h-5 text-[#173B65] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-[#252B35]">Store Location</div>
                  <div className="text-xs text-[#6B7280] mt-0.5">
                    Bahanada Village, Khunta, Mayurbhanj, Odisha - 757036
                  </div>
                </div>
              </div>

              <a
                href="tel:+919583252256"
                className="flex items-center gap-3 p-3 rounded-2xl border border-[#E5E7EB] hover:bg-[#F3F6F9] transition"
              >
                <Phone className="w-5 h-5 text-[#173B65]" />
                <div>
                  <div className="text-xs font-bold text-[#252B35]">Call Store</div>
                  <div className="text-xs text-[#6B7280]">+91 95832 52256</div>
                </div>
              </a>

              <a
                href="https://wa.me/919583252256?text=Hello%20KHERWAL%20BAZAAR%2C%20I%20need%20help%20with%20an%20order."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#087F5B] hover:bg-[#066749] text-white font-bold text-sm py-3 rounded-xl flex items-center justify-center gap-2 transition"
              >
                <WhatsAppIcon className="w-4 h-4" />
                Message on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Global Success / Error Popup Notification */}
      {feedbackToast && (
        <div
          key={feedbackToast.id}
          className="pointer-events-none fixed inset-x-0 top-5 sm:top-6 z-[110] flex justify-center px-4"
        >
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex items-center gap-3 max-w-sm w-full sm:w-auto rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xs animate-in fade-in slide-in-from-top-3 duration-200 ${
              feedbackToast.type === "success"
                ? "bg-white border-emerald-200 text-[#1F2937]"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                feedbackToast.type === "success"
                  ? "bg-emerald-100 text-[#087F5B]"
                  : "bg-red-100 text-red-600"
              }`}
            >
              {feedbackToast.type === "success" ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <AlertCircle className="w-5 h-5" />
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold leading-snug flex-1">
              {feedbackToast.message}
            </p>
            <button
              type="button"
              onClick={dismissFeedbackToast}
              aria-label="Dismiss notification"
              className="p-1 rounded-full text-[#6B7280] hover:text-[#252B35] hover:bg-black/5 transition shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
