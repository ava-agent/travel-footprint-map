import { describe, expect, it } from "vitest"

import {
  createSanitizedExport,
  rankRecommendations,
  summarizeWorkbench,
  updateCandidateStatus,
  type DestinationCandidate,
  type FootprintEntry,
  type WorkbenchFilters,
} from "./travel-workbench"

const footprints: FootprintEntry[] = [
  {
    id: "fp-city-c",
    label: "City C",
    province: "Central Province",
    visitedAt: "2026-05-14",
    status: "visited",
    source: "manual",
    coordinates: [116.4074, 39.9042],
    privateNote: "secret hotel note",
    rawAddress: "private street address",
    sourceAccount: "personal@example.com",
  },
  {
    id: "fp-city-g",
    label: "City G",
    province: "West Province",
    visitedAt: "2025-10-03",
    status: "visited",
    source: "import",
    coordinates: [104.0668, 30.5728],
  },
]

const candidates: DestinationCandidate[] = [
  {
    id: "candidate-a",
    label: "Candidate A",
    region: "Central Province",
    status: "want",
    scores: {
      freshness: 82,
      access: 86,
      weekendFit: 88,
      value: 78,
      budget: 70,
    },
    references: ["OpenStreetMap", "Public trip guide"],
  },
  {
    id: "candidate-b",
    label: "Candidate B",
    region: "East Province",
    status: "later",
    scores: {
      freshness: 90,
      access: 54,
      weekendFit: 62,
      value: 82,
      budget: 44,
    },
    references: ["GADM", "Transit sample"],
  },
]

const filters: WorkbenchFilters = {
  budgetPressure: 45,
  freshness: 70,
  transportDifficulty: 25,
  weekendFit: "great",
}

describe("travel workbench helpers", () => {
  it("ranks recommendations by fit and explains why the top candidate matches", () => {
    const ranked = rankRecommendations(candidates, filters, footprints)

    expect(ranked.map((candidate) => candidate.id)).toEqual([
      "candidate-a",
      "candidate-b",
    ])
    expect(ranked[0].totalScore).toBeGreaterThan(80)
    expect(ranked[0].reasons).toContain("Weekend-ready")
    expect(ranked[0].reasons).toContain("Easy to reach")
  })

  it("updates candidate status without mutating the original list", () => {
    const updated = updateCandidateStatus(candidates, "candidate-b", "want")

    expect(updated.find((candidate) => candidate.id === "candidate-b")?.status).toBe(
      "want",
    )
    expect(candidates.find((candidate) => candidate.id === "candidate-b")?.status).toBe(
      "later",
    )
  })

  it("moves visited candidates behind active next-stop options", () => {
    const visitedTopCandidate = updateCandidateStatus(candidates, "candidate-a", "visited")
    const ranked = rankRecommendations(visitedTopCandidate, filters, footprints)

    expect(ranked.map((candidate) => candidate.id)).toEqual([
      "candidate-b",
      "candidate-a",
    ])
    expect(ranked[1].reasons[0]).toBe("Already visited")
  })

  it("summarizes visited, wanted, and later destinations for the command center", () => {
    const summary = summarizeWorkbench(footprints, candidates)

    expect(summary).toMatchObject({
      visitedCities: 2,
      visitedRegions: 2,
      wantedDestinations: 1,
      laterDestinations: 1,
      sanitizedRecords: 2,
    })
  })

  it("exports only sanitized shareable fields and strips private location data", () => {
    const exported = createSanitizedExport(footprints, candidates, filters)
    const serialized = JSON.stringify(exported)

    expect(exported.privacyBoundary).toContain("No exact coordinates")
    expect(exported.preferences).toEqual(filters)
    expect(exported.footprints[0]).toEqual({
      id: "fp-city-c",
      label: "City C",
      province: "Central Province",
      visitedAt: "2026-05-14",
      status: "visited",
      source: "manual",
    })
    expect(serialized).not.toContain("116.4074")
    expect(serialized).not.toContain("39.9042")
    expect(serialized).not.toContain("secret hotel note")
    expect(serialized).not.toContain("private street address")
    expect(serialized).not.toContain("personal@example.com")
  })

  it("exports recommendation scores using the active preferences", () => {
    const exported = createSanitizedExport(footprints, candidates, filters)
    const ranked = rankRecommendations(candidates, filters, footprints)

    expect(exported.recommendations.map(({ id, score }) => ({ id, score }))).toEqual(
      ranked.map(({ id, totalScore }) => ({ id, score: totalScore })),
    )
  })
})
