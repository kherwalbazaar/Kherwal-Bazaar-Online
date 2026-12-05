"use client"

import { useCallback, useEffect, useState } from "react"
import SearchableSelect, { type SelectOption } from "./SearchableSelect"
import type { StructuredAddress } from "@/lib/address"

// Client-side session cache to avoid redundant API calls
const countriesCache: { data: SelectOption[] | null } = { data: null }
const statesCache = new Map<string, SelectOption[]>()
const districtsCache = new Map<string, SelectOption[]>()
const blocksCache = new Map<string, SelectOption[]>()

interface AddressFormProps {
  value: StructuredAddress
  onChange: (next: StructuredAddress) => void
  phone?: string
  onPhoneChange?: (phone: string) => void
  showPhone?: boolean
  onAvailabilityChange?: (meta: {
    hasStates: boolean
    hasDistricts: boolean
    hasBlocks: boolean
  }) => void
}

export default function AddressForm({
  value,
  onChange,
  phone = "",
  onPhoneChange,
  showPhone = true,
  onAvailabilityChange,
}: AddressFormProps) {
  const [countries, setCountries] = useState<SelectOption[]>(countriesCache.data ?? [])
  const [states, setStates] = useState<SelectOption[]>(
    value.countryId ? statesCache.get(value.countryId) ?? [] : []
  )
  const [districts, setDistricts] = useState<SelectOption[]>(
    value.stateId ? districtsCache.get(value.stateId) ?? [] : []
  )
  const [blocks, setBlocks] = useState<SelectOption[]>(
    value.districtId ? blocksCache.get(value.districtId) ?? [] : []
  )

  const [loadingCountries, setLoadingCountries] = useState(false)
  const [loadingStates, setLoadingStates] = useState(false)
  const [loadingDistricts, setLoadingDistricts] = useState(false)
  const [loadingBlocks, setLoadingBlocks] = useState(false)

  const [errCountries, setErrCountries] = useState<string | null>(null)
  const [errStates, setErrStates] = useState<string | null>(null)
  const [errDistricts, setErrDistricts] = useState<string | null>(null)
  const [errBlocks, setErrBlocks] = useState<string | null>(null)

  const loadCountries = useCallback(async () => {
    if (countriesCache.data) {
      setCountries(countriesCache.data)
      return
    }
    setLoadingCountries(true)
    setErrCountries(null)
    try {
      const res = await fetch("/api/locations/countries")
      const json = await res.json()
      if (!res.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || "Failed to load countries")
      }
      const mapped: SelectOption[] = json.data.map((c: any) => ({
        id: c.id,
        name: c.name,
        meta: c.iso2 || undefined,
      }))
      countriesCache.data = mapped
      setCountries(mapped)
    } catch (e: any) {
      setErrCountries(e?.message || "Unable to load countries")
    } finally {
      setLoadingCountries(false)
    }
  }, [])

  const loadStates = useCallback(async (countryId: string) => {
    if (!countryId) {
      setStates([])
      return
    }
    const cached = statesCache.get(countryId)
    if (cached) {
      setStates(cached)
      return
    }
    setLoadingStates(true)
    setErrStates(null)
    try {
      const res = await fetch(
        `/api/locations/states?countryId=${encodeURIComponent(countryId)}`
      )
      const json = await res.json()
      if (!res.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || "Failed to load states")
      }
      const mapped: SelectOption[] = json.data.map((s: any) => ({
        id: s.id,
        name: s.name,
        meta: s.state_code || undefined,
      }))
      statesCache.set(countryId, mapped)
      setStates(mapped)
    } catch (e: any) {
      setErrStates(e?.message || "Unable to load states")
      setStates([])
    } finally {
      setLoadingStates(false)
    }
  }, [])

  const loadDistricts = useCallback(async (stateId: string) => {
    if (!stateId) {
      setDistricts([])
      return
    }
    const cached = districtsCache.get(stateId)
    if (cached) {
      setDistricts(cached)
      return
    }
    setLoadingDistricts(true)
    setErrDistricts(null)
    try {
      const res = await fetch(
        `/api/locations/districts?stateId=${encodeURIComponent(stateId)}`
      )
      const json = await res.json()
      if (!res.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || "Failed to load districts")
      }
      const mapped: SelectOption[] = json.data.map((d: any) => ({
        id: d.id,
        name: d.name,
      }))
      districtsCache.set(stateId, mapped)
      setDistricts(mapped)
    } catch (e: any) {
      setErrDistricts(e?.message || "Unable to load districts")
      setDistricts([])
    } finally {
      setLoadingDistricts(false)
    }
  }, [])

  const loadBlocks = useCallback(async (districtId: string) => {
    if (!districtId) {
      setBlocks([])
      return
    }
    const cached = blocksCache.get(districtId)
    if (cached) {
      setBlocks(cached)
      return
    }
    setLoadingBlocks(true)
    setErrBlocks(null)
    try {
      const res = await fetch(
        `/api/locations/blocks?districtId=${encodeURIComponent(districtId)}`
      )
      const json = await res.json()
      if (!res.ok || !Array.isArray(json.data)) {
        throw new Error(json.error || "Failed to load blocks")
      }
      const mapped: SelectOption[] = json.data.map((b: any) => ({
        id: b.id,
        name: b.name,
        meta: b.lgd_code ? `LGD ${b.lgd_code}` : undefined,
      }))
      blocksCache.set(districtId, mapped)
      setBlocks(mapped)
    } catch (e: any) {
      setErrBlocks(e?.message || "Unable to load blocks")
      setBlocks([])
    } finally {
      setLoadingBlocks(false)
    }
  }, [])

  useEffect(() => {
    loadCountries()
  }, [loadCountries])

  useEffect(() => {
    if (value.countryId) loadStates(value.countryId)
    else setStates([])
  }, [value.countryId, loadStates])

  useEffect(() => {
    if (value.stateId) loadDistricts(value.stateId)
    else setDistricts([])
  }, [value.stateId, loadDistricts])

  useEffect(() => {
    if (value.districtId) loadBlocks(value.districtId)
    else setBlocks([])
  }, [value.districtId, loadBlocks])

  useEffect(() => {
    onAvailabilityChange?.({
      hasStates: states.length > 0,
      hasDistricts: districts.length > 0,
      hasBlocks: blocks.length > 0,
    })
  }, [states.length, districts.length, blocks.length, onAvailabilityChange])

  return (
    <div className="space-y-3">
      {/* 1. Country */}
      <SearchableSelect
        id="addr-country"
        label="Country"
        required
        placeholder="Select country"
        searchPlaceholder="Search country (e.g. India)..."
        valueId={value.countryId}
        valueLabel={value.countryName}
        options={countries}
        loading={loadingCountries}
        error={errCountries}
        emptyMessage="No countries found."
        onRetry={loadCountries}
        onSelect={(opt) => {
          onChange({
            ...value,
            countryId: opt.id,
            countryName: opt.name,
            stateId: "",
            stateName: "",
            districtId: "",
            districtName: "",
            blockId: "",
            blockName: "",
            blockLgdCode: null,
          })
          setDistricts([])
          setBlocks([])
        }}
      />

      {/* 2. State */}
      <SearchableSelect
        id="addr-state"
        label="State / Region"
        required={states.length > 0}
        placeholder={
          !value.countryId
            ? "Select country first"
            : states.length === 0 && !loadingStates
            ? "No states available for this country"
            : "Select state"
        }
        searchPlaceholder="Search state (e.g. Odisha)..."
        valueId={value.stateId}
        valueLabel={value.stateName}
        options={states}
        disabled={!value.countryId}
        loading={loadingStates}
        error={errStates}
        emptyMessage="No states available for this country."
        onRetry={() => value.countryId && loadStates(value.countryId)}
        onSelect={(opt) => {
          onChange({
            ...value,
            stateId: opt.id,
            stateName: opt.name,
            districtId: "",
            districtName: "",
            blockId: "",
            blockName: "",
            blockLgdCode: null,
          })
          setBlocks([])
        }}
      />

      {/* 3. District */}
      <SearchableSelect
        id="addr-district"
        label="District"
        required={districts.length > 0}
        placeholder={
          !value.stateId
            ? "Select state first"
            : districts.length === 0 && !loadingDistricts
            ? "No districts available for this state"
            : "Select district"
        }
        searchPlaceholder="Search district (e.g. Mayurbhanj)..."
        valueId={value.districtId}
        valueLabel={value.districtName}
        options={districts}
        disabled={!value.stateId}
        loading={loadingDistricts}
        error={errDistricts}
        emptyMessage="No district records available for this state."
        onRetry={() => value.stateId && loadDistricts(value.stateId)}
        onSelect={(opt) => {
          onChange({
            ...value,
            districtId: opt.id,
            districtName: opt.name,
            blockId: "",
            blockName: "",
            blockLgdCode: null,
          })
        }}
      />

      {/* 4. Block / Sub-district */}
      <SearchableSelect
        id="addr-block"
        label="Block / Sub-District"
        required={blocks.length > 0}
        placeholder={
          !value.districtId
            ? "Select district first"
            : blocks.length === 0 && !loadingBlocks
            ? "No LGD blocks available for this district"
            : "Select block"
        }
        searchPlaceholder="Search block (e.g. Khunta)..."
        valueId={value.blockId}
        valueLabel={value.blockName}
        options={blocks}
        disabled={!value.districtId}
        loading={loadingBlocks}
        error={errBlocks}
        emptyMessage="No LGD block records available for this district."
        onRetry={() => value.districtId && loadBlocks(value.districtId)}
        onSelect={(opt) => {
          const lgdCode = opt.meta ? opt.meta.replace(/^LGD\s+/i, "") : null
          onChange({
            ...value,
            blockId: opt.id,
            blockName: opt.name,
            blockLgdCode: lgdCode,
          })
        }}
      />

      {/* 5. Village (Manual Input - supports English, Odia, Santali) */}
      <div>
        <label
          htmlFor="addr-village"
          className="block text-[11px] font-semibold text-gray-700 mb-1"
        >
          Village / Town <span className="text-rose-500">*</span>
        </label>
        <input
          id="addr-village"
          type="text"
          value={value.village}
          onChange={(e) => onChange({ ...value, village: e.target.value })}
          placeholder="Type village name (English / ଓଡ଼ିଆ / ᱥᱟᱱᱛᱟᱲᱤ)"
          className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] focus:ring-2 focus:ring-[#173B65]/15 outline-none"
          required
        />
      </div>

      {/* 6. Full Address / House Number / Landmark (Optional) */}
      <div>
        <label
          htmlFor="addr-landmark"
          className="block text-[11px] font-semibold text-gray-700 mb-1"
        >
          House No / Street / Landmark (Optional)
        </label>
        <input
          id="addr-landmark"
          type="text"
          value={value.fullAddress || ""}
          onChange={(e) => onChange({ ...value, fullAddress: e.target.value })}
          placeholder="e.g. Near High School, Ward No. 3"
          className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] focus:ring-2 focus:ring-[#173B65]/15 outline-none"
        />
      </div>

      {/* 7. PIN / Postal Code & 8. Customer Mobile Number */}
      <div className={showPhone ? "grid grid-cols-2 gap-2.5" : ""}>
        <div>
          <label
            htmlFor="addr-pin"
            className="block text-[11px] font-semibold text-gray-700 mb-1"
          >
            PIN / Postal Code <span className="text-rose-500">*</span>
          </label>
          <input
            id="addr-pin"
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={value.pinCode}
            onChange={(e) => onChange({ ...value, pinCode: e.target.value })}
            placeholder={value.countryId === "IN" ? "e.g. 757036" : "Postal code"}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] focus:ring-2 focus:ring-[#173B65]/15 outline-none"
            required
          />
        </div>

        {showPhone && onPhoneChange && (
          <div>
            <label
              htmlFor="addr-phone"
              className="block text-[11px] font-semibold text-gray-700 mb-1"
            >
              Mobile Number <span className="text-rose-500">*</span>
            </label>
            <input
              id="addr-phone"
              type="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="10-digit mobile"
              className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#F3F6F9] text-xs text-[#252B35] placeholder:text-[#6B7280] focus:bg-white focus:border-[#173B65] focus:ring-2 focus:ring-[#173B65]/15 outline-none"
              required
            />
          </div>
        )}
      </div>
    </div>
  )
}
