import { describe, expect, it } from "vitest"
import { ideas, notebookKey, readNotebook } from "@/lib/notebook"
import { parseProfileBackup, profileBackup, storeNewProfile } from "@/lib/profile-backup"
import { previewImport } from "@/lib/visits"
import { freshWorkspace, localKey, parseProfiles, profileKey, readWorkspace } from "@/lib/workspace"

function example() {
  const workspace = freshWorkspace()
  workspace.visits = [{ placeId: "140100", quarter: "2024-Q3" }, { placeId: "140100", quarter: "2023-Q2" }]
  workspace.filters = { ...workspace.filters, freshness: 15 }
  workspace.candidates = workspace.candidates.map(item => ({ ...item, status: "later" }))
  return profileBackup(workspace, {
    saved: new Set([ideas[0].title, ideas[2].title]), checked: new Set(["shanxi-architecture:0"]),
  })
}

const id = "local-12345678-1234-1234-1234-123456789abc"
const originals = [{ id: "local", name: "原档案" }]
const revision = JSON.stringify(originals)

function memory(fail?: string) {
  const values = new Map([[profileKey, revision], [localKey("local"), "untouched"]])
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem(key: string, value: string) {
      if (key === fail) throw new Error("quota")
      values.set(key, value)
    },
    removeItem(key: string) { values.delete(key) },
  } as Storage
  return { values, storage }
}

describe("private profile backups", () => {
  it("recreates all five collections under a new identifier without names or geographic coordinates", () => {
    const text = JSON.stringify(example())
    expect(text).not.toMatch(/coordinates|user_id|profile|nickname|latitude|longitude|email|原档案/)
    const backup = parseProfileBackup(text)
    const { storage } = memory()
    storeNewProfile(storage, id, "新档案", originals, revision, backup)
    expect(storage.getItem(localKey("local"))).toBe("untouched")
    const copy = profileBackup(readWorkspace(storage, id), readNotebook(storage.getItem(notebookKey(id))))
    expect(copy).toEqual(example())
    expect(parseProfiles(storage.getItem(profileKey))).toEqual([...originals, { id, name: "新档案" }])
    expect(() => previewImport(text, [])).toThrow(/私用档案备份/)
    expect(() => parseProfileBackup('{"footprints":[]}')).toThrow(/脱敏 JSON/)
  })

  it("preserves field order independence without accepting damaged or unrecognised data", () => {
    const b = example()
    expect(parseProfileBackup(JSON.stringify(Object.fromEntries(Object.entries(b).reverse())))).toEqual(b)
    const bad = [
      null, {}, [], { ...b, key: "secret" }, { ...b, version: 22 },
      { ...b, workspace: { ...b.workspace, filters: {} } },
      { ...b, workspace: { ...b.workspace, statuses: [] } },
      { ...b, notebook: { ...b.notebook, saved: ["unknown"] } },
      { ...b, notebook: { ...b.notebook, checked: ["unknown"] } },
      { ...b, notebook: { ...b.notebook, checked: [...b.notebook.checked, ...b.notebook.checked] } },
      ...[
        [...b.workspace.visits, ...b.workspace.visits],
        [{ placeId: "unknown", quarter: "2023-Q2" }],
        [{ placeId: "140100", quarter: "2099-Q1" }],
        [{ placeId: "140100", quarter: "2023-Q2", coords: [1, 2] }],
      ].map(visits => ({ ...b, workspace: { ...b.workspace, visits } })),
    ]
    for (const value of bad) expect(() => parseProfileBackup(JSON.stringify(value))).toThrow()
    expect(() => parseProfileBackup("not json")).toThrow()
    expect(() => parseProfileBackup(" ".repeat(1024 * 1024 + 1))).toThrow(/1 MB/)
    expect(() => parseProfiles("[]")).toThrow()
  })

  it.each([localKey(id), notebookKey(id), profileKey])("does not publish interrupted writes at %s", key => {
    const { storage, values } = memory(key)
    const before = new Map(values)
    expect(() => storeNewProfile(storage, id, "副本", originals, revision, example())).toThrow("quota")
    expect(values).toEqual(before)
  })

  it("does not overwrite another tab's index or an occupied draft", () => {
    const { storage, values } = memory()
    const initial = new Map(values)
    expect(() => storeNewProfile(storage, id, "副本", originals, null, example())).toThrow()
    expect(values).toEqual(initial)
    storage.setItem(notebookKey(id), "occupied")
    expect(() => storeNewProfile(storage, id, "副本", originals, revision, example())).toThrow()
    expect(values.get(notebookKey(id))).toBe("occupied")
  })
})
