import { describe, it, expect } from "vitest"
import { visitRecap } from "./visit-recap"

const visits = [
  { placeId: "330100", quarter: "2025-Q4" },
  { placeId: "330100", quarter: "2023-Q2" },
  { placeId: "330100", quarter: "2025-Q1" },
  { placeId: "330200", quarter: "2025-Q1" },
]

describe("visit recap", () => {
  it("uses the earliest known quarter across years for each city", () => {
    const current = visitRecap(visits, "2025")
    expect(current).toMatchObject({ total: 3, firsts: 1, repeats: 2, seasons: [2, 0, 0, 1] })
    expect(current.quarters[1]).toEqual(["2025-Q1", [
      { id: "330100", province: "浙江省", name: "杭州市", first: false },
      { id: "330200", province: "浙江省", name: "宁波市", first: true },
    ]])
    expect(visits[0].quarter).toBe("2025-Q4")
  })
  it("ignores duplicate imports and distinguishes cities within the same province", () => {
    const all = visitRecap([...visits, visits[0]], "")
    expect(all).toMatchObject({ total: 4, firsts: 2, repeats: 2, seasons: [2, 1, 0, 1] })
    expect(all.quarters.map(([key]) => key)).toEqual(["2025-Q4", "2025-Q1", "2023-Q2"])
  })
  it("has no synthetic entries for an empty map or an unrecorded year", () => {
    expect(visitRecap([], "")).toEqual(visitRecap(visits, "2024"))
    expect(visitRecap(visits, "2023").repeats).toBe(0)
  })
})
