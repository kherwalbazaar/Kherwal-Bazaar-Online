"use client"

import Link from "next/link"
import {
  Search,
  ScanBarcode,
  Shirt,
  Sparkles,
  Smile,
  LayoutGrid,
  Gift,
} from "lucide-react"
import type { Product } from "@/lib/getProducts"
import { DEFAULT_CATEGORIES } from "@/lib/constants"
import { formatStructuredAddress } from "@/lib/address"
import type { SavedAddressOption } from "@/app/api/location/nearby/route"
import ProductCard from "./ProductCard"
import HeaderLocationPicker from "./HeaderLocationPicker"
import { useApp } from "./AppProvider"

type CategoryItem = {
  category: string
  categorySlug: string
  slug?: string
  image: string
}

export default function HomeClient({
  newArrivals,
  categories,
}: {
  newArrivals: Product[]
  categories: CategoryItem[]
}) {
  const { profile, updateProfile, savedAddresses, setDefaultAddress } = useApp()

  const mergedCategories = DEFAULT_CATEGORIES.map((def) => {
    const match = categories.find(
      (c) =>
        (c.categorySlug && c.categorySlug.toLowerCase() === def.id) ||
        (c.slug && c.slug.toLowerCase() === def.id) ||
        (c.category && c.category.toLowerCase().replace(/\s+/g, "-") === def.id)
    )
    return {
      ...def,
      image: def.image || (match ? match.image : ""),
    }
  })
  const quickShortcuts = [
    { label: "Man", href: "/category/man", categoryId: "man", icon: Shirt },
    { label: "Woman", href: "/category/women", categoryId: "women", icon: Sparkles },
    { label: "Kids", href: "/category/kids", categoryId: "kids", icon: Smile },
    { label: "More", href: "/category", icon: LayoutGrid },
  ]
  const selectedAddress =
    savedAddresses.find((address) => address.isDefault) ?? savedAddresses[0]
  const activeStructured = selectedAddress?.structuredAddress ?? profile.structuredAddress
  const initialLocation: SavedAddressOption | undefined = activeStructured?.village
    ? {
        label: `${activeStructured.village}, ${
          activeStructured.blockName || activeStructured.districtName || "Khunta"
        }`,
        village: activeStructured.village,
        block: activeStructured.blockName || "Khunta",
        blockId: activeStructured.blockId || "IN-B-3499",
        district: activeStructured.districtName || "Mayurbhanj",
        districtId: activeStructured.districtId || "IN-D-365",
        state: activeStructured.stateName || "Odisha",
        stateId: activeStructured.stateId || "IN-21",
        country: activeStructured.countryName || "India",
        countryId: activeStructured.countryId || "IN",
        pincode: activeStructured.pinCode || "757104",
        lat: 21.74,
        lng: 86.57,
      }
    : undefined

  const handleSelectLocation = (loc: SavedAddressOption) => {
    const nextStructured = {
      countryId: loc.countryId,
      countryName: loc.country,
      stateId: loc.stateId,
      stateName: loc.state,
      districtId: loc.districtId,
      districtName: loc.district,
      blockId: loc.blockId,
      blockName: loc.block,
      blockLgdCode: null,
      village: loc.village,
      fullAddress: "",
      pinCode: loc.pincode,
    }
    updateProfile({
      structuredAddress: nextStructured,
      address: formatStructuredAddress(nextStructured),
    })
  }

  return (
    <div className="max-w-md mx-auto min-h-screen brand-header-bg shadow-xl flex flex-col">
      {/* Top Search & Delivery Location */}
      <div className="px-4 pt-4 pb-4 flex items-center gap-2.5">
        <Link
          href="/search"
          className="flex-1 bg-white rounded-full h-10 px-3.5 flex items-center gap-2 text-[#6B7280] shadow-sm hover:shadow transition"
          aria-label="Search products"
        >
          <Search className="w-4 h-4 text-[#173B65] shrink-0" />
          <span className="text-xs text-[#6B7280] truncate">
            Search in Kherwal Bazaar
          </span>
          <ScanBarcode className="w-4 h-4 text-[#6B7280] ml-auto shrink-0" />
        </Link>
        <HeaderLocationPicker
          variant="header"
          initialLocation={initialLocation}
          onSelectLocation={handleSelectLocation}
          savedAddresses={savedAddresses}
          onSelectSavedAddress={setDefaultAddress}
          manageHref="/profile"
        />
      </div>

      {/* White Rounded Content Sheet */}
      <div className="flex-1 bg-[#F3F6F9] rounded-t-[28px] px-4 pt-5 pb-28 shadow-[0_-4px_24px_rgba(23,59,101,0.08)]">
        {/* 4 Quick Category Squares */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {quickShortcuts.map((item) => {
            const category = item.categoryId
              ? mergedCategories.find((cat) => cat.id === item.categoryId)
              : undefined
            const Icon = item.icon
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center group"
              >
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#F3F6F9] border border-[#E5E7EB] group-hover:border-[#173B65] shadow-xs flex items-center justify-center text-[#173B65] group-hover:text-white transition-all group-active:scale-95">
                  {category?.image ? (
                    <img
                      src={category.image}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Icon className="w-6 h-6 stroke-[1.8]" />
                  )}
                </div>
                <span className="text-[11px] font-semibold text-[#252B35] mt-1.5 text-center">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </div>

        {/* Promotional Banner */}
        <Link
          href="/new-arrivals"
          className="block mb-5 rounded-2xl overflow-hidden bg-[#173B65] p-4 text-white shadow-md relative"
        >
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/5" />
          <div className="absolute right-8 -bottom-8 w-20 h-20 rounded-full bg-[#087F5B]/30" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <Gift className="w-7 h-7 text-white" />
            </div>

            <div className="flex-1 min-w-0 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
                Kherwal Bazaar Special
              </div>
              <div className="text-sm font-bold leading-snug mt-0.5">
                Festive Shopping Gift
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1.5 bg-[#087F5B] px-2.5 py-0.5 rounded-lg shadow-sm">
                <span className="text-[10px] font-semibold uppercase">Offer</span>
                <span className="text-sm font-extrabold">₹1000+</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-2.5 pt-2 border-t border-white/15 overflow-hidden">
            <div className="animate-scroll whitespace-nowrap text-[11px] font-medium text-white/95">
              OFFER ଅଫର୍ OFFER ଦୀପାବଳୀ ଉପଲକ୍ଷେ 1000 ଟଙ୍କାର Shopping ଉପରେ ଆକର୍ଷଣୀୟ ଉପହାର । 🎉🎊
            </div>
          </div>
        </Link>

        {/* Recommended for you / New Arrivals */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#252B35]">
              Recommended for you
            </h2>
            <Link
              href="/new-arrivals"
              className="text-xs font-semibold text-[#173B65] hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.slug} product={p} compact />
            ))}
          </div>
        </section>

        {/* Shop By Category Grid Preview */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#252B35]">
              Shop By Category
            </h2>
            <Link
              href="/bazaar"
              className="text-xs font-semibold text-[#173B65] hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {mergedCategories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.id}`}
                className="bg-white rounded-xl p-1.5 border border-[#E5E7EB] shadow-xs hover:shadow-md hover:border-[#173B65]/30 transition flex flex-col"
              >
                <div className="aspect-square rounded-lg overflow-hidden bg-[#F3F6F9]">
                  {cat.image ? (
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#173B65] font-bold">
                      {cat.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="bg-[#173B65] text-white text-[11px] font-semibold py-1.5 px-1 rounded-lg text-center mt-1.5 truncate">
                  {cat.name}
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
