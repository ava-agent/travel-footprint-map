export type DestinationStatus = "visited" | "want" | "later"
export type WeekendFit = "any" | "good" | "great"

export interface FootprintEntry {
  id: string
  label: string
  province: string
  visitedAt: string
  status: "visited"
  source: "manual" | "import" | "reference"
  coordinates?: [number, number]
  privateNote?: string
  rawAddress?: string
  sourceAccount?: string
}

export interface DestinationCandidate {
  id: string
  label: string
  region: string
  status: DestinationStatus
  scores: {
    freshness: number
    access: number
    weekendFit: number
    value: number
    budget: number
  }
  references: string[]
}

export interface WorkbenchFilters {
  budgetPressure: number
  freshness: number
  transportDifficulty: number
  weekendFit: WeekendFit
}

export interface RankedDestination extends DestinationCandidate {
  totalScore: number
  reasons: string[]
}

export interface SanitizedExport {
  exportedAt: string
  privacyBoundary: string
  preferences: WorkbenchFilters
  footprints: Array<
    Pick<FootprintEntry, "id" | "label" | "province" | "visitedAt" | "status" | "source">
  >
  recommendations: Array<
    Pick<DestinationCandidate, "id" | "label" | "region" | "status" | "references"> & {
      score: number
    }
  >
}

const clampScore = (score: number) => Math.max(0, Math.min(100, Math.round(score)))

const average = (values: number[]) => {
  if (values.length === 0) return 0
  return values.reduce((total, value) => total + value, 0) / values.length
}

const scoreCandidate = (
  candidate: DestinationCandidate,
  filters: WorkbenchFilters,
) => {
  const freshnessWeight = 0.08 + (filters.freshness / 100) * 0.52
  const transportWeight = 0.08 + ((100 - filters.transportDifficulty) / 100) * 0.32
  const weekendWeight =
    filters.weekendFit === "great" ? 0.3 : filters.weekendFit === "good" ? 0.18 : 0.08
  const budgetWeight = 0.08 + (filters.budgetPressure / 100) * 0.16
  const valueWeight = 0.14
  const totalWeight =
    freshnessWeight + transportWeight + weekendWeight + budgetWeight + valueWeight

  return clampScore(
    (candidate.scores.freshness * freshnessWeight +
      candidate.scores.access * transportWeight +
      candidate.scores.weekendFit * weekendWeight +
      candidate.scores.budget * budgetWeight +
      candidate.scores.value * valueWeight) /
      totalWeight,
  )
}

const buildReasons = (
  candidate: DestinationCandidate,
  filters: WorkbenchFilters,
  visitedRegions: Set<string>,
) => {
  const reasons: string[] = []

  if (candidate.status === "visited") reasons.push("Already visited")

  if (!visitedRegions.has(candidate.region)) reasons.push("New region")
  if (candidate.scores.access >= 75 && filters.transportDifficulty <= 40) {
    reasons.push("Easy to reach")
  }
  if (candidate.scores.weekendFit >= 80 && filters.weekendFit !== "any") {
    reasons.push("Weekend-ready")
  }
  if (candidate.scores.value >= 75) reasons.push("Good value")
  if (candidate.scores.freshness >= filters.freshness) reasons.push("Fresh option")

  return reasons.slice(0, 4)
}

export const rankRecommendations = (
  candidates: DestinationCandidate[],
  filters: WorkbenchFilters,
  footprints: FootprintEntry[],
): RankedDestination[] => {
  const visitedRegions = new Set(footprints.map((footprint) => footprint.province))

  return candidates
    .map((candidate) => ({
      ...candidate,
      totalScore: scoreCandidate(candidate, filters),
      reasons: buildReasons(candidate, filters, visitedRegions),
    }))
    .sort((left, right) => {
      const visitedDelta = Number(left.status === "visited") - Number(right.status === "visited")
      return visitedDelta || right.totalScore - left.totalScore
    })
}

export const updateCandidateStatus = (
  candidates: DestinationCandidate[],
  candidateId: string,
  status: DestinationStatus,
): DestinationCandidate[] => {
  return candidates.map((candidate) =>
    candidate.id === candidateId ? { ...candidate, status } : candidate,
  )
}

export const summarizeWorkbench = (
  footprints: FootprintEntry[],
  candidates: DestinationCandidate[],
) => {
  const visitedRegions = new Set(footprints.map((footprint) => footprint.province))

  return {
    visitedCities: footprints.length,
    visitedRegions: visitedRegions.size,
    wantedDestinations: candidates.filter((candidate) => candidate.status === "want").length,
    laterDestinations: candidates.filter((candidate) => candidate.status === "later").length,
    sanitizedRecords: footprints.filter(
      (footprint) =>
        Boolean(footprint.coordinates) ||
        Boolean(footprint.privateNote) ||
        Boolean(footprint.rawAddress) ||
        Boolean(footprint.sourceAccount),
    ).length,
  }
}

export const createSanitizedExport = (
  footprints: FootprintEntry[],
  candidates: DestinationCandidate[],
  filters: WorkbenchFilters = {
    budgetPressure: 50,
    freshness: 50,
    transportDifficulty: 50,
    weekendFit: "any",
  },
): SanitizedExport => {
  const ranked = rankRecommendations(candidates, filters, footprints)

  return {
    exportedAt: new Date().toISOString(),
    privacyBoundary:
      "不包含精确坐标、原始地址、账号标识、私人备注、费用账单或原始路径记录。No exact coordinates, raw addresses, account identifiers, private notes, cost bills, or original path records are included.",
    preferences: { ...filters },
    footprints: footprints.map(({ id, label, province, visitedAt, status, source }) => ({
      id,
      label,
      province,
      visitedAt,
      status,
      source,
    })),
    recommendations: ranked.map(({ id, label, region, status, references, totalScore }) => ({
      id,
      label,
      region,
      status,
      references,
      score: totalScore,
    })),
  }
}

export const computeAverageRecommendationScore = (
  candidates: DestinationCandidate[],
  filters: WorkbenchFilters,
  footprints: FootprintEntry[],
) => {
  const activeCandidates = candidates.filter((candidate) => candidate.status !== "visited")
  return clampScore(
    average(
      rankRecommendations(activeCandidates, filters, footprints)
        .map((candidate) => candidate.totalScore),
    ),
  )
}
