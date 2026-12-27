import {
  deltaActivities, domesticCandidates, domesticRouteSummaries, globalTypes, neighborCountries, neighborRouteSummaries,
} from "@/data/travel-report"
import { routeMaps } from "@/data/route-maps"
import { localStorageOrNull, readProfiles } from "@/lib/workspace"

type Idea = { title: string; detail: string; section: string; routeId?: string; source?: string }
export const ideas: Idea[] = [
  ...domesticRouteSummaries.map(item => ({ ...item, section: "国内深度" })),
  ...domesticCandidates.map(item => ({ ...item, section: "国内深度", detail: item.duration + " · " + item.places })),
  ...neighborRouteSummaries.map(item => ({ ...item, section: "周边国家" })),
  ...neighborCountries.map(item => ({ ...item, section: "周边国家", detail: item.meta + " · " + item.description })),
  ...globalTypes.flatMap(type => type.items.map(item => ({ ...item, section: "全球体验 · " + type.title }))),
  ...deltaActivities.map(item => ({ ...item, section: "长三角玩法", detail: item.meta + " · " + item.description, source: item.reference.href })),
]
const titles = new Set(ideas.map(item => item.title))
export const routeIdea = new Map(ideas.filter(item => item.routeId).map(item => [item.routeId!, item]))
export const prepTasks = [
  "核对往返与沿途接驳", "安排每晚住宿", "确认开放范围与预约", "复查天气、路况和当地公告",
]
const tasks = new Set(Object.keys(routeMaps).flatMap(id => prepTasks.map((_, i) => id + ":" + i)))
export const notebookKey = (id: string) => "travel:notebook:v1:" + id

export function readNotebook(value: string | null) {
  const data = value ? JSON.parse(value) : { saved: [], checked: [] }
  if (!Array.isArray(data?.saved) || !Array.isArray(data?.checked)) throw new Error("收藏格式异常")
  return {
    saved: new Set<string>(data.saved.filter((title: string) => titles.has(title))),
    checked: new Set<string>(data.checked.filter((key: string) => tasks.has(key))),
  }
}

export function createNotebook(id: string) {
  const browserOnly = id.startsWith("cloud:")
  const key = notebookKey(id)
  const storage = browserOnly ? null : localStorageOrNull()
  const warning = "浏览器未保存收藏和清单，本页关闭后更改会丢失。"
  const initial = () => {
    try {
      return { ...readNotebook(storage?.getItem(key) ?? null), warning: browserOnly
        ? "收藏和出发清单仅在本次会话有效，不会同步到云端。" : storage ? "" : warning }
    } catch {
      return { ...readNotebook(null), warning }
    }
  }
  let current = initial()
  const listeners = new Set<() => void>()
  function notify() { listeners.forEach(listener => listener()) }
  function sync(event: StorageEvent) {
    if (storage && (!event.key || event.key === key)) {
      current = initial()
      notify()
    }
  }
  function toggle(field: "saved" | "checked", value: string) {
    if (!(field === "saved" ? titles : tasks).has(value)) return
    const updated = (snapshot: typeof current) => {
      const next = new Set(snapshot[field])
      if (!next.delete(value)) next.add(value)
      return { ...snapshot, [field]: next }
    }
    let next = updated(current)
    if (storage && !current.warning) {
      try {
        if (id !== "demo" && !readProfiles(storage).some(profile => profile.id === id)) throw new Error()
        // Read the latest state so toggling one item doesn't discard changes from a second tab.
        next = updated({ ...readNotebook(storage.getItem(key)), warning: "" })
        storage.setItem(key, JSON.stringify({ saved: [...next.saved], checked: [...next.checked] }))
      } catch {
        next.warning = warning
      }
    }
    current = next
    notify()
  }
  return {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener)
      if (storage) window.addEventListener("storage", sync)
      return () => {
        listeners.delete(listener)
        if (!listeners.size) window.removeEventListener("storage", sync)
      }
    },
    toggleSaved: (title: string) => toggle("saved", title),
    toggleTask: (key: string) => toggle("checked", key),
  }
}
