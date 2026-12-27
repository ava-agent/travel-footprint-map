import { locationById, visitKey, type Visit } from "./visits"

type RecapEntry = { id: string; name: string; province: string; first: boolean }

export function visitRecap(visits: readonly Visit[], year: string) {
  const seen = new Set<string>()
  const dates = new Map<string, RecapEntry[]>()
  const seasons = [0, 0, 0, 0]
  const unique = new Map(visits.map(visit => [visitKey(visit), visit]))
  const ordered = [...unique.values()].sort((a, b) => a.quarter.localeCompare(b.quarter))
  let total = 0
  let firsts = 0
  for (const { placeId, quarter } of ordered) {
    const place = locationById.get(placeId)
    if (!place) continue
    const first = !seen.has(placeId)
    // Account for earlier years even if the map is filtered to a single year.
    seen.add(placeId)
    if (year && !quarter.startsWith(year + "-Q")) continue
    total++
    if (first) firsts++
    seasons[Number(quarter.at(-1)) - 1]++
    const rows = dates.get(quarter) ?? []
    rows.push({ id: place.id, name: place.name, province: place.province, first })
    dates.set(quarter, rows)
  }
  return { total, firsts, repeats: total - firsts, seasons, quarters: [...dates].reverse() }
}
