import { notebookKey, readNotebook } from "@/lib/notebook"
import { currentQuarter } from "@/lib/visits"
import { localKey, packWorkspace, profileKey, unpackWorkspace, type Workspace } from "@/lib/workspace"

const kind = "travel-footprint-private"
const invalid = "档案备份不完整或与当前版本不匹配，未写入数据。"

export function profileBackup(workspace: Workspace, notebook: ReturnType<typeof readNotebook>) {
  return {
    kind, version: 1,
    workspace: packWorkspace(workspace),
    notebook: { saved: [...notebook.saved], checked: [...notebook.checked] },
  }
}

export type ProfileBackup = ReturnType<typeof profileBackup>

// The app normally repairs preferences and drops stale bookmarks on read. A
// portable backup must round-trip losslessly, including after a catalogue change.
function matches(value: unknown, schema: unknown): boolean {
  if (value === schema) return true
  if (!value || !schema || typeof value !== "object" || typeof schema !== "object" ||
    Array.isArray(value) !== Array.isArray(schema)) return false
  const fields = Object.keys(schema)
  return fields.length === Object.keys(value).length && fields.every(key =>
    Object.prototype.hasOwnProperty.call(value, key) && matches(Reflect.get(value, key), Reflect.get(schema, key)))
}

export function parseProfileBackup(text: string): ProfileBackup {
  if (!text || text.length > 1024 * 1024) throw new Error("请选择 1 MB 以内的非空备份。")
  let raw
  try { raw = JSON.parse(text) }
  catch { throw new Error("无法读取文件，请选择档案备份 JSON。") }
  if (Array.isArray(raw?.footprints)) throw new Error("这是脱敏 JSON。请在个人档案的「足迹记录」中导入。")
  if (raw?.kind !== kind || raw.version !== 1) throw new Error("不是受支持的旅行足迹档案备份。")
  try {
    const workspace = unpackWorkspace(raw.workspace)
    const now = currentQuarter()
    if (workspace.visits.some(visit => visit.quarter > now)) throw new Error()
    const notebook = readNotebook(JSON.stringify(raw.notebook))
    const next = profileBackup(workspace, notebook)
    if (!matches(raw, next)) throw new Error()
    return next
  } catch { throw new Error(invalid) }
}

// Publish the new ID only after both payloads are stored. Never replace an
// existing profile, even when storage quota runs out midway through a restore.
export function storeNewProfile(storage: Storage, id: string, name: string,
  existing: { id: string; name: string }[], revision: string | null, backup?: ProfileBackup) {
  const key = localKey(id)
  const book = notebookKey(id)
  if (storage.getItem(key) !== null || storage.getItem(book) !== null ||
    existing.some(profile => profile.id === id)) throw new Error("档案编号冲突。")
  const updated = [...existing, { id, name }]
  const staged: string[] = []
  try {
    if (backup) {
      storage.setItem(key, JSON.stringify(backup.workspace))
      staged.push(key)
      storage.setItem(book, JSON.stringify(backup.notebook))
      staged.push(book)
    }
    if (storage.getItem(profileKey) !== revision) throw new Error("档案列表已变更。")
    storage.setItem(profileKey, JSON.stringify(updated))
    return updated
  } catch (error) {
    for (const item of staged) storage.removeItem(item)
    throw error
  }
}
