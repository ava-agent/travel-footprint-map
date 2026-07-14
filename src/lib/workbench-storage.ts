import type { WorkbenchDestination } from "@/data/travel-workbench-demo"
import type {
  DestinationStatus,
  WeekendFit,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

export const WORKBENCH_STORAGE_KEY = "travel-footprint-workbench-v2"
const LEGACY_STATUS_KEY = "travel-footprint-workbench-status-v1"
const STORAGE_VERSION = 2

type StorageAdapter = Pick<Storage, "getItem" | "setItem" | "removeItem">

interface StoredWorkbench {
  version: typeof STORAGE_VERSION
  filters: WorkbenchFilters
  statuses: Record<string, DestinationStatus>
}

interface WorkbenchSnapshot {
  filters: WorkbenchFilters
  candidates: WorkbenchDestination[]
}

const validStatuses = new Set<DestinationStatus>(["visited", "want", "later"])
const validWeekendFits = new Set<WeekendFit>(["any", "good", "great"])

const clampPreference = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(100, Math.round(value / 5) * 5))
    : fallback

function normalizeFilters(value: unknown, defaults: WorkbenchFilters): WorkbenchFilters {
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaults
  const filters = value as Partial<WorkbenchFilters>

  return {
    budgetPressure: clampPreference(filters.budgetPressure, defaults.budgetPressure),
    freshness: clampPreference(filters.freshness, defaults.freshness),
    transportDifficulty: clampPreference(
      filters.transportDifficulty,
      defaults.transportDifficulty,
    ),
    weekendFit: validWeekendFits.has(filters.weekendFit as WeekendFit)
      ? filters.weekendFit as WeekendFit
      : defaults.weekendFit,
  }
}

function applyStatuses(
  candidates: WorkbenchDestination[],
  statuses: unknown,
) {
  if (!statuses || typeof statuses !== "object" || Array.isArray(statuses)) return candidates
  const record = statuses as Record<string, unknown>

  return candidates.map((candidate) => ({
    ...candidate,
    status: validStatuses.has(record[candidate.id] as DestinationStatus)
      ? record[candidate.id] as DestinationStatus
      : candidate.status,
  }))
}

export function loadWorkbenchSnapshot(
  storage: StorageAdapter | null,
  defaultFilters: WorkbenchFilters,
  defaultCandidates: WorkbenchDestination[],
): WorkbenchSnapshot {
  if (!storage) return { filters: defaultFilters, candidates: defaultCandidates }

  try {
    const current = storage.getItem(WORKBENCH_STORAGE_KEY)
    if (current) {
      const parsed = JSON.parse(current) as Partial<StoredWorkbench>
      if (parsed.version === STORAGE_VERSION) {
        return {
          filters: normalizeFilters(parsed.filters, defaultFilters),
          candidates: applyStatuses(defaultCandidates, parsed.statuses),
        }
      }
    }

    const legacyStatuses = storage.getItem(LEGACY_STATUS_KEY)
    return {
      filters: defaultFilters,
      candidates: legacyStatuses
        ? applyStatuses(defaultCandidates, JSON.parse(legacyStatuses))
        : defaultCandidates,
    }
  } catch {
    return { filters: defaultFilters, candidates: defaultCandidates }
  }
}

export function saveWorkbenchSnapshot(
  storage: StorageAdapter | null,
  snapshot: WorkbenchSnapshot,
) {
  if (!storage) return

  const payload: StoredWorkbench = {
    version: STORAGE_VERSION,
    filters: snapshot.filters,
    statuses: Object.fromEntries(
      snapshot.candidates.map(({ id, status }) => [id, status]),
    ),
  }

  try {
    storage.setItem(WORKBENCH_STORAGE_KEY, JSON.stringify(payload))
    storage.removeItem(LEGACY_STATUS_KEY)
  } catch {
    // Private browsing and quota limits should not break the workbench.
  }
}

export function clearWorkbenchSnapshot(storage: StorageAdapter | null) {
  if (!storage) return
  try {
    storage.removeItem(WORKBENCH_STORAGE_KEY)
    storage.removeItem(LEGACY_STATUS_KEY)
  } catch {
    // Reset still succeeds in memory if browser storage is unavailable.
  }
}
