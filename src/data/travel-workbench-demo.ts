import { footprintPoints } from "@/data/travel-report"
export { workbenchCandidates, type WorkbenchDestination } from "./destinations"
import type {
  FootprintEntry,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

export const workbenchFootprints: FootprintEntry[] = footprintPoints.map(
  (point, index) => ({
    id: `footprint-${String(index + 1).padStart(3, "0")}`,
    label: point.name,
    province: point.region,
    visitedAt: "",
    status: "visited",
    source: "reference",
    coordinates: point.coordinates,
  }),
)

export const defaultWorkbenchFilters: WorkbenchFilters = {
  budgetPressure: 65,
  freshness: 75,
  transportDifficulty: 30,
  weekendFit: "great",
}
