import { describe, expect, it } from "vitest"

import {
  defaultWorkbenchFilters,
  workbenchCandidates,
} from "@/data/travel-workbench-demo"
import {
  WORKBENCH_STORAGE_KEY,
  clearWorkbenchSnapshot,
  loadWorkbenchSnapshot,
  saveWorkbenchSnapshot,
} from "@/lib/workbench-storage"

function createStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  }
}

describe("versioned workbench storage", () => {
  it("round-trips filters and destination statuses", () => {
    const storage = createStorage()
    const candidates = workbenchCandidates.map((candidate) =>
      candidate.id === "shanxi-architecture"
        ? { ...candidate, status: "visited" as const }
        : candidate,
    )
    const filters = { ...defaultWorkbenchFilters, freshness: 90 as const }

    saveWorkbenchSnapshot(storage, { filters, candidates })
    const restored = loadWorkbenchSnapshot(
      storage,
      defaultWorkbenchFilters,
      workbenchCandidates,
    )

    expect(restored.filters).toEqual(filters)
    expect(restored.candidates.find(({ id }) => id === "shanxi-architecture")?.status)
      .toBe("visited")
  })

  it("migrates the legacy status-only payload", () => {
    const storage = createStorage({
      "travel-footprint-workbench-status-v1": JSON.stringify({
        "jeju-olle": "visited",
      }),
    })

    const restored = loadWorkbenchSnapshot(
      storage,
      defaultWorkbenchFilters,
      workbenchCandidates,
    )

    expect(restored.filters).toEqual(defaultWorkbenchFilters)
    expect(restored.candidates.find(({ id }) => id === "jeju-olle")?.status)
      .toBe("visited")
  })

  it("normalizes malformed preferences and ignores unknown statuses", () => {
    const storage = createStorage({
      [WORKBENCH_STORAGE_KEY]: JSON.stringify({
        version: 2,
        filters: {
          budgetPressure: 103,
          freshness: "high",
          transportDifficulty: 17,
          weekendFit: "never",
        },
        statuses: { "jeju-olle": "private" },
      }),
    })

    const restored = loadWorkbenchSnapshot(
      storage,
      defaultWorkbenchFilters,
      workbenchCandidates,
    )

    expect(restored.filters).toEqual({
      ...defaultWorkbenchFilters,
      budgetPressure: 100,
      transportDifficulty: 15,
    })
    expect(restored.candidates.find(({ id }) => id === "jeju-olle")?.status)
      .toBe("want")
  })

  it("clears both current and legacy keys", () => {
    const storage = createStorage({
      [WORKBENCH_STORAGE_KEY]: "{}",
      "travel-footprint-workbench-status-v1": "{}",
    })

    clearWorkbenchSnapshot(storage)

    expect(storage.getItem(WORKBENCH_STORAGE_KEY)).toBeNull()
    expect(storage.getItem("travel-footprint-workbench-status-v1")).toBeNull()
  })
})
