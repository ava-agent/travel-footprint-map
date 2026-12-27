import type { FootprintPoint } from "@/data/travel-report"
import demoProvinces from "@/data/demo-provinces.json"
import { locations, visitPoints, type Visit } from "@/lib/visits"

export const provinceNames = [...new Set(locations.map(p => p.province))]
// Derived from the representative point, never from the number of names in its label.
const demoLookup = new Map(Object.entries(demoProvinces)
  .flatMap(([province, cities]) => cities.map(city => [city, province] as const)))

export const provinceOf = (point: FootprintPoint) => provinceNames.includes(point.region)
  ? point.region : demoLookup.get(point.name)

export function provinceCounts(points: FootprintPoint[]) {
  const counts = new Map<string, number>()
  for (const point of points) {
    const province = provinceOf(point)
    if (province) counts.set(province, (counts.get(province) ?? 0) + 1)
  }
  return counts
}

export const shades = [
  { min: 0, label: "0", color: "#f6f9f6" },
  { min: 1, label: "1", color: "#bbe0ca" },
  { min: 2, label: "2-3", color: "#70bbad" },
  { min: 4, label: "4-6", color: "#258b81" },
  { min: 7, label: "7+", color: "#125650" },
]

export function provinceShade(count: number) {
  return shades.reduce((result, step) => count < step.min ? result : step.color, shades[0].color)
}

export function provincialPoints(points: FootprintPoint[]) {
  return points.map(point => ({ ...point, region: provinceOf(point) ?? point.region, color: "#f57f38" }))
}

export function yearsOf(visits: Visit[]) {
  return [...new Set(visits.map(visit => visit.quarter.slice(0, 4)))].sort().reverse()
}

export function yearlyPoints(visits: Visit[], year: string) {
  return visitPoints(visits.filter(visit => visit.quarter.startsWith(year + "-Q")))
}
