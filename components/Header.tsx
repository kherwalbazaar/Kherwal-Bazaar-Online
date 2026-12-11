"use client"

import Link from "next/link"
import { MapPin, Search } from "lucide-react"
import { useApp } from "./AppProvider"

export default function Header({ title = "KHERWAL BAZAAR" }: { title?: string }) {
  const { profile, savedAddresses, isAuthenticated } = useApp()
  const defaultAddress = isAuthenticated
    ? (savedAddresses.find((address) => address.isDefault) ?? savedAddresses[0])
    : undefined
  const structuredAddress = isAuthenticated
    ? (defaultAddress?.structuredAddress ?? profile.structuredAddress)
    : undefined

  const locationName = isAuthenticated
    ? structuredAddress?.village?.trim() ||
      structuredAddress?.blockName?.trim() ||
      structuredAddress?.districtName?.trim() ||
      profile.address?.trim().split(",")[0] ||
      "Select location"
    : "Select location"

  return (
    <header className="brand-header-bg text-white sticky top-0 z-40">
      <div className="max-w-md mx-auto px-4 pt-3.5 pb-3 flex items-center gap-2.5">
        <Link
          href="/search"
          className="flex-1 bg-white rounded-full h-10 px-3.5 flex items-center gap-2 text-[#6B7280] shadow-sm hover:shadow transition"
          aria-label="Search products"
        >
          <Search className="w-4 h-4 text-[#173B65] shrink-0" />
          <span className="text-xs text-[#6B7280] truncate">
            Search in {title.toLowerCase()}...
          </span>
        </Link>
        <Link
          href="/profile"
          className="shrink-0 max-w-[108px] h-10 px-2.5 rounded-full bg-white/15 hover:bg-white/25 flex items-center gap-1.5 transition"
          aria-label={`Delivery location: ${locationName}`}
        >
          <MapPin className="w-4 h-4 shrink-0" />
          <span className="text-[11px] font-semibold truncate">{locationName}</span>
        </Link>
      </div>
    </header>
  )
}
