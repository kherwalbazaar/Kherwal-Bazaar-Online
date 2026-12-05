export type AddressLabel = "Home" | "Office" | "Work" | "Other"

export const ADDRESS_LABELS: AddressLabel[] = ["Home", "Office", "Work", "Other"]

export type StructuredAddress = {
  countryId: string
  countryName: string
  stateId: string
  stateName: string
  districtId: string
  districtName: string
  blockId: string
  blockName: string
  blockLgdCode?: string | null
  village: string
  fullAddress?: string
  pinCode: string
}

export type SavedAddress = {
  id: string
  label: AddressLabel | string
  recipientName: string
  phone: string
  structuredAddress: StructuredAddress
  formattedAddress: string
  isDefault?: boolean
  createdAt: string
}

export type LocationAvailability = {
  hasStates: boolean
  hasDistricts: boolean
  hasBlocks: boolean
}

export const EMPTY_STRUCTURED_ADDRESS: StructuredAddress = {
  countryId: "",
  countryName: "",
  stateId: "",
  stateName: "",
  districtId: "",
  districtName: "",
  blockId: "",
  blockName: "",
  blockLgdCode: null,
  village: "",
  fullAddress: "",
  pinCode: "",
}

export function formatStructuredAddress(addr?: Partial<StructuredAddress> | null): string {
  if (!addr) return ""
  const parts = [
    addr.fullAddress?.trim(),
    addr.village?.trim(),
    addr.blockName?.trim(),
    addr.districtName?.trim(),
    addr.stateName?.trim(),
    addr.pinCode?.trim() ? `PIN ${addr.pinCode.trim()}` : "",
    addr.countryName?.trim(),
  ].filter(Boolean)

  return parts.join(", ")
}

export function validateStructuredAddress(
  addr: StructuredAddress,
  availability: LocationAvailability
): string | null {
  if (!addr.countryId) {
    return "Please select a Country."
  }
  if (availability.hasStates && !addr.stateId) {
    return "Please select a State / Region."
  }
  if (availability.hasDistricts && !addr.districtId) {
    return "Please select a District."
  }
  if (availability.hasBlocks && !addr.blockId) {
    return "Please select a Block / Sub-District."
  }
  if (!addr.village.trim()) {
    return "Please enter your Village / Town name."
  }
  const cleanPin = addr.pinCode.trim()
  if (!cleanPin) {
    return "Please enter your PIN / Postal Code."
  }
  if (addr.countryId === "IN" && !/^\d{6}$/.test(cleanPin)) {
    return "Please enter a valid 6-digit Indian PIN Code."
  }
  return null
}
