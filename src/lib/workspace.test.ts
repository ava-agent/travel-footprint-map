import { describe, expect, it } from "vitest"
import { defaultWorkbenchFilters, workbenchCandidates } from "@/data/travel-workbench-demo"
import { createSanitizedExport, rankRecommendations, summarizeWorkbench } from "@/lib/travel-workbench"
import { changeVisit, currentQuarter, findLocations, locations, previewImport, validVisit, visitEntries, visitPoints } from "@/lib/visits"
import { freshWorkspace, localKey, packWorkspace, readWorkspace, unpackWorkspace } from "@/lib/workspace"
import { findFootprints, mapView } from "@/lib/footprint-map"

const taiyuan = { placeId: "140100", quarter: "2024-Q2" }
const hangzhou = { placeId: "330100", quarter: "2023-Q4" }
const again = { ...taiyuan, quarter: "2025-Q1" }
const example = [again, taiyuan, hangzhou]

describe("personal footprint records", () => {
  it("uses unique real administrative centers and puts exact city matches first", () => {
    expect(new Set(locations.map(l => l.id)).size).toBe(locations.length)
    expect(new Set(locations.map(l => l.province)).size).toBe(34)
    expect(locations.length).toBeGreaterThan(335)
    expect(locations.every(({ center: [x, y] }) => x > 73 && x < 136 && y > 15 && y < 54)).toBe(true)
    expect(findLocations("杭州")[0]).toMatchObject({ id: "330100", province: "浙江省", center: [120.15, 30.29] })
    expect(findLocations("山西省").every(l => l.province === "山西省")).toBe(true)
    expect(findLocations("吉林")[0].name).toBe("吉林市")
    expect(findLocations("无此地点")).toEqual([])
  })

  it("validates quarter boundaries in local time, not UTC", () => {
    expect(currentQuarter(new Date(2026, 2, 31, 23, 59))).toBe("2026-Q1")
    expect(currentQuarter(new Date(2026, 3, 1))).toBe("2026-Q2")
    for (const quarter of ["2024-Q0", "2024-Q5", "2024-01-02", "2023-Q1 raw"]) {
      expect(validVisit({ ...hangzhou, quarter })).toBe(false)
    }
    expect(() => changeVisit([], null, { ...hangzhou, quarter: "2099-Q4" })).toThrow("季度")
    expect(() => changeVisit([], null, { ...hangzhou, placeId: "123456" })).toThrow("地点")
  })

  it("supports revisits, edit and deletion without mutating old records", () => {
    expect(changeVisit([taiyuan, hangzhou], null, again)).toEqual(example)
    expect(() => changeVisit(example, null, taiyuan)).toThrow("已经记录")
    expect(() => changeVisit(example, again, taiyuan)).toThrow("已经记录")
    expect(() => changeVisit([], taiyuan, null)).toThrow("变更")
    expect(changeVisit([taiyuan], taiyuan, hangzhou)).toEqual([hangzhou])
    expect(changeVisit(example, again, null)).toEqual([taiyuan, hangzhou])
    expect(example).toHaveLength(3)
  })

  it("counts only unique locations for the map and the advice summary", () => {
    const points = visitPoints(example)
    expect(points).toHaveLength(2)
    expect(points[0].value[2]).toBe(2)
    expect(summarizeWorkbench(visitEntries(example), [])).toMatchObject({ visitedCities: 2, visitedRegions: 2 })
    expect(findFootprints("北京", null, points)).toEqual([])
    expect(findFootprints("太原", null, points)[0].region).toBe("山西省")
    expect(mapView(350, 350, [points[0]]).zoom).toBeLessThan(10)
    expect(mapView(350, 350, []).zoom).toBe(1)
  })

  it("changes ranking for a known province without counting repeats or marking the route complete", () => {
    const rank = (visits = [] as typeof example) => rankRecommendations(workbenchCandidates, defaultWorkbenchFilters, visitEntries(visits))
    const original = rank()[0]
    const visited = rank([taiyuan]).find(c => c.id === original.id)!
    expect(original.region).toBe("山西省")
    expect(visited.totalScore).toBe(original.totalScore - 6)
    expect(visited.status).toBe("want")
    expect(visited.reasons).not.toContain("New region")
    expect(rank([taiyuan])[0].region).not.toBe(original.region)
    expect(rank([again, taiyuan])).toEqual(rank([taiyuan]))
    expect(rank([hangzhou])[0]).toEqual(original)
  })
})

describe("workspace persistence and privacy", () => {
  it("serializes only stable IDs, quarters, preference values and allowed statuses", () => {
    const w = freshWorkspace()
    const visit = { ...taiyuan, note: "sensitive", coords: [1, 2] }
    const doc = packWorkspace({ ...w, visits: [visit] })
    expect(doc.visits).toEqual([taiyuan])
    expect(JSON.stringify(doc)).not.toMatch(/sensitive|coords|references|summary|coordinates|label/)
    expect(unpackWorkspace(doc)).toEqual({ ...w, visits: [taiyuan] })
  })

  it("never interprets invalid stored data as an empty document", () => {
    const doc = packWorkspace(freshWorkspace())
    for (const invalid of [null, [], {}, { ...doc, version: 999 }, { ...doc, visits: [null] },
      { ...doc, visits: [taiyuan, taiyuan] }, { ...doc, visits: [hangzhou, { placeId: "888888", quarter: "2020-Q1" }] }]) {
      expect(() => unpackWorkspace(invalid)).toThrow("原数据已保留")
    }
  })

  it("keeps personal data independent from demo preferences and another local workspace", () => {
    const doc = packWorkspace({ ...freshWorkspace(), visits: [hangzhou] })
    doc.statuses["jeju-olle"] = "visited"
    doc.filters.freshness = 15
    const storage = { getItem: (key: string) => key === localKey("a") ? JSON.stringify(doc) : null } as Storage
    expect(readWorkspace(storage, "a").visits).toEqual([hangzhou])
    expect(readWorkspace(storage, "a").candidates.find(c => c.id === "jeju-olle")?.status).toBe("visited")
    expect(readWorkspace(storage, "b")).toEqual(freshWorkspace())
    expect(readWorkspace(storage, "demo")).toEqual(freshWorkspace())
  })

  it("round trips an export with deduplication and strips arbitrary imported fields and unknown dates", () => {
    const exported = createSanitizedExport(visitEntries(example), workbenchCandidates, defaultWorkbenchFilters)
    expect(previewImport(JSON.stringify(exported), []).next).toEqual(example)
    const first = exported.footprints[0]
    const mixed = { footprints: [
      { ...first, note: "secret", coordinates: [20, 31] }, first, exported.footprints[1],
      { ...first, visitedAt: "2099-Q1" }, { ...first, label: "private" }, { ...first, visitedAt: "" }, null,
    ] }
    expect(previewImport(JSON.stringify(mixed), [taiyuan])).toEqual({ next: [again], duplicates: 2, skipped: 4 })
    expect(() => previewImport("not json", [])).toThrow("文件格式")
    expect(() => previewImport("{}", [])).toThrow("缺少")
    expect(() => previewImport(JSON.stringify({ footprints: Array(1001).fill(first) }), [])).toThrow("1,000")
  })
})
