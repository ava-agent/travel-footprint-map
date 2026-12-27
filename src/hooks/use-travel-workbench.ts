import { useMemo } from "react"

import { footprintPoints } from "@/data/travel-report"
import { workbenchFootprints, type WorkbenchDestination } from "@/data/travel-workbench-demo"
import { useWorkspace } from "@/hooks/use-workspace"
import {
  computeAverageRecommendationScore, createSanitizedExport, rankRecommendations,
  summarizeWorkbench, updateCandidateStatus, type DestinationStatus, type WorkbenchFilters,
} from "@/lib/travel-workbench"
import { changeVisit, visitEntries, visitPoints, type Visit } from "@/lib/visits"
import { freshWorkspace } from "@/lib/workspace"

export function useTravelWorkbench() {
  const session = useWorkspace()
  const { workspace, change, demo } = session
  const { visits, filters, candidates } = workspace
  const footprints = useMemo(() => demo ? workbenchFootprints : visitEntries(visits), [demo, visits])
  const points = useMemo(() => demo ? footprintPoints : visitPoints(visits), [demo, visits])
  const ranked = useMemo(() => rankRecommendations(candidates, filters, footprints), [candidates, filters, footprints])
  const summary = useMemo(() => summarizeWorkbench(footprints, candidates), [footprints, candidates])
  const averageScore = useMemo(() =>
    computeAverageRecommendationScore(candidates, filters, footprints), [candidates, filters, footprints])
  const sanitizedExport = useMemo(() =>
    createSanitizedExport(footprints, candidates, filters), [candidates, filters, footprints])
  const candidateById = useMemo(() => new Map(candidates.map(candidate => [candidate.id, candidate])), [candidates])

  const updateFilter = <Key extends keyof WorkbenchFilters>(key: Key, value: WorkbenchFilters[Key]) =>
    change({ ...workspace, filters: { ...filters, [key]: value } })

  const setCandidateStatus = (candidateId: string, status: DestinationStatus) =>
    change({ ...workspace, candidates: updateCandidateStatus(candidates, candidateId, status) as WorkbenchDestination[] })

  function editVisit(previous: Visit | null, next: Visit | null) {
    if (demo && !previous && next) return session.startPersonalMap(next)
    if (demo) throw new Error("请切换至个人档案。")
    change({ ...workspace, visits: changeVisit(visits, previous, next) })
    return true
  }

  return {
    session, visits, editVisit, points, filters, candidates, ranked,
    topChoice: ranked.find(candidate => candidate.status !== "visited"),
    summary, averageScore, sanitizedExport, candidateById,
    updateFilter, setCandidateStatus,
    resetWorkbench: () => change({ ...freshWorkspace(), visits }),
  }
}

export type TravelWorkbench = ReturnType<typeof useTravelWorkbench>
