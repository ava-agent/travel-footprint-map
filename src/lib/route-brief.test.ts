import { describe, expect, it } from "vitest"
import { defaultWorkbenchFilters, workbenchCandidates } from "@/data/travel-workbench-demo"
import { rankRecommendations } from "@/lib/travel-workbench"
import { routeBrief } from "./route-brief"

describe("local handouts", () => {
  for (const route of workbenchCandidates) {
    it("includes the schedule and three public sources for " + route.label, () => {
      const [ranked] = rankRecommendations([route], defaultWorkbenchFilters, [])
      const brief = routeBrief(route, ranked, defaultWorkbenchFilters)
      expect(brief.advice.routeOutline).toHaveLength(4)
      for (const line of brief.advice.routeOutline) {
        expect(line).toMatch(/^第 \d+( 至 \d+)? 天：.+/)
        expect(brief.text).toContain(line)
      }
      expect(new Set(brief.sources.map(s => s.href)).size).toBe(3)
      for (const { href } of brief.sources) {
        expect(new URL(href).protocol).toBe("https:")
        expect(brief.text).toContain(href)
      }
      expect(brief.text).not.toMatch(/placeId|user_id|visitedAt|question|档案|季度|坐标/)
    })
  }
})
