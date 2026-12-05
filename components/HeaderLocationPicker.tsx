"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { MapPin, RefreshCw, Check } from "lucide-react"
import type { SavedAddressOption } from "@/app/api/location/nearby/route"
import type { SavedAddress } from "@/lib/address"

const STORAGE_KEY = "kherwal_selected_location"

interface HeaderLocationPickerProps {
  initialLocation?: SavedAddressOption
  onSelectLocation?: (location: SavedAddressOption) => void
  variant?: "light" | "header"
  savedAddresses?: SavedAddress[]
  onSelectSavedAddress?: (id: string) => void
  manageHref?: string
}

const DEFAULT_LOCATION: SavedAddressOption = {
  label: "Bahanada, Khunta",
  village: "Bahanada",
  block: "Khunta",
  blockId: "IN-B-3499",
  district: "Mayurbhanj",
  districtId: "IN-D-365",
  state: "Odisha",
  stateId: "IN-21",
  country: "India",
  countryId: "IN",
  pincode: "757104",
  lat: 21.74,
  lng: 86.57,
}

function getSavedAddressShortName(address: SavedAddress): string {
  return (
    address.structuredAddress.village?.trim() ||
    address.structuredAddress.blockName?.trim() ||
    address.structuredAddress.districtName?.trim() ||
    address.label
  )
}

export default function HeaderLocationPicker({
  initialLocation = DEFAULT_LOCATION,
  onSelectLocation,
  variant = "light",
  savedAddresses = [],
  onSelectSavedAddress,
  manageHref,
}: HeaderLocationPickerProps) {
  const [selected, setSelected] = useState<SavedAddressOption>(initialLocation)
  const [nearbyList, setNearbyList] = useState<SavedAddressOption[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [statusNote, setStatusNote] = useState<string>("")

  const containerRef = useRef<HTMLDivElement>(null)
  const onSelectLocationRef = useRef(onSelectLocation)
  onSelectLocationRef.current = onSelectLocation

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as SavedAddressOption
        if (parsed?.label) {
          setSelected(parsed)
          onSelectLocationRef.current?.(parsed)
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [isOpen])

  const applySelection = (loc: SavedAddressOption) => {
    setSelected(loc)
    setIsOpen(false)
    setStatusNote("")
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loc))
    } catch {
      // Ignore storage write errors
    }
    onSelectLocationRef.current?.(loc)
  }

  const loadFallbackOptions = async (lat = selected.lat, lng = selected.lng) => {
    try {
      const res = await fetch(`/api/location/nearby?lat=${lat}&lng=${lng}`)
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.nearbyAddresses) && data.nearbyAddresses.length > 0) {
          setNearbyList(data.nearbyAddresses)
          return
        }
      }
    } catch {
      // Ignore network fallback error
    }
    setNearbyList([DEFAULT_LOCATION])
  }

  const handleRefresh = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isRefreshing) return

    setIsRefreshing(true)
    setStatusNote("Detecting real location...")

    if (!("geolocation" in navigator)) {
      await loadFallbackOptions()
      setStatusNote("GPS unavailable. Select a nearby location manually:")
      setIsOpen(true)
      setIsRefreshing(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const res = await fetch(
            `/api/location/nearby?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(
              longitude
            )}`
          )
          const data = await res.json()
          const options: SavedAddressOption[] = Array.isArray(data.nearbyAddresses)
            ? data.nearbyAddresses
            : []
          setNearbyList(options)

          if (data.detectedAddress?.label) {
            applySelection(data.detectedAddress)
            setStatusNote(`Found: ${data.detectedAddress.label}`)
          } else {
            setStatusNote("Exact location not found. Select from nearest locations:")
            setIsOpen(true)
          }
        } catch {
          await loadFallbackOptions()
          setStatusNote("Could not detect location. Select manually:")
          setIsOpen(true)
        } finally {
          setIsRefreshing(false)
        }
      },
      async () => {
        await loadFallbackOptions()
        setStatusNote("Location permission denied/unavailable. Select manually:")
        setIsOpen(true)
        setIsRefreshing(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  const handleToggleMenu = async () => {
    const nextOpen = !isOpen
    setIsOpen(nextOpen)
    if (nextOpen && nearbyList.length === 0) {
      await loadFallbackOptions()
    }
  }

  const isHeaderVariant = variant === "header"
  const pillClasses = isHeaderVariant
    ? "inline-flex h-10 max-w-[136px] items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-2.5 text-white transition"
    : "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm"

  const recentSavedAddresses = [...savedAddresses].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )

  return (
    <div ref={containerRef} className="relative inline-block shrink-0 text-left">
      <div className={pillClasses}>
        <button
          type="button"
          onClick={handleToggleMenu}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-label={`Delivery location: ${selected.village || selected.label}`}
          className="inline-flex min-w-0 items-center gap-1 text-left"
        >
          <MapPin
            className={
              isHeaderVariant
                ? "h-4 w-4 shrink-0 text-white"
                : "h-3.5 w-3.5 shrink-0 text-blue-600"
            }
          />
          <span
            className={
              isHeaderVariant
                ? "max-w-[78px] truncate text-[11px] font-semibold"
                : "max-w-[130px] truncate"
            }
          >
            {selected.village || selected.label}
          </span>
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Refresh real location"
          title="Refresh real location"
          className={
            isHeaderVariant
              ? "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-white/20"
              : "ml-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-slate-100"
          }
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              isHeaderVariant ? "text-white" : "text-slate-700"
            } ${isRefreshing ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {statusNote && !isOpen && !isHeaderVariant && (
        <p className="mt-1 text-[11px] text-slate-600">{statusNote}</p>
      )}

      {isOpen && (
        <div
          role="listbox"
          aria-label="Delivery locations"
          className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-[#E5E7EB] bg-white p-2 text-[#252B35] shadow-xl"
        >
          {statusNote && (
            <div className="mb-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
              {statusNote}
            </div>
          )}

          {recentSavedAddresses.length > 0 && onSelectSavedAddress && (
            <div className="mb-2 border-b border-slate-100 pb-1.5">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#6B7280]">
                Saved locations
              </p>
              {recentSavedAddresses.map((address) => (
                <button
                  key={address.id}
                  type="button"
                  role="option"
                  aria-selected={Boolean(address.isDefault)}
                  onClick={() => {
                    onSelectSavedAddress(address.id)
                    applySelection({
                      label: `${getSavedAddressShortName(address)}, ${
                        address.structuredAddress.blockName || address.structuredAddress.districtName
                      }`,
                      village: address.structuredAddress.village || getSavedAddressShortName(address),
                      block: address.structuredAddress.blockName || "",
                      blockId: address.structuredAddress.blockId || "",
                      district: address.structuredAddress.districtName || "",
                      districtId: address.structuredAddress.districtId || "",
                      state: address.structuredAddress.stateName || "",
                      stateId: address.structuredAddress.stateId || "",
                      country: address.structuredAddress.countryName || "India",
                      countryId: address.structuredAddress.countryId || "IN",
                      pincode: address.structuredAddress.pinCode || DEFAULT_LOCATION.pincode,
                      lat: DEFAULT_LOCATION.lat,
                      lng: DEFAULT_LOCATION.lng,
                    })
                  }}
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-[#F3F6F9]"
                >
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#173B65]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">
                      {getSavedAddressShortName(address)}
                    </span>
                    <span className="block truncate text-[10px] text-[#6B7280]">
                      {address.label} · {address.formattedAddress}
                    </span>
                  </span>
                  {address.isDefault && (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#087F5B]" />
                  )}
                </button>
              ))}
            </div>
          )}

          <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#6B7280]">
            Nearby locations
          </p>
          <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
            {nearbyList.map((item) => {
              const isCurrent = item.label === selected.label
              return (
                <button
                  key={`${item.blockId}-${item.label}`}
                  type="button"
                  role="option"
                  aria-selected={isCurrent}
                  onClick={() => applySelection(item)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-slate-50"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate font-medium text-slate-900">{item.label}</div>
                    <div className="truncate text-[11px] text-slate-500">
                      {item.block}, {item.district} — {item.pincode}
                    </div>
                  </div>
                  {isCurrent && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
                </button>
              )
            })}
          </div>

          {manageHref && (
            <Link
              href={manageHref}
              onClick={() => setIsOpen(false)}
              className="mt-1 block rounded-lg px-2 py-2 text-xs font-semibold text-[#173B65] hover:bg-[#F3F6F9]"
            >
              Manage locations
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
