import countriesRaw from "@/lib/data/locations/countries.json"
import statesRaw from "@/lib/data/locations/states.json"
import districtsRaw from "@/lib/data/locations/districts.json"
import blocksRaw from "@/lib/data/locations/blocks.json"

export type CountryRecord = {
  id: string
  name: string
  iso2: string | null
  iso3: string | null
}

export type StateRecord = {
  id: string
  country_id: string
  name: string
  state_code: string | null
}

export type DistrictRecord = {
  id: string
  state_id: string
  name: string
  lgd_code?: string | null
}

export type BlockRecord = {
  id: string
  district_id: string
  name: string
  lgd_code: string | null
}

const countriesList = countriesRaw as CountryRecord[]
const statesList = statesRaw as StateRecord[]
const districtsList = districtsRaw as DistrictRecord[]
const blocksList = blocksRaw as BlockRecord[]

const countryMap = new Map<string, CountryRecord>()
const statesByCountry = new Map<string, StateRecord[]>()
const stateMap = new Map<string, StateRecord>()
const districtsByState = new Map<string, DistrictRecord[]>()
const districtMap = new Map<string, DistrictRecord>()
const blocksByDistrict = new Map<string, BlockRecord[]>()

for (const c of countriesList) {
  countryMap.set(c.id, c)
}

for (const s of statesList) {
  stateMap.set(s.id, s)
  const arr = statesByCountry.get(s.country_id)
  if (arr) arr.push(s)
  else statesByCountry.set(s.country_id, [s])
}

for (const d of districtsList) {
  districtMap.set(d.id, d)
  const arr = districtsByState.get(d.state_id)
  if (arr) arr.push(d)
  else districtsByState.set(d.state_id, [d])
}

for (const b of blocksList) {
  const arr = blocksByDistrict.get(b.district_id)
  if (arr) arr.push(b)
  else blocksByDistrict.set(b.district_id, [b])
}

export function getCountries(search?: string): CountryRecord[] {
  const q = search?.trim().toLowerCase()
  if (!q) return countriesList
  return countriesList.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.iso2 && c.iso2.toLowerCase() === q) ||
      (c.iso3 && c.iso3.toLowerCase() === q)
  )
}

export function countryExists(countryId: string): boolean {
  return countryMap.has(countryId)
}

export function getStatesByCountry(countryId: string, search?: string): StateRecord[] {
  const list = statesByCountry.get(countryId) ?? []
  const q = search?.trim().toLowerCase()
  if (!q) return list
  return list.filter((s) => s.name.toLowerCase().includes(q))
}

export function stateExists(stateId: string): boolean {
  return stateMap.has(stateId)
}

export function getDistrictsByState(stateId: string, search?: string): DistrictRecord[] {
  const list = districtsByState.get(stateId) ?? []
  const q = search?.trim().toLowerCase()
  if (!q) return list
  return list.filter((d) => d.name.toLowerCase().includes(q))
}

export function districtExists(districtId: string): boolean {
  return districtMap.has(districtId)
}

export function getBlocksByDistrict(districtId: string, search?: string): BlockRecord[] {
  const list = blocksByDistrict.get(districtId) ?? []
  const q = search?.trim().toLowerCase()
  if (!q) return list
  return list.filter((b) => b.name.toLowerCase().includes(q))
}
