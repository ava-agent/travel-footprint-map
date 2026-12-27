import { describe, expect, it } from "vitest"
import {
  deltaActivities,
  domesticCandidates,
  footprintPoints,
  globalTypes,
  neighborCountries,
  regions,
} from "./travel-report"

describe("travel report data", () => {
  it("keeps the public report headline counts in sync", () => {
    const footprintCount = regions.reduce((sum, region) => sum + region.count, 0)

    expect(footprintCount).toBe(90)
    expect(regions).toHaveLength(7)
    expect(domesticCandidates).toHaveLength(14)
    expect(neighborCountries).toHaveLength(14)
    expect(globalTypes).toHaveLength(6)
    expect(footprintPoints).toHaveLength(90)
  })

  it("keeps the real-map footprint points aligned with region counts", () => {
    for (const region of regions) {
      const points = footprintPoints.filter((point) => point.region === region.name)

      expect(points).toHaveLength(region.count)
      expect(points.map((point) => point.name)).toEqual(region.cities)
    }
  })

  it("keeps all footprint coordinates within the intended China map bounds", () => {
    for (const point of footprintPoints) {
      const [longitude, latitude] = point.coordinates

      expect(longitude).toBeGreaterThanOrEqual(73)
      expect(longitude).toBeLessThanOrEqual(135)
      expect(latitude).toBeGreaterThanOrEqual(18)
      expect(latitude).toBeLessThanOrEqual(54)
      expect(point.value).toEqual([longitude, latitude, 1])
    }
  })

  it("retains the required public sections and no empty cards", () => {
    expect(deltaActivities).toHaveLength(12)
    expect(new Set(footprintPoints.map((point) => point.name)).size).toBe(footprintPoints.length)

    for (const card of [...deltaActivities, ...neighborCountries]) {
      expect(card.title.trim()).not.toHaveLength(0)
      expect(card.description.trim()).not.toHaveLength(0)
    }
  })
})
