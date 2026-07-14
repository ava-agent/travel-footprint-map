import { describe, expect, it } from "vitest"

import { footprintPoints } from "@/data/travel-report"
import {
  defaultWorkbenchFilters,
  workbenchCandidates,
  workbenchFootprints,
} from "@/data/travel-workbench-demo"
import { createSanitizedExport, rankRecommendations } from "@/lib/travel-workbench"

describe("travel workbench demo data", () => {
  it("keeps the decision workbench aligned with every public map point", () => {
    expect(workbenchFootprints).toHaveLength(footprintPoints.length)
    expect(new Set(workbenchFootprints.map((footprint) => footprint.id)).size).toBe(
      footprintPoints.length,
    )
  })

  it("gives every recommendation enough public evidence for display", () => {
    expect(workbenchCandidates.length).toBeGreaterThanOrEqual(6)
    expect(
      workbenchCandidates.every((candidate) => candidate.references.length >= 3),
    ).toBe(true)
  })

  it("changes the top destination when the user switches from short trips to exploration", () => {
    const shortTripTop = rankRecommendations(
      workbenchCandidates,
      defaultWorkbenchFilters,
      workbenchFootprints,
    )[0]
    const explorationTop = rankRecommendations(
      workbenchCandidates,
      {
        ...defaultWorkbenchFilters,
        freshness: 100,
        budgetPressure: 20,
        transportDifficulty: 100,
        weekendFit: "any",
      },
      workbenchFootprints,
    )[0]

    expect(shortTripTop.label).toBe("山西古建 · 黑神话线")
    expect(explorationTop.label).toBe("滇西南 · 景迈山与翁丁")
  })

  it("removes private demo fields from the full 90-point export", () => {
    const serialized = JSON.stringify(
      createSanitizedExport(workbenchFootprints, workbenchCandidates),
    )

    expect(serialized).not.toContain("示例精确地址")
    expect(serialized).not.toContain("private-source@example.com")
    expect(serialized).not.toContain("仅用于演示脱敏")
    expect(serialized).not.toContain(String(footprintPoints[0].coordinates[0]))
  })
})
