import cities from "@/data/cities.json"
import { regions, type FootprintPoint } from "@/data/travel-report"
import type { FootprintEntry } from "@/lib/travel-workbench"

export type Visit = { placeId: string; quarter: string }
type Place = {
  id: string
  name: string
  province: string
  center: [number, number]
}

export const locations: Place[] = cities.map(([id, name, province, lon, lat]) => ({
  id: String(id), name: String(name), province: String(province),
  center: [Number(lon), Number(lat)],
}))
export const locationById = new Map(locations.map(place => [place.id, place]))
export const maxVisits = 1000
export const visitKey = ({ placeId, quarter }: Visit) => placeId + ":" + quarter

export function currentQuarter(now = new Date()) {
  return now.getFullYear() + "-Q" + (Math.floor(now.getMonth() / 3) + 1)
}

export function quarterLabel(quarter: string) {
  return quarter.slice(0, 4) + " 年第 " + quarter.slice(-1) + " 季度"
}

export function findLocations(query: string) {
  const text = query.trim().replace(/\s+/g, "")
  if (!text) return locations
  const priority = ({ name }: Place) => name === text || name === text + "市" ? 0 :
    name.startsWith(text) ? 1 : name.includes(text) ? 2 : 3
  return locations.filter(place => (place.province + place.name).includes(text))
    .sort((a, b) => priority(a) - priority(b))
}

export function validVisit(value: unknown): value is Visit {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false
  const { placeId, quarter } = value as Visit
  return typeof placeId === "string" && locationById.has(placeId) &&
    typeof quarter === "string" && /^(19|20)\d{2}-Q[1-4]$/.test(quarter)
}

export function changeVisit(visits: Visit[], previous: Visit | null, next: Visit | null) {
  const existing = previous ? visits.findIndex(v => visitKey(v) === visitKey(previous)) : -1
  if (previous && existing < 0) throw new Error("这条足迹已变更，请重新选择。")
  const updated = visits.filter((_, index) => index !== existing)
  if (!next) return updated
  if (!validVisit(next) || next.quarter > currentQuarter()) throw new Error("请选择有效地点和已到的季度。")
  if (updated.length >= maxVisits) throw new Error("已达到 1,000 条足迹上限。")
  if (updated.some(v => visitKey(v) === visitKey(next))) {
    throw new Error("这个地点在该季度已经记录过了。")
  }
  return [{ placeId: next.placeId, quarter: next.quarter }, ...updated]
    .sort((a, b) => b.quarter.localeCompare(a.quarter))
}

export function visitEntries(visits: Visit[]): FootprintEntry[] {
  return visits.map(({ placeId, quarter }, index) => {
    const place = locationById.get(placeId)!
    return {
      id: "visit-" + (index + 1), label: place.name, province: place.province,
      visitedAt: quarter, status: "visited", source: "manual", coordinates: place.center,
    }
  })
}

export function visitPoints(visits: Visit[]): FootprintPoint[] {
  const counts = new Map<string, number>()
  for (const visit of visits) counts.set(visit.placeId, (counts.get(visit.placeId) ?? 0) + 1)
  return Array.from(counts, ([id, count]) => {
    const place = locationById.get(id)!
    const index = Number(id.slice(0, 2)) % regions.length
    return {
      name: place.name, region: place.province, color: regions[index].color,
      coordinates: place.center, value: [...place.center, count],
    }
  })
}

const placeByLabel = new Map(locations.map(place => [place.province + ":" + place.name, place]))

export function previewImport(text: string, visits: Visit[]) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("文件格式错误，请选择足迹导出的 JSON 文件。")
  }
  if (data?.kind === "travel-footprint-private") {
    throw new Error("这是私用档案备份。请在「切换档案」中选择「备份与恢复」。")
  }
  if (!Array.isArray(data?.footprints) || data.footprints.length > maxVisits) {
    throw new Error("文件中缺少足迹列表或记录超过 1,000 条。")
  }
  const next: Visit[] = []
  const seen = new Set(visits.map(visitKey))
  let skipped = 0
  let duplicates = 0
  for (const row of data.footprints) {
    const place = typeof row?.province === "string" && typeof row.label === "string"
      ? placeByLabel.get(row.province + ":" + row.label) : undefined
    const visit = { placeId: place?.id, quarter: row?.visitedAt }
    if (!validVisit(visit) || visit.quarter > currentQuarter() || row?.status !== "visited") {
      skipped++
    } else if (seen.has(visitKey(visit))) {
      duplicates++
    } else {
      next.push(visit)
      seen.add(visitKey(visit))
    }
  }
  if (seen.size > maxVisits) throw new Error("合并后记录将超过 1,000 条。")
  return { next, duplicates, skipped }
}
