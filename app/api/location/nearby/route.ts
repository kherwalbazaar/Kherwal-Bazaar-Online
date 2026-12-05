import { NextRequest, NextResponse } from "next/server"
import {
  getBlocksByDistrict,
  getCountries,
  getDistrictsByState,
  getStatesByCountry,
} from "@/lib/locations"

export type SavedAddressOption = {
  label: string
  village: string
  block: string
  blockId: string
  district: string
  districtId: string
  state: string
  stateId: string
  country: string
  countryId: string
  pincode: string
  lat: number
  lng: number
}

type NominatimAddress = {
  village?: string
  hamlet?: string
  suburb?: string
  town?: string
  city?: string
  city_district?: string
  county?: string
  state_district?: string
  state?: string
  country?: string
  country_code?: string
  postcode?: string
}

type NominatimReverseResponse = {
  name?: string
  display_name?: string
  lat?: string
  lon?: string
  address?: NominatimAddress
}

type NominatimSearchItem = {
  name?: string
  display_name?: string
  lat?: string
  lon?: string
  address?: NominatimAddress
}

const DEFAULT_PINCODE = "757104"
const DEFAULT_LAT = 21.74
const DEFAULT_LNG = 86.57

function normalizeText(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function findBestNameMatch<T extends { name: string }>(
  items: T[],
  candidates: Array<string | undefined>
): T | undefined {
  const normalizedCandidates = candidates.map(normalizeText).filter(Boolean)
  if (normalizedCandidates.length === 0) return undefined

  for (const candidate of normalizedCandidates) {
    const exact = items.find((item) => normalizeText(item.name) === candidate)
    if (exact) return exact
  }
  for (const candidate of normalizedCandidates) {
    const partial = items.find((item) => {
      const name = normalizeText(item.name)
      return name.includes(candidate) || candidate.includes(name)
    })
    if (partial) return partial
  }
  return undefined
}

function buildLocalCatalog(
  originLat: number,
  originLng: number,
  addr?: NominatimAddress,
  revName?: string
): {
  matchedBlockOption: SavedAddressOption | undefined
  localCatalog: SavedAddressOption[]
} {
  const countries = getCountries()
  const defaultCountry =
    countries.find((c) => c.id === "IN") || countries[0] || { id: "IN", name: "India" }

  const matchedCountry =
    (addr?.country_code
      ? countries.find((c) => c.iso2?.toLowerCase() === addr.country_code?.toLowerCase())
      : undefined) ||
    findBestNameMatch(countries, [addr?.country]) ||
    defaultCountry

  const states = getStatesByCountry(matchedCountry.id)
  const defaultState =
    states.find((s) => normalizeText(s.name).includes("odisha")) ||
    states[0] || { id: "IN-21", country_id: matchedCountry.id, name: "Odisha" }

  const matchedState = findBestNameMatch(states, [addr?.state]) || defaultState

  const districts = getDistrictsByState(matchedState.id)
  const defaultDistrict =
    districts.find((d) => normalizeText(d.name).includes("mayurbhanj")) ||
    districts[0] || { id: "IN-D-365", state_id: matchedState.id, name: "Mayurbhanj" }

  const matchedDistrict =
    findBestNameMatch(districts, [addr?.state_district, addr?.county, addr?.city]) ||
    defaultDistrict

  const blocks = getBlocksByDistrict(matchedDistrict.id)
  const fallbackBlocks =
    blocks.length > 0
      ? blocks
      : [
          {
            id: "IN-B-3499",
            district_id: matchedDistrict.id,
            name: "Khunta",
            lgd_code: "3499",
          },
        ]

  const matchedBlock = findBestNameMatch(fallbackBlocks, [
    addr?.county,
    addr?.city_district,
    addr?.suburb,
    addr?.village,
    addr?.town,
    revName,
  ])

  const toOption = (block: { id: string; name: string }): SavedAddressOption => ({
    label: `${block.name}, ${matchedDistrict.name}`,
    village: block.name,
    block: block.name,
    blockId: block.id,
    district: matchedDistrict.name,
    districtId: matchedDistrict.id,
    state: matchedState.name,
    stateId: matchedState.id,
    country: matchedCountry.name,
    countryId: matchedCountry.id,
    pincode: String(addr?.postcode || DEFAULT_PINCODE),
    lat: originLat,
    lng: originLng,
  })

  const localCatalog = fallbackBlocks.map(toOption)
  localCatalog.sort((a, b) => {
    if (matchedBlock && a.blockId === matchedBlock.id) return -1
    if (matchedBlock && b.blockId === matchedBlock.id) return 1
    if (normalizeText(a.block) === "khunta") return -1
    if (normalizeText(b.block) === "khunta") return 1
    return haversineKm(originLat, originLng, a.lat, a.lng) - haversineKm(originLat, originLng, b.lat, b.lng)
  })

  const matchedBlockOption = matchedBlock
    ? localCatalog.find((item) => item.blockId === matchedBlock.id)
    : localCatalog[0]

  return {
    matchedBlockOption,
    localCatalog: localCatalog.slice(0, 15),
  }
}

async function fetchNominatimJson<T>(url: string): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "KherwalBazaar/1.0 (kherwalbazaar.in)",
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function fetchReverseGeocode(
  lat: number,
  lng: number
): Promise<NominatimReverseResponse | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}&addressdetails=1`
  return fetchNominatimJson<NominatimReverseResponse>(url)
}

async function fetchNearbyPlaces(lat: number, lng: number): Promise<NominatimSearchItem[]> {
  const delta = 0.08
  const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=village+OR+town+OR+block&viewbox=${encodeURIComponent(
    viewbox
  )}&bounded=1&addressdetails=1&limit=8`
  const items = await fetchNominatimJson<NominatimSearchItem[]>(url)
  return Array.isArray(items) ? items : []
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const lat = Number(searchParams.get("lat"))
  const lng = Number(searchParams.get("lng"))

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "Valid lat and lng query parameters are required." },
      { status: 400 }
    )
  }

  const [rev, places] = await Promise.all([
    fetchReverseGeocode(lat, lng),
    fetchNearbyPlaces(lat, lng),
  ])

  const addr = rev?.address || {}
  const { matchedBlockOption, localCatalog } = buildLocalCatalog(
    lat,
    lng,
    addr,
    rev?.name
  )

  const villageName =
    addr.village ||
    addr.hamlet ||
    addr.suburb ||
    addr.town ||
    addr.city ||
    rev?.name ||
    matchedBlockOption?.village ||
    "Bahanada"

  const blockName =
    matchedBlockOption?.block ||
    addr.county ||
    addr.city_district ||
    addr.suburb ||
    "Khunta"

  const districtName =
    matchedBlockOption?.district ||
    addr.state_district ||
    addr.county ||
    "Mayurbhanj"

  const stateName = matchedBlockOption?.state || addr.state || "Odisha"
  const countryName = matchedBlockOption?.country || addr.country || "India"
  const pincode = String(addr.postcode || matchedBlockOption?.pincode || DEFAULT_PINCODE)

  const hasReverseMatch = Boolean(
    rev &&
      (addr.village ||
        addr.hamlet ||
        addr.town ||
        addr.suburb ||
        addr.city ||
        addr.county ||
        addr.postcode)
  )

  const detectedAddress: SavedAddressOption | null =
    hasReverseMatch || matchedBlockOption
      ? {
          label: `${villageName}, ${blockName}`,
          village: villageName,
          block: blockName,
          blockId: matchedBlockOption?.blockId || "IN-B-3499",
          district: districtName,
          districtId: matchedBlockOption?.districtId || "IN-D-365",
          state: stateName,
          stateId: matchedBlockOption?.stateId || "IN-21",
          country: countryName,
          countryId: matchedBlockOption?.countryId || "IN",
          pincode,
          lat: Number.isFinite(lat) ? lat : DEFAULT_LAT,
          lng: Number.isFinite(lng) ? lng : DEFAULT_LNG,
        }
      : null

  const osmNearby: SavedAddressOption[] = places.map((p, idx) => {
    const pAddr = p.address || {}
    const pVillage =
      p.name || pAddr.village || pAddr.hamlet || pAddr.town || pAddr.suburb || `Nearby Place ${idx + 1}`
    const pBlock = pAddr.county || pAddr.city_district || blockName
    const pDistrict = pAddr.state_district || districtName
    const pState = pAddr.state || stateName
    const pCountry = pAddr.country || countryName
    const pLat = Number(p.lat) || lat
    const pLng = Number(p.lon) || lng

    return {
      label: `${pVillage}, ${pBlock}`,
      village: pVillage,
      block: pBlock,
      blockId: matchedBlockOption?.blockId || "IN-B-3499",
      district: pDistrict,
      districtId: matchedBlockOption?.districtId || "IN-D-365",
      state: pState,
      stateId: matchedBlockOption?.stateId || "IN-21",
      country: pCountry,
      countryId: matchedBlockOption?.countryId || "IN",
      pincode: String(pAddr.postcode || pincode),
      lat: pLat,
      lng: pLng,
    }
  })

  const combined = [...(detectedAddress ? [detectedAddress] : []), ...osmNearby, ...localCatalog]
  const seen = new Set<string>()
  const nearbyAddresses = combined.filter((item) => {
    const key = normalizeText(item.label)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })

  return NextResponse.json({
    detectedAddress,
    nearbyAddresses,
  })
}
