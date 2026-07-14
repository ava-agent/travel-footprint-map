import { useEffect, useMemo, useState } from "react"

import {
  defaultWorkbenchFilters,
  workbenchCandidates,
  workbenchFootprints,
  type WorkbenchDestination,
} from "@/data/travel-workbench-demo"
import {
  computeAverageRecommendationScore,
  createSanitizedExport,
  rankRecommendations,
  summarizeWorkbench,
  updateCandidateStatus,
  type DestinationStatus,
  type WorkbenchFilters,
} from "@/lib/travel-workbench"
import {
  clearWorkbenchSnapshot,
  loadWorkbenchSnapshot,
  saveWorkbenchSnapshot,
} from "@/lib/workbench-storage"

const browserStorage = () => typeof window === "undefined" ? null : window.localStorage

export function useTravelWorkbench() {
  const initialSnapshot = useMemo(
    () => loadWorkbenchSnapshot(
      browserStorage(),
      defaultWorkbenchFilters,
      workbenchCandidates,
    ),
    [],
  )
  const [filters, setFilters] = useState<WorkbenchFilters>(initialSnapshot.filters)
  const [candidates, setCandidates] = useState<WorkbenchDestination[]>(
    initialSnapshot.candidates,
  )

  useEffect(() => {
    saveWorkbenchSnapshot(browserStorage(), { filters, candidates })
  }, [candidates, filters])

  const ranked = useMemo(
    () => rankRecommendations(candidates, filters, workbenchFootprints),
    [candidates, filters],
  )
  const summary = useMemo(
    () => summarizeWorkbench(workbenchFootprints, candidates),
    [candidates],
  )
  const averageScore = useMemo(
    () => computeAverageRecommendationScore(candidates, filters, workbenchFootprints),
    [candidates, filters],
  )
  const sanitizedExport = useMemo(
    () => createSanitizedExport(workbenchFootprints, candidates, filters),
    [candidates, filters],
  )
  const candidateById = useMemo(
    () => new Map(candidates.map((candidate) => [candidate.id, candidate])),
    [candidates],
  )

  const updateFilter = <Key extends keyof WorkbenchFilters>(
    key: Key,
    value: WorkbenchFilters[Key],
  ) => setFilters((current) => ({ ...current, [key]: value }))

  const setCandidateStatus = (candidateId: string, status: DestinationStatus) => {
    setCandidates((current) =>
      updateCandidateStatus(current, candidateId, status) as WorkbenchDestination[],
    )
  }

  const resetWorkbench = () => {
    clearWorkbenchSnapshot(browserStorage())
    setFilters(defaultWorkbenchFilters)
    setCandidates(workbenchCandidates)
  }

  return {
    filters,
    candidates,
    ranked,
    summary,
    averageScore,
    sanitizedExport,
    candidateById,
    updateFilter,
    setCandidateStatus,
    resetWorkbench,
  }
}
