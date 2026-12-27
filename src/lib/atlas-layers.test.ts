import { readFileSync } from "node:fs"
import { parseGeoJSON } from "echarts/core"
import { describe, expect, it } from "vitest"
import { footprintPoints } from "@/data/travel-report"
import { locations, visitPoints } from "@/lib/visits"
import { provinceOf, provinceNames, provincialPoints, provinceCounts, provinceShade, yearsOf, yearlyPoints } from "./atlas-layers"

describe("atlas coverage", () => {
  it("matches every sample point to a single real province, including merged labels", () => {
    const regions = parseGeoJSON(JSON.parse(readFileSync("public/china.json", "utf8")), "name")
    const names = regions.map(region => region.name).filter(Boolean)
    expect(names.sort()).toEqual([...provinceNames].sort())
    expect(names).toHaveLength(34)
    for (const point of footprintPoints) {
      expect(provinceOf(point), point.name).toBe(regions.find(region => region.contain(point.coordinates))?.name)
    }
    const counts = provinceCounts(footprintPoints)
    expect(counts.size).toBe(32)
    expect(counts.get("云南省")).toBe(7)
    expect([...counts.values()].reduce((n, m) => n + m, 0)).toBe(90)
    expect(provinceCounts(provincialPoints(footprintPoints))).toEqual(counts)
    expect(footprintPoints[0].region).toBe("华北/山东/中原")
  })

  it("counts each city once per province and respects the selected year", () => {
    const id = (name: string) => locations.find(p => p.name === name)!.id
    const visits = [
      { placeId: id("太原市"), quarter: "2022-Q1" },
      { placeId: id("太原市"), quarter: "2024-Q1" },
      { placeId: id("太原市"), quarter: "2024-Q2" },
      { placeId: id("大同市"), quarter: "2022-Q4" },
      { placeId: id("西安市"), quarter: "2022-Q4" },
    ]
    expect(yearsOf(visits)).toEqual(["2024","2022"])
    expect(yearsOf([])).toEqual([])
    expect(provinceCounts(visitPoints(visits))).toEqual(new Map([["山西省", 2],["陕西省", 1]]))
    expect(yearlyPoints(visits,"2024")[0].value[2]).toBe(2)
    expect(provinceCounts(yearlyPoints(visits,"2024"))).toEqual(new Map([["山西省",1]]))
    expect(yearlyPoints(visits,"2023")).toEqual([])
    expect(provinceOf(visitPoints(visits)[0])).toBe("山西省")
  })

  it("keeps all five buckets distinct at their endpoints", () => {
    expect(new Set([0, 1, 2, 4, 7].map(provinceShade)).size).toBe(5)
    expect(provinceShade(3)).toBe(provinceShade(2))
    expect(provinceShade(6)).toBe(provinceShade(4))
    expect(provinceShade(1000)).toBe(provinceShade(7))
  })
})
