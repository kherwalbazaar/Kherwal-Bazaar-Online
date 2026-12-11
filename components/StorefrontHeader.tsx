"use client"

import Link from "next/link"
import { QrCode, Search } from "lucide-react"
import { formatStructuredAddress } from "@/lib/address"
import type { SavedAddressOption } from "@/app/api/location/nearby/route"
import { useApp } from "./AppProvider"
import HeaderLocationPicker from "./HeaderLocationPicker"

export default function StorefrontHeader({
  showSearch = true,
  showLocation = true,
}: {
  showSearch?: boolean
  showLocation?: boolean
}) {
  const {
    profile,
    updateProfile,
    savedAddresses,
    setDefaultAddress,
    isAuthenticated,
  } = useApp()

  const selectedAddress = isAuthenticated
    ? (savedAddresses.find((address) => address.isDefault) ?? savedAddresses[0])
    : undefined
  const activeStructured = isAuthenticated
    ? (selectedAddress?.structuredAddress ?? profile.structuredAddress)
    : undefined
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
    if (!isAuthenticated) return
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
    <header
      className={
        !showSearch && !showLocation
          ? "flex items-center justify-start px-4 py-2"
          : "space-y-3 px-4 pt-3 pb-1"
      }
    >
      <div
        className={`flex items-center gap-3 ${
          showLocation ? "justify-between" : "justify-start"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/icons/icon-192x192.png"
            alt="Kherwal Bazaar logo"
            className="h-10 w-10 shrink-0 rounded-full border border-white/40 bg-white object-cover shadow-sm"
          />
          <h1 className="min-w-0 truncate text-lg font-extrabold tracking-tight text-white">
            Kherwal Bazaar
          </h1>
        </div>
        {showLocation && (
          <HeaderLocationPicker
            variant="header"
            initialLocation={initialLocation}
            onSelectLocation={handleSelectLocation}
            savedAddresses={isAuthenticated ? savedAddresses : []}
            onSelectSavedAddress={setDefaultAddress}
            manageHref="/profile"
          />
        )}
      </div>
      {showSearch && (
        <Link
          href="/search"
          className="-mx-4 flex h-12 items-center gap-3 bg-white px-3.5 text-[#6B7280] shadow-sm transition hover:shadow-md"
          aria-label="Search products"
        >
          <Search className="h-4 w-4 shrink-0 text-[#173B65]" />
          <span className="flex-1 truncate text-xs">
            Search in Kherwal Bazaar
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF3F8] text-[#173B65]">
            <QrCode className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
        </Link>
      )}
    </header>
  )
}
