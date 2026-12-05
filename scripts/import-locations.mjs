/**
 * Repeatable Free Location Dataset Importer
 *
 * Sources (100% free & public):
 * - Countries & Non-India States: CountriesNow API (https://countriesnow.space/)
 * - India States, Districts & Blocks/Sub-districts: Official India LGD CSV dumps
 *   (https://lgdirectory.gov.in/ via planemad/india-local-government-directory)
 *
 * Usage:
 *   node scripts/import-locations.mjs
 */

import fs from "node:fs/promises"
import path from "node:path"

const OUT_DIR = path.resolve(process.cwd(), "lib", "data", "locations")

const COUNTRIES_STATES_URL =
  "https://countriesnow.space/api/v0.1/countries/states"
const COUNTRIES_ISO_URL =
  "https://countriesnow.space/api/v0.1/countries/iso"

const LGD_BASE =
  "https://raw.githubusercontent.com/planemad/india-local-government-directory/main/administrative/"

function parseCsvLine(line) {
  const result = []
  let current = ""
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim())
      current = ""
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length === 0) return []
  const headers = parseCsvLine(lines[0]).map((h) => h.trim())
  const rows = []
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i])
    const row = {}
    for (let c = 0; c < headers.length; c++) {
      // Preserve first occurrence if header repeats (e.g., duplicate "Block Name" column)
      if (!(headers[c] in row)) {
        row[headers[c]] = (cols[c] ?? "").trim()
      }
    }
    rows.push(row)
  }
  return rows
}

const LOWERCASE_WORDS = new Set(["and", "of", "the", "in", "at", "by", "for"])
const UPPERCASE_WORDS = new Set(["nct", "ut", "hq", "po", "ps"])

function formatLocationName(raw) {
  const cleaned = String(raw || "")
    .replace(/\s+/g, " ")
    .trim()
  if (!cleaned) return ""

  // If mixed-case already (not all uppercase), keep mostly intact while normalizing spacing
  const isAllUpper = cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned)
  if (!isAllUpper) return cleaned

  return cleaned
    .split(" ")
    .map((word, idx) => {
      const lower = word.toLowerCase()
      if (UPPERCASE_WORDS.has(lower)) return word.toUpperCase()
      if (idx > 0 && LOWERCASE_WORDS.has(lower)) return lower
      // Handle hyphenated or parenthesized tokens
      return lower.replace(/(^|[-/(])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase())
    })
    .join(" ")
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kherwal-bazaar-importer" } })
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`)
  return res.text()
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kherwal-bazaar-importer" } })
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`)
  return res.json()
}

async function main() {
  console.log("Fetching free location datasets...")

  const [cnStatesRes, cnIsoRes, lgdStatesCsv, lgdDistrictsCsv, lgdBlocksCsv, lgdSubdistrictsCsv] =
    await Promise.all([
      fetchJson(COUNTRIES_STATES_URL),
      fetchJson(COUNTRIES_ISO_URL),
      fetchText(LGD_BASE + "1-state.csv"),
      fetchText(LGD_BASE + "2-district.csv"),
      fetchText(LGD_BASE + "blocks.csv"),
      fetchText(LGD_BASE + "3-subdistrict.csv"),
    ])

  if (cnStatesRes.error || !Array.isArray(cnStatesRes.data)) {
    throw new Error("Invalid response from CountriesNow states API")
  }

  // Build ISO3 lookup by iso2 and name
  const isoByIso2 = new Map()
  const isoByName = new Map()
  for (const entry of cnIsoRes.data || []) {
    if (entry.Iso2) isoByIso2.set(entry.Iso2.toUpperCase(), { iso2: entry.Iso2.toUpperCase(), iso3: (entry.Iso3 || "").toUpperCase() })
    if (entry.name) isoByName.set(entry.name.toLowerCase().trim(), { iso2: (entry.Iso2 || "").toUpperCase(), iso3: (entry.Iso3 || "").toUpperCase() })
  }

  // 1. Countries & Non-India States
  const countriesMap = new Map()
  const statesMap = new Map()

  for (const c of cnStatesRes.data) {
    const name = String(c.name || "").trim()
    if (!name) continue
    const isoFromTable = isoByName.get(name.toLowerCase()) || isoByIso2.get(String(c.iso2 || "").toUpperCase())
    const iso2 = (c.iso2 || isoFromTable?.iso2 || "").toUpperCase()
    const iso3 = (c.iso3 || isoFromTable?.iso3 || "").toUpperCase()
    const id = iso2 || slugify(name).toUpperCase()

    if (!countriesMap.has(id)) {
      countriesMap.set(id, { id, name, iso2: iso2 || null, iso3: iso3 || null })
    }

    // For non-India countries, import states from CountriesNow
    if (id !== "IN" && Array.isArray(c.states)) {
      for (const s of c.states) {
        const sName = String(s.name || "").trim()
        if (!sName) continue
        const sId = `${id}-${slugify(sName)}`
        if (!statesMap.has(sId)) {
          statesMap.set(sId, {
            id: sId,
            country_id: id,
            name: sName,
            state_code: s.state_code ? String(s.state_code).trim() : null,
          })
        }
      }
    }
  }

  // Ensure India is present
  if (!countriesMap.has("IN")) {
    countriesMap.set("IN", { id: "IN", name: "India", iso2: "IN", iso3: "IND" })
  }

  // 2. India States (Official LGD 1-state.csv)
  const lgdStateRows = parseCsv(lgdStatesCsv)
  const indiaStateIdByCode = new Map()
  for (const r of lgdStateRows) {
    const code = String(r["State Code"] || "").trim()
    const rawName = r["State Name"]
    const name = formatLocationName(rawName)
    if (!code || !name) continue
    const id = `IN-${code}`
    indiaStateIdByCode.set(code, id)
    statesMap.set(id, {
      id,
      country_id: "IN",
      name,
      state_code: code,
    })
  }

  // 3. India Districts (Official LGD 2-district.csv)
  const lgdDistrictRows = parseCsv(lgdDistrictsCsv)
  const districtsMap = new Map()
  const districtIdByCode = new Map()

  for (const r of lgdDistrictRows) {
    const stateCode = String(r["State Code"] || "").trim()
    const distCode = String(r["District Code"] || "").trim()
    const name = formatLocationName(r["District Name"])
    const stateId = indiaStateIdByCode.get(stateCode)
    if (!stateId || !distCode || !name) continue

    const id = `IN-D-${distCode}`
    districtIdByCode.set(distCode, id)
    districtsMap.set(id, {
      id,
      state_id: stateId,
      name,
      lgd_code: distCode,
    })
  }

  // 4. India Blocks (Official LGD blocks.csv, with 3-subdistrict.csv fallback ONLY for districts lacking CD blocks)
  const lgdBlockRows = parseCsv(lgdBlocksCsv)
  const blocksMap = new Map()
  const districtsWithBlocks = new Set()

  for (const r of lgdBlockRows) {
    const distCode = String(r["District Code"] || "").trim()
    const blockCode = String(r["Block Code"] || "").trim()
    const name = formatLocationName(r["Block Name"])
    const districtId = districtIdByCode.get(distCode)
    if (!districtId || !blockCode || !name) continue

    const dedupeKey = `${districtId}::${name.toLowerCase()}`
    if (!blocksMap.has(dedupeKey)) {
      blocksMap.set(dedupeKey, {
        id: `IN-B-${blockCode}`,
        district_id: districtId,
        name,
        lgd_code: blockCode,
      })
      districtsWithBlocks.add(districtId)
    }
  }

  // Sub-district fallback only for Indian districts that have zero entries in blocks.csv (e.g., urban/metro districts)
  const lgdSubdistrictRows = parseCsv(lgdSubdistrictsCsv)
  let subdistrictFallbackCount = 0
  for (const r of lgdSubdistrictRows) {
    const distCode = String(r["District Code"] || "").trim()
    const subCode = String(r["Sub-district Code"] || "").trim()
    const name = formatLocationName(r["Sub-district Name"])
    const districtId = districtIdByCode.get(distCode)
    if (!districtId || !subCode || !name) continue
    if (districtsWithBlocks.has(districtId)) continue

    const dedupeKey = `${districtId}::${name.toLowerCase()}`
    if (!blocksMap.has(dedupeKey)) {
      blocksMap.set(dedupeKey, {
        id: `IN-SD-${subCode}`,
        district_id: districtId,
        name,
        lgd_code: subCode,
      })
      subdistrictFallbackCount++
    }
  }

  // Sort everything alphabetically
  const sortByName = (a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" })

  const countries = Array.from(countriesMap.values()).sort(sortByName)
  const states = Array.from(statesMap.values()).sort(sortByName)
  const districts = Array.from(districtsMap.values()).sort(sortByName)
  const blocks = Array.from(blocksMap.values()).sort(sortByName)

  await fs.mkdir(OUT_DIR, { recursive: true })
  await Promise.all([
    fs.writeFile(path.join(OUT_DIR, "countries.json"), JSON.stringify(countries)),
    fs.writeFile(path.join(OUT_DIR, "states.json"), JSON.stringify(states)),
    fs.writeFile(path.join(OUT_DIR, "districts.json"), JSON.stringify(districts)),
    fs.writeFile(path.join(OUT_DIR, "blocks.json"), JSON.stringify(blocks)),
  ])

  const odishaStates = states.filter((s) => s.country_id === "IN")
  const mayurbhanj = districts.find((d) => d.name.toLowerCase() === "mayurbhanj")
  const mayurbhanjBlocks = mayurbhanj
    ? blocks.filter((b) => b.district_id === mayurbhanj.id)
    : []

  console.log("Import complete:")
  console.log(`- Countries: ${countries.length}`)
  console.log(`- States (all): ${states.length} (India LGD: ${odishaStates.length})`)
  console.log(`- Districts (India LGD): ${districts.length}`)
  console.log(`- Blocks (India LGD): ${blocks.length} (sub-district fallback entries: ${subdistrictFallbackCount})`)
  console.log(`- Sample Mayurbhanj blocks (${mayurbhanjBlocks.length}):`, mayurbhanjBlocks.slice(0, 5).map((b) => `${b.name} (${b.lgd_code})`))
}

main().catch((err) => {
  console.error("Location import failed:", err)
  process.exit(1)
})
