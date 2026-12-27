import { describe, expect, it } from "vitest"
import { ideas } from "@/lib/notebook"
import { libraryPlaces } from "@/data/library-places"
import { deltaActivities, domesticCandidates, domesticRouteSummaries } from "@/data/travel-report"

describe("destination library geography", () => {
  it("covers exactly the public catalogue and rejects accidental title drift", () => {
    const entries = Object.entries(libraryPlaces)
    expect(entries.length).toBe(80)
    expect(Object.keys(libraryPlaces).sort()).toEqual(ideas.map(item => item.title).sort())
    for (const [title, place] of entries) {
      expect(place.name, title).toBeTruthy()
      expect(place.source, title).toBeTruthy()
      expect(Math.abs(place.lon)).toBeLessThanOrEqual(180)
      expect(Math.abs(place.lat)).toBeLessThanOrEqual(90)
    }
  })
  it("keeps the regional data in the correct raster extents", () => {
    for (const item of deltaActivities) {
      const { lon, lat } = libraryPlaces[item.title]
      expect(lon).toBeGreaterThan(120)
      expect(lon).toBeLessThan(123)
      expect(lat).toBeGreaterThan(30)
      expect(lat).toBeLessThan(33)
    }
    for (const item of [...domesticCandidates, ...domesticRouteSummaries]) {
      const { lon, lat } = libraryPlaces[item.title]
      expect(lon).toBeGreaterThan(73)
      expect(lon).toBeLessThan(136)
      expect(lat).toBeGreaterThan(18)
      expect(lat).toBeLessThan(54)
    }
    expect(new Set(deltaActivities.map(item => libraryPlaces[item.title].name)).size).toBe(6)
  })
  it("keeps cross-hemisphere sentinels and city-level grouping", () => {
    const find = (name: string) => Object.values(libraryPlaces).find(item => item.name === name)!
    expect(find("费尔班克斯").lon).toBeLessThan(-145)
    expect(find("凯恩斯").lat).toBeLessThan(-16)
    expect(find("香港").lon).toBeCloseTo(114.18, 2)
    expect(find("上海").lon).toBeLessThan(find("横沙岛").lon)
    expect(find("昆山").lat).toBeLessThan(find("常熟").lat)
  })
})
