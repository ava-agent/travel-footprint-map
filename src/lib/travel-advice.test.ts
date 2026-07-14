import { describe, expect, it } from "vitest"

import { workbenchCandidates, workbenchFootprints } from "@/data/travel-workbench-demo"
import {
  createTravelAdviceRequest,
  fetchTravelAdvice,
  type TravelAdvice,
} from "@/lib/travel-advice"
import {
  rankRecommendations,
  summarizeWorkbench,
  type WorkbenchFilters,
} from "@/lib/travel-workbench"

const filters: WorkbenchFilters = {
  budgetPressure: 70,
  freshness: 80,
  transportDifficulty: 25,
  weekendFit: "great",
}

describe("travel advice request boundary", () => {
  it("only sends the top candidate and aggregate footprint counts", () => {
    const ranked = rankRecommendations(workbenchCandidates, filters, workbenchFootprints)
    const summary = summarizeWorkbench(workbenchFootprints, workbenchCandidates)
    const request = createTravelAdviceRequest(
      filters,
      summary,
      ranked,
      workbenchCandidates,
      "不自驾，四天内",
    )
    const serialized = JSON.stringify(request)

    expect(request.candidates).toHaveLength(1)
    expect(request.footprintSummary.visitedCities).toBe(90)
    expect(request.question).toBe("不自驾，四天内")
    expect(serialized).not.toMatch(/coordinates|rawAddress|sourceAccount|privateNote/)
    expect(serialized).not.toContain("private-source@example.com")
    expect(serialized).not.toContain("示例精确地址")
  })

  it("trims user questions to the API limit", () => {
    const ranked = rankRecommendations(workbenchCandidates, filters, workbenchFootprints)
    const summary = summarizeWorkbench(workbenchFootprints, workbenchCandidates)
    const request = createTravelAdviceRequest(
      filters,
      summary,
      ranked,
      workbenchCandidates,
      `  ${"行".repeat(300)}  `,
    )

    expect(request.question).toHaveLength(240)
  })

  it("consumes streamed progress before returning the terminal brief", async () => {
    const advice: TravelAdvice = {
      title: "先走山西古建线",
      recommendation: "当前偏好下执行确定性最高。",
      confidence: "high",
      whyNow: ["交通友好", "短假适配"],
      routeOutline: ["抵达核心城市", "串联古建并返程"],
      tradeoffs: ["热门点位可能拥挤"],
      checklist: ["核验开放时间", "确认城际交通"],
    }
    const encoder = new TextEncoder()
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(
          'event: progress\ndata: {"stage":"connected"}\n\n',
        ))
        controller.enqueue(encoder.encode(
          'event: progress\ndata: {"stage":"generating"}\n\n',
        ))
        controller.enqueue(encoder.encode(
          `event: result\ndata: ${JSON.stringify({
            ok: true,
            advice,
            meta: {
              model: "ark-code-latest",
              generatedAt: "2026-07-14T00:00:00.000Z",
              privacyBoundary: "sanitized-context-only",
            },
          })}\n\n`,
        ))
        controller.close()
      },
    })
    const originalFetch = globalThis.fetch
    globalThis.fetch = async () => new Response(stream, {
      status: 200,
      headers: { "Content-Type": "text/event-stream; charset=utf-8" },
    })
    const stages: string[] = []

    try {
      const result = await fetchTravelAdvice({
        filters,
        footprintSummary: { visitedCities: 90, visitedRegions: 7, wantedDestinations: 3 },
        candidates: [],
      }, undefined, (stage) => stages.push(stage))

      expect(stages).toEqual(["connected", "generating"])
      expect(result.advice.title).toBe(advice.title)
    } finally {
      globalThis.fetch = originalFetch
    }
  })
})
