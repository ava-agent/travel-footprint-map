import type { WorkbenchDestination } from "@/data/destinations"
import { travelSources } from "@/data/travel-sources"
import { createFallbackAdvice } from "@/lib/advice-boundary"
import { prepTasks } from "@/lib/notebook"
import type { RankedDestination, WorkbenchFilters } from "@/lib/travel-workbench"

export const onlineAdvice = import.meta.env.VITE_ONLINE_ADVICE === "true"

// A route handout is deliberately independent of personal records and free text.
export function routeBrief(route: WorkbenchDestination, choice: RankedDestination, filters: WorkbenchFilters, checked = new Set<string>()) {
  const advice = createFallbackAdvice({
    filters,
    candidates: [{ ...route, reasons: choice.reasons, score: choice.totalScore }],
  })
  const sources = route.references.map(label => ({ label, href: travelSources[label] }))
  const lines = [
    route.label + " · " + route.duration,
    route.summary,
    "", "建议日程", ...advice.routeOutline,
    "", "主要取舍", ...advice.tradeoffs,
    "", "出发前核验", ...prepTasks.map((line, i) => (checked.has(route.id + ":" + i) ? "[x] " : "[ ] ") + line),
    "", "公开参考", ...sources.map(({ label, href }) => label + " " + href),
    "", "路线资料仅供参考，不含实时票价、开放时间或路况。",
  ]
  return { advice, sources, text: lines.join("\r\n") }
}

export function downloadText(name: string, text: string) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }))
  link.download = name + ".txt"
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
