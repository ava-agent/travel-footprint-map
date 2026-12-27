import { defaultWorkbenchFilters, workbenchCandidates, type WorkbenchDestination } from "@/data/travel-workbench-demo"
import type { DestinationStatus, WorkbenchFilters } from "@/lib/travel-workbench"
import { applyStatuses, loadWorkbenchSnapshot, normalizeFilters } from "@/lib/workbench-storage"
import { maxVisits, validVisit, visitKey, type Visit } from "@/lib/visits"

export interface Workspace {
  visits: Visit[]
  filters: WorkbenchFilters
  candidates: WorkbenchDestination[]
}

interface WorkspaceDocument {
  version: 1
  visits: Visit[]
  filters: WorkbenchFilters
  statuses: Record<string, DestinationStatus>
}

export const profileKey = "travel-footprint-profiles-v1"
export const selectionKey = "travel-footprint-view-v1"
export const localKey = (id: string) => "travel-footprint-local-v1:" + id
type LocalProfile = { id: string; name: string }
const defaultProfiles = [{ id: "local", name: "我的足迹" }]

export function freshWorkspace(): Workspace {
  return { visits: [], filters: defaultWorkbenchFilters, candidates: workbenchCandidates }
}

export function packWorkspace({ visits, filters, candidates }: Workspace): WorkspaceDocument {
  return {
    version: 1,
    visits: visits.map(({ placeId, quarter }) => ({ placeId, quarter })),
    filters: normalizeFilters(filters, defaultWorkbenchFilters),
    statuses: Object.fromEntries(applyStatuses(workbenchCandidates,
      Object.fromEntries(candidates.map(({ id, status }) => [id, status])),
    ).map(({ id, status }) => [id, status])),
  }
}

export function unpackWorkspace(raw: unknown): Workspace {
  const doc = raw as Partial<WorkspaceDocument> | undefined
  if (doc?.version !== 1 || !Array.isArray(doc.visits) || doc.visits.length > maxVisits ||
      !doc.visits.every(validVisit) || new Set(doc.visits.map(visitKey)).size !== doc.visits.length ||
      !doc.filters || !doc.statuses || typeof doc.filters !== "object" || typeof doc.statuses !== "object") {
    throw new Error("无法读取此版本的足迹，原数据已保留。")
  }
  return {
    visits: doc.visits.map(({ placeId, quarter }) => ({ placeId, quarter })),
    filters: normalizeFilters(doc.filters, defaultWorkbenchFilters),
    candidates: applyStatuses(workbenchCandidates, doc.statuses),
  }
}

export function localStorageOrNull() {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

export function parseProfiles(raw: string | null): LocalProfile[] {
  if (raw === null) return defaultProfiles
  const profiles: LocalProfile[] = JSON.parse(raw)
  if (Array.isArray(profiles) && profiles[0]?.id === "local" &&
    profiles.every(profile => /^local(?:-[a-f0-9-]{36})?$/.test(profile?.id) &&
      typeof profile.name === "string" && profile.name.length <= 16) &&
    new Set(profiles.map(p => p.id)).size === profiles.length) return profiles
  throw new Error("无法读取档案列表。")
}

export function readProfiles(storage: Storage | null): LocalProfile[] {
  try { return parseProfiles(storage?.getItem(profileKey) ?? null) }
  catch { return defaultProfiles }
}

export function readSelection() {
  const storage = localStorageOrNull()
  try {
    const selected = storage?.getItem(selectionKey)
    if (selected && readProfiles(storage).some(p => p.id === selected)) return selected
  } catch {
    return "demo"
  }
  return "demo"
}

export function readWorkspace(storage: Storage | null, id: string): Workspace {
  if (id === "demo") {
    return { ...loadWorkbenchSnapshot(storage, defaultWorkbenchFilters, workbenchCandidates), visits: [] }
  }
  const raw = storage?.getItem(localKey(id))
  return raw == null ? freshWorkspace() : unpackWorkspace(JSON.parse(raw))
}
