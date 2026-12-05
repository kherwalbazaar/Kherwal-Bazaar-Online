"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ChevronRight,
  Wallet,
  PackageCheck,
  Heart,
  ShoppingBag,
  User,
  Plus,
  Pencil,
  Trash2,
  Check,
} from "lucide-react"
import { useApp } from "@/components/AppProvider"
import AddressForm from "@/components/AddressForm"
import AddressLabelBadge, { getAddressLabelIcon } from "@/components/AddressLabelBadge"
import {
  ADDRESS_LABELS,
  EMPTY_STRUCTURED_ADDRESS,
  validateStructuredAddress,
  type AddressLabel,
  type SavedAddress,
  type StructuredAddress,
} from "@/lib/address"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

export default function ProfilePage() {
  const {
    profile,
    updateProfile,
    savedAddresses,
    addSavedAddress,
    updateSavedAddress,
    deleteSavedAddress,
    setDefaultAddress,
    clearCart,
  } = useApp()

  const [profileOpen, setProfileOpen] = useState(false)
  const [addressModalOpen, setAddressModalOpen] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)
  const [infoModal, setInfoModal] = useState<"about" | "terms" | null>(null)

  // Account quick edit state
  const [accountName, setAccountName] = useState(profile.name)
  const [accountPhone, setAccountPhone] = useState(profile.phone)

  // Multi-address modal state
  const [addrLabel, setAddrLabel] = useState<AddressLabel>("Home")
  const [addrName, setAddrName] = useState("")
  const [addrPhone, setAddrPhone] = useState("")
  const [addrDefault, setAddrDefault] = useState(false)
  const [structuredInput, setStructuredInput] = useState<StructuredAddress>(
    EMPTY_STRUCTURED_ADDRESS
  )
  const [availability, setAvailability] = useState({
    hasStates: false,
    hasDistricts: false,
    hasBlocks: false,
  })
  const [formError, setFormError] = useState<string | null>(null)

  const openProfileEdit = () => {
    setAccountName(profile.name)
    setAccountPhone(profile.phone)
    setProfileOpen(true)
  }

  const saveAccount = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfile({
      name: accountName.trim() || "Kherwal Guest",
      phone: accountPhone.trim(),
    })
    setProfileOpen(false)
  }

  const openAddAddress = () => {
    setEditingAddressId(null)
    setAddrLabel(savedAddresses.length === 0 ? "Home" : "Office")
    setAddrName(profile.name === "Kherwal Guest" ? "" : profile.name)
    setAddrPhone(profile.phone || "")
    setAddrDefault(savedAddresses.length === 0)
    setStructuredInput({ ...EMPTY_STRUCTURED_ADDRESS })
    setFormError(null)
    setAddressModalOpen(true)
  }

  const openEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id)
    setAddrLabel(
      ADDRESS_LABELS.includes(addr.label as AddressLabel)
        ? (addr.label as AddressLabel)
        : "Other"
    )
    setAddrName(addr.recipientName)
    setAddrPhone(addr.phone)
    setAddrDefault(Boolean(addr.isDefault))
    setStructuredInput({
      ...EMPTY_STRUCTURED_ADDRESS,
      ...addr.structuredAddress,
    })
    setFormError(null)
    setAddressModalOpen(true)
  }

  const saveAddress = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!addrName.trim()) {
      setFormError("Please enter recipient full name.")
      return
    }
    const addrError = validateStructuredAddress(structuredInput, availability)
    if (addrError) {
      setFormError(addrError)
      return
    }
    const cleanPhone = addrPhone.replace(/\D/g, "")
    if (cleanPhone.length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.")
      return
    }

    const cleanStruct: StructuredAddress = {
      ...structuredInput,
      pinCode: structuredInput.pinCode.trim(),
    }

    if (editingAddressId) {
      updateSavedAddress(editingAddressId, {
        label: addrLabel,
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        structuredAddress: cleanStruct,
        isDefault: addrDefault,
      })
    } else {
      addSavedAddress({
        label: addrLabel,
        recipientName: addrName.trim(),
        phone: addrPhone.trim(),
        structuredAddress: cleanStruct,
        isDefault: addrDefault,
      })
    }
    setAddressModalOpen(false)
  }

  const handleReset = () => {
    updateProfile({
      name: "Kherwal Guest",
      phone: "",
      address: "Bahanada, Khunta, Mayurbhanj",
      structuredAddress: undefined,
      isMember: true,
    })
    clearCart()
  }

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* User Avatar */}
      <div className="px-4 pb-4 space-y-3">
        <div className="flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-full bg-white p-1 shadow-md flex items-center justify-center shrink-0">
            <div className="w-full h-full rounded-full bg-[#F3F6F9] flex items-center justify-center text-[#173B65]">
              <User className="w-8 h-8" />
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="text-white font-bold text-lg leading-tight truncate">
              {profile.name}
            </h1>
          </div>
        </div>
      </div>

      {/* White Rounded Content Sheet */}
      <div className="flex-1 bg-white rounded-t-[28px] px-5 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)] space-y-5">
        {/* Saved Delivery Addresses Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#252B35]">
              Saved Addresses ({savedAddresses.length})
            </h2>
            <button
              type="button"
              onClick={openAddAddress}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#173B65] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          {savedAddresses.length === 0 ? (
            <div className="rounded-2xl bg-[#F3F6F9] border border-dashed border-[#E5E7EB] p-4 text-center space-y-2">
              <p className="text-xs text-[#6B7280]">
                Save multiple delivery addresses like Home, Office, or Work for 1-tap checkout.
              </p>
              <button
                type="button"
                onClick={openAddAddress}
                className="inline-flex items-center gap-1.5 bg-[#173B65] hover:bg-[#122E50] text-white text-xs font-semibold px-4 py-2 rounded-full transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Delivery Address
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`rounded-2xl border p-3 transition ${
                    addr.isDefault
                      ? "bg-[#EEF3F8] border-[#173B65]"
                      : "bg-white border-[#E5E7EB] shadow-xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <AddressLabelBadge label={addr.label} />
                      {addr.isDefault && (
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-[#E6F4EF] text-[#087F5B]">
                          Default
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(addr.id)}
                          className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#173B65] hover:text-[#173B65] flex items-center gap-0.5"
                        >
                          <Check className="w-3 h-3" />
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditAddress(addr)}
                        className="p-1.5 text-[#6B7280] hover:text-[#173B65]"
                        aria-label={`Edit ${addr.label}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedAddress(addr.id)}
                        className="p-1.5 text-[#6B7280] hover:text-red-600"
                        aria-label={`Delete ${addr.label}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 space-y-0.5">
                    <div className="text-xs font-bold text-[#252B35]">
                      {addr.recipientName}
                      <span className="font-normal text-[#6B7280]">
                        {" "}
                        • {addr.phone}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] leading-relaxed">
                      {addr.formattedAddress}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Services */}
        <div>
          <h2 className="text-sm font-bold text-[#252B35]">My Services</h2>
          <div className="grid grid-cols-4 gap-2 mt-3 text-center">
            <Link
              href="/cart"
              className="flex flex-col items-center gap-1.5 py-1 group"
            >
              <Wallet className="w-6 h-6 text-[#6B7280] group-hover:text-[#173B65] stroke-[1.6] transition" />
              <span className="text-[11px] text-[#252B35] font-medium">My Cart</span>
            </Link>

            <Link
              href="/orders"
              className="flex flex-col items-center gap-1.5 py-1 group"
            >
              <PackageCheck className="w-6 h-6 text-[#6B7280] group-hover:text-[#173B65] stroke-[1.6] transition" />
              <span className="text-[11px] text-[#252B35] font-medium">My Orders</span>
            </Link>

            <Link
              href="/wishlist"
              className="flex flex-col items-center gap-1.5 py-1 group"
            >
              <Heart className="w-6 h-6 text-[#6B7280] group-hover:text-[#173B65] stroke-[1.6] transition" />
              <span className="text-[11px] text-[#252B35] font-medium">Wishlist</span>
            </Link>

            <Link
              href="/bazaar"
              className="flex flex-col items-center gap-1.5 py-1 group"
            >
              <ShoppingBag className="w-6 h-6 text-[#6B7280] group-hover:text-[#173B65] stroke-[1.6] transition" />
              <span className="text-[11px] text-[#252B35] font-medium">Shop All</span>
            </Link>
          </div>
        </div>

        {/* Settings List */}
        <div>
          <h2 className="text-sm font-bold text-[#252B35] mb-1">Settings</h2>
          <div className="divide-y divide-[#E5E7EB]">
            <button
              type="button"
              onClick={openProfileEdit}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>Edit Account Name &amp; Phone</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>

            <Link
              href="/category"
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>Browse All Categories</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </Link>

            <Link
              href="/admin/login"
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>Admin Portal</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </Link>
          </div>
        </div>

        {/* Others List */}
        <div>
          <h2 className="text-sm font-bold text-[#252B35] mb-1">Others</h2>
          <div className="divide-y divide-[#E5E7EB]">
            <Link
              href="/new-arrivals"
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>New Arrivals</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </Link>

            <a
              href="https://wa.me/919583252256?text=Hello%20KHERWAL%20BAZAAR"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>Contact Us</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </a>

            <button
              type="button"
              onClick={() => setInfoModal("about")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>Information</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>

            <button
              type="button"
              onClick={() => setInfoModal("terms")}
              className="w-full py-3 flex items-center justify-between text-xs font-medium text-[#252B35] hover:text-[#173B65] transition"
            >
              <span>Terms &amp; Conditions</span>
              <ChevronRight className="w-4 h-4 text-[#6B7280]" />
            </button>
          </div>
        </div>

        {/* Destructive Sign Out / Reset Action */}
        <div className="pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold text-sm py-3 rounded-full shadow-sm transition active:scale-[0.99]"
          >
            Sign Out / Reset
          </button>
        </div>
      </div>

      {/* Edit Account Dialog */}
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-[#173B65]">Edit Account</DialogTitle>
            <DialogDescription>
              Update your default display name and mobile number.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveAccount} className="space-y-3">
            <div>
              <label
                htmlFor="account-name"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Full Name
              </label>
              <input
                id="account-name"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="Your name"
              />
            </div>
            <div>
              <label
                htmlFor="account-phone"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Mobile Number
              </label>
              <input
                id="account-phone"
                type="tel"
                value={accountPhone}
                onChange={(e) => setAccountPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="10-digit mobile number"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              Save Account
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Saved Address Dialog */}
      <Dialog open={addressModalOpen} onOpenChange={setAddressModalOpen}>
        <DialogContent className="max-w-md rounded-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[#173B65]">
              {editingAddressId ? "Edit Saved Address" : "Add Delivery Address"}
            </DialogTitle>
            <DialogDescription>
              Save Home, Office, Work or Other addresses for quick online checkout.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveAddress} className="space-y-3">
            <div>
              <span className="block text-[11px] font-semibold text-[#252B35] mb-1.5">
                Address Label <span className="text-red-500">*</span>
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {ADDRESS_LABELS.map((tag) => {
                  const Icon = getAddressLabelIcon(tag)
                  const active = addrLabel === tag
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setAddrLabel(tag)}
                      className={`py-2 px-1 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                        active
                          ? "bg-[#173B65] text-white border-[#173B65] shadow-xs"
                          : "bg-[#F3F6F9] text-[#252B35] border-[#E5E7EB] hover:border-[#173B65]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tag}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-addr-name"
                className="block text-[11px] font-semibold text-[#252B35] mb-1"
              >
                Recipient Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="modal-addr-name"
                type="text"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] focus:bg-white focus:border-[#173B65] outline-none"
                placeholder="Recipient name"
                required
              />
            </div>

            <AddressForm
              value={structuredInput}
              onChange={setStructuredInput}
              phone={addrPhone}
              onPhoneChange={setAddrPhone}
              showPhone
              onAvailabilityChange={setAvailability}
            />

            <label className="flex items-center gap-2 text-xs text-[#252B35] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={addrDefault}
                onChange={(e) => setAddrDefault(e.target.checked)}
                className="rounded border-[#E5E7EB] text-[#173B65] focus:ring-[#173B65]"
              />
              <span>Set as default delivery address</span>
            </label>

            {formError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-[#173B65] hover:bg-[#122E50] text-white font-semibold py-2.5 rounded-xl text-sm transition"
            >
              {editingAddressId ? "Update Address" : "Save Address"}
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Info / Terms Dialog */}
      <Dialog open={!!infoModal} onOpenChange={(o) => !o && setInfoModal(null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-[#173B65]">
              {infoModal === "about" ? "About Kherwal Bazaar" : "Terms & Conditions"}
            </DialogTitle>
          </DialogHeader>
          <div className="text-xs text-gray-600 leading-relaxed space-y-2">
            {infoModal === "about" ? (
              <>
                <p>
                  <strong>KHERWAL BAZAAR</strong> is an online garments &amp; fashion shopping store based in Bahanada, Khunta, Mayurbhanj, Odisha.
                </p>
                <p>
                  We offer curated traditional handloom wear, casual T-shirts, ethnic blouses, bags, and modern apparel with convenient online ordering.
                </p>
              </>
            ) : (
              <>
                <p>
                  Orders can be placed via Online Payment (Free Delivery) or Cash on Delivery (20% COD handling, platform &amp; GST charges payable upfront) at Kherwal Bazaar, Bahanada, Khunta, Mayurbhanj.
                </p>
                <p>
                  Product availability and delivery timelines depend on location and stock status.
                </p>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
