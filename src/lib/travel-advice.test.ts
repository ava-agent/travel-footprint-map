import { describe, expect, it } from "vitest"

import { workbenchCandidates, workbenchFootprints } from "@/data/travel-workbench-demo"
import {
  createTravelAdviceRequest,
  fetchTravelAdvice,
  localAdvice,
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
  const summary = summarizeWorkbench(workbenchFootprints, workbenchCandidates)
  const ranking = rankRecommendations(workbenchCandidates, filters, workbenchFootprints)

  it.each(["联系我：138 1234 5678", "邮箱 a@b.co", "我在 116.4074,39.9042", "−31.23，121.47", "中山路12号", "经度：120.321",
    "从 116,39 出发", "３１，１２１"])(
    "blocks sensitive free text before the network: %s", (question) => {
      expect(() => createTravelAdviceRequest(filters, summary, ranking, workbenchCandidates, question))
        .toThrow("请删除后重试")
    },
  )

  it("allows ordinary budgets and time constraints", () => {
    const question = "4 天 3 晚，8 月出发，预算 3,000 元，不自驾"
    expect(createTravelAdviceRequest(filters, summary, ranking, workbenchCandidates, question).question).toBe(question)
  })

  it("does not ask for advice on a completed trip", () => {
    const completed = ranking.map((entry) => ({ ...entry, status: "visited" as const }))
    expect(() => createTravelAdviceRequest(filters, summary, completed, workbenchCandidates, ""))
      .toThrow("暂无未去候选")
  })

  it("provides distinct local plans for every destination without entering free text", () => {
    const outlines = new Set<string>()
    for (const entry of ranking) {
      const result = localAdvice(createTravelAdviceRequest(filters, summary, [entry], workbenchCandidates, ""))
      expect(result.meta.local).toBe(true)
      expect(result.advice.title).toBe(entry.label)
      expect(result.advice.whyNow.join("")).not.toMatch(/Weekend-ready|Good value|Easy to reach/)
      outlines.add(result.advice.routeOutline.join(""))
    }
    expect(outlines.size).toBe(6)
  })

  it("reports invalid timestamps and incomplete upstream streams as recoverable errors", async () => {
    const request = createTravelAdviceRequest(filters, summary, ranking, workbenchCandidates, "")
    const originalFetch = globalThis.fetch
    try {
      const result = localAdvice(request)
      globalThis.fetch = async () => Response.json({ ok: true, ...result, meta: { ...result.meta, generatedAt: "invalid" } })
      await expect(fetchTravelAdvice(request)).rejects.toThrow("简报内容不完整")
      globalThis.fetch = async () => new Response("event: progress\ndata: {}\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      })
      await expect(fetchTravelAdvice(request)).rejects.toThrow("未完整结束")
    } finally {
      globalThis.fetch = originalFetch
    }
  })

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
