import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { footprintPoints, regions } from "@/data/travel-report"
import { findFootprints, isChinaBoundary, MAP_ASPECT, MAP_BOUNDS, mapView, MAX_ZOOM } from "./footprint-map"

describe("footprint atlas", () => {
  it("validates the production boundary instead of accepting a JSON error or rectangle placeholder", () => {
    const geo = JSON.parse(readFileSync("public/china.json", "utf8"))
    expect(geo.features).toHaveLength(35)
    expect(isChinaBoundary(geo)).toBe(true)
    expect(isChinaBoundary({ type: "FeatureCollection", features: [] })).toBe(false)
    expect(isChinaBoundary({ ...geo, features: Array(35).fill(geo.features[0]) })).toBe(false)
    geo.features[0].geometry.coordinates = [[[[0, 1]]]]
    expect(isChinaBoundary(geo)).toBe(false)
  })

  it("matches sub-places across groups but preserves the current scope when cleared", () => {
    expect(findFootprints(" 乌镇 ", "西北/青藏/新疆")[0].name).toBe("嘉兴/乌镇/西塘")
    expect(findFootprints("上海市", null)[0].name).toBe("上海")
    expect(findFootprints("", "长三角生活圈")).toHaveLength(15)
    expect(findFootprints("无此城市", null)).toEqual([])
    expect(findFootprints("", null)).toHaveLength(90)
  })

  for (const [width, height] of [[286, 340], [356, 360], [550, 518], [940, 574], [940, 678]]) {
    it(`keeps the full boundary and all seven sets of marks visible at ${width}x${height}`, () => {
      const span = MAP_BOUNDS[1][0] - MAP_BOUNDS[0][0]
      const national = mapView(width, height, footprintPoints)
      expect(national.size).toBeLessThan(width)
      expect(national.size * (MAP_BOUNDS[1][1] - MAP_BOUNDS[0][1]) / span / MAP_ASPECT).toBeLessThan(height)
      for (const region of regions) {
        const points = findFootprints("", region.name)
        const view = mapView(width, height, points)
        for (const point of points) {
          const [lon, lat] = point.coordinates
          expect(Math.abs(lon - view.center[0]) * view.size * view.zoom / span).toBeLessThanOrEqual(width / 2 - 52)
          expect(Math.abs(lat - view.center[1]) * view.size * view.zoom / span / MAP_ASPECT).toBeLessThanOrEqual(height / 2 - 52)
          const focused = mapView(width, height, points, point)
          expect(focused.center).toEqual(point.coordinates)
          expect(focused.zoom).toBeLessThanOrEqual(MAX_ZOOM)
        }
      }
    })
  }
})
