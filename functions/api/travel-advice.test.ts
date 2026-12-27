import { afterEach, describe, expect, it, vi } from "vitest"

import { __testing, onRequestPost } from "./travel-advice"

const validBody = {
  filters: {
    budgetPressure: 65,
    freshness: 75,
    transportDifficulty: 30,
    weekendFit: "great",
  },
  footprintSummary: { visitedCities: 90, visitedRegions: 7, wantedDestinations: 3 },
  candidates: [{
    id: "shanxi-architecture",
    label: "山西古建 · 黑神话线",
    region: "华北/西北东缘",
    duration: "4-5 天",
    theme: "古建 + 壁画",
    summary: "高密度文化线",
    status: "want",
    score: 92,
    reasons: ["交通友好", "短假适配"],
    references: ["全国重点文保名录", "铁路公开时刻"],
  }],
}

const advice = {
  title: "先走山西古建线",
  recommendation: "当前偏好下，山西的执行确定性最高。",
  confidence: "high",
  whyNow: ["短假适配高", "交通门槛较低"],
  routeOutline: ["第一天抵达", "第二至三天串联古建", "第四天返程"],
  tradeoffs: ["热门点位可能拥挤"],
  checklist: ["核验场馆开放时间", "确认城际交通"],
}

function makeContext(body: unknown, env: Record<string, unknown> = { ARK_AGENT_PLAN_API_KEY: "test-key" }) {
  return {
    request: new Request("https://travel-footprint-public.pages.dev/api/travel-advice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Travel-Client": "workbench-v1",
        Origin: "https://travel-footprint-public.pages.dev",
        "CF-Connecting-IP": "203.0.113.10",
      },
      body: JSON.stringify(body),
    }),
    env,
  }
}

async function readFunctionPayload(response: Response) {
  const text = await response.text()
  if (!response.headers.get("Content-Type")?.includes("text/event-stream")) {
    return JSON.parse(text) as Record<string, any>
  }

  let terminal: Record<string, any> | null = null
  for (const block of text.split(/\r?\n\r?\n/)) {
    const event = block.match(/^event:\s*(.+)$/m)?.[1]
    const data = block.match(/^data:\s*(.+)$/m)?.[1]
    if (!data || (event !== "result" && event !== "error")) continue
    terminal = JSON.parse(data) as Record<string, any>
  }
  if (!terminal) throw new Error("Missing terminal SSE event")
  return terminal
}

afterEach(() => vi.restoreAllMocks())

describe("travel advice Pages Function", () => {
  it("rejects multiple choices, completed trips and private text before forwarding", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
    for (const candidates of [
      [...validBody.candidates, ...validBody.candidates],
      [{ ...validBody.candidates[0], status: "visited" }],
      [{ ...validBody.candidates[0], id: "unknown-route" }],
      [{ ...validBody.candidates[0], label: "任意输入" }],
      [{ ...validBody.candidates[0], reasons: ["来自客户端的备忘"] }],
      [{ ...validBody.candidates[0], label: "住在山西路12号" }],
      [{ ...validBody.candidates[0], reasons: ["坐标 120.123,31.22"] }],
    ]) {
      const response = await onRequestPost(makeContext({ ...validBody, candidates }))
      expect(response.status).toBe(400)
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("enforces the byte limit even without a Content-Length header", async () => {
    const context = makeContext({ ...validBody, question: "远".repeat(6000) })
    context.request.headers.delete("Content-Length")
    const response = await onRequestPost(context)
    expect(response.status).toBe(413)
  })

  it("fails clearly without credentials or a same-origin client", async () => {
    expect((await onRequestPost(makeContext(validBody, {}))).status).toBe(503)
    const context = makeContext(validBody)
    context.request.headers.set("Origin", "https://example.org")
    expect((await onRequestPost(context)).status).toBe(403)
    context.request.headers.set("Origin", new URL(context.request.url).origin)
    context.request.headers.delete("X-Travel-Client")
    expect((await onRequestPost(context)).status).toBe(400)
  })

  it("discards contact information in the upstream response", () => {
    expect(__testing.parseAdviceOutput(JSON.stringify({ ...advice, tradeoffs: ["联系 name@example.com"] }))).toBeNull()
  })

  it("rejects payloads containing private location fields", async () => {
    const response = await onRequestPost(makeContext({
      ...validBody,
      candidates: [{ ...validBody.candidates[0], coordinates: [116.4, 39.9] }],
    }))

    expect(response.status).toBe(400)
    expect(await readFunctionPayload(response)).toMatchObject({ error: { code: "invalid_context" } })
  })

  it("rejects likely personal contact details in the freeform constraint", async () => {
    const response = await onRequestPost(makeContext({
      ...validBody,
      question: "联系手机号 13812345678 后再确认",
    }))

    expect(response.status).toBe(400)
    expect(await readFunctionPayload(response)).toMatchObject({ error: { code: "invalid_context" } })
  })

  it("returns a validated structured brief from Ark", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response([
      `data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify(advice) } }] })}`,
      "data: [DONE]",
    ].join("\n\n"), { status: 200, headers: { "Content-Type": "text/event-stream" } }))

    const store = { get: vi.fn().mockResolvedValue(null), put: vi.fn().mockResolvedValue(undefined) }
    const response = await onRequestPost(makeContext({
      ...validBody,
      candidates: [{ ...validBody.candidates[0], region: "任意区域", theme: "自定义字段" }],
      question: "成功测试：结构化输出",
    }, { ARK_AGENT_PLAN_API_KEY: "test-key", AI_STATE: store }))
    const result = await readFunctionPayload(response) as unknown as {
      advice: typeof advice
      meta: { model: string }
    }

    expect(response.status).toBe(200)
    expect(result.advice.title).toBe("先走山西古建线")
    expect(result.meta.model).toBe("ark-code-latest")
    const upstreamRequest = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as {
      messages: Array<{ content: string }>
    }
    expect(upstreamRequest.messages[1]?.content).not.toContain("coordinates")
    expect(upstreamRequest.messages[1]?.content).toContain("山西省")
    expect(upstreamRequest.messages[1]?.content).not.toMatch(/任意区域|自定义字段/)
    expect(store.get.mock.calls.some(([key]) => key.startsWith("advice-cache:"))).toBe(false)
    expect(store.put.mock.calls.some(([key]) => key.startsWith("advice-cache:"))).toBe(false)
  })

  it("returns a labeled deterministic fallback when Ark output is invalid", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response([
      `data: ${JSON.stringify({ choices: [{ delta: { content: "not-json" } }] })}`,
      "data: [DONE]",
    ].join("\n\n"), { status: 200, headers: { "Content-Type": "text/event-stream" } }))

    const response = await onRequestPost(makeContext({
      ...validBody,
      question: "回退测试：模型输出结构异常",
    }))
    const result = await readFunctionPayload(response) as unknown as {
      ok: boolean
      advice: typeof advice
      meta: { fallback: boolean; fallbackReason: string }
    }

    expect(result.ok).toBe(true)
    expect(result.meta).toMatchObject({
      fallback: true,
      fallbackReason: "invalid_output",
    })
    expect(result.advice.whyNow.length).toBeGreaterThanOrEqual(2)
    expect(result.advice.routeOutline.length).toBeGreaterThanOrEqual(2)
  })

  it("returns a labeled deterministic fallback when the relay reports an upstream error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response([
      "event: relay-error",
      `data: ${JSON.stringify({ status: 502, code: "unknown" })}`,
    ].join("\n"), { status: 200, headers: { "Content-Type": "text/event-stream" } }))

    const response = await onRequestPost(makeContext({
      ...validBody,
      question: "回退测试：relay 上游异常",
    }, {
      ARK_RELAY_URL: "https://relay.example/api/travel-advice",
      ARK_RELAY_SECRET: "relay-secret",
    }))
    const result = await readFunctionPayload(response) as unknown as {
      ok: boolean
      meta: { fallback: boolean; fallbackReason: string }
    }

    expect(result.ok).toBe(true)
    expect(result.meta).toMatchObject({
      fallback: true,
      fallbackReason: "relay_upstream",
    })
  })

  it("enforces the hourly KV limit", async () => {
    const store = {
      get: vi.fn().mockResolvedValue("8"),
      put: vi.fn(),
    }
    const response = await onRequestPost(makeContext(validBody, {
      ARK_AGENT_PLAN_API_KEY: "test-key",
      AI_STATE: store,
    }))

    expect(response.status).toBe(429)
    expect(await readFunctionPayload(response)).toMatchObject({ error: { code: "rate_limited" } })
    expect(store.put).not.toHaveBeenCalled()
  })

  it("serves an identical sanitized context from KV cache", async () => {
    const store = {
      get: vi.fn().mockImplementation((key: string) => Promise.resolve(
        key.startsWith("advice-cache:")
          ? JSON.stringify({ advice, generatedAt: "2026-07-13T01:00:00.000Z" })
          : null,
      )),
      put: vi.fn(),
    }
    const fetchMock = vi.spyOn(globalThis, "fetch")
    const response = await onRequestPost(makeContext(validBody, {
      ARK_AGENT_PLAN_API_KEY: "test-key",
      AI_STATE: store,
    }))
    const result = await readFunctionPayload(response) as unknown as { meta: { cached: boolean } }

    expect(response.status).toBe(200)
    expect(result.meta.cached).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects invalid model output", () => {
    expect(__testing.parseAdviceOutput("not json")).toBeNull()
    expect(__testing.parseAdviceOutput(JSON.stringify({ title: "too short" }))).toBeNull()
    expect(__testing.parseAdviceOutput(`简报如下：\n${JSON.stringify(advice)}\n请核验实时信息。`))
      .toMatchObject({ title: advice.title })
  })

  const liveIt = process.env.RUN_ARK_LIVE_TEST === "1" ? it : it.skip
  liveIt("completes a real Ark Agent Plan brief", async () => {
    const apiKey = process.env.OPENCLAW_AGENT_PLAN_API_KEY
    expect(apiKey).toBeTruthy()

    const upstreamFetch = globalThis.fetch
    let upstreamStatus = "no HTTP response"
    vi.spyOn(globalThis, "fetch").mockImplementation(async (...args) => {
      const response = await upstreamFetch(...args)
      upstreamStatus = String(response.status)
      if (!response.ok) {
        const body = await response.clone().json().catch(() => null)
        const code = body?.error?.code
        if (typeof code === "string" && /^[a-z][a-z0-9_.-]{0,60}$/i.test(code)) upstreamStatus += " " + code
      }
      return response
    })

    const response = await onRequestPost(makeContext({
      ...validBody,
      question: "真实回归：优先安静路线",
    }, {
      ARK_AGENT_PLAN_API_KEY: apiKey,
    }))
    const result = await readFunctionPayload(response) as unknown as {
      ok: boolean
      advice?: typeof advice
      meta?: { model: string; privacyBoundary: string; fallback?: boolean; fallbackReason?: string }
    }

    expect(response.status).toBe(200)
    expect(result.ok).toBe(true)
    expect(result.advice?.whyNow.length).toBeGreaterThanOrEqual(2)
    expect(result.advice?.routeOutline.length).toBeGreaterThanOrEqual(2)
    expect(result.meta).toMatchObject({
      model: "ark-code-latest",
      privacyBoundary: "sanitized-context-only",
    })
    expect(result.meta?.fallback, "Ark " + upstreamStatus + ": " + result.meta?.fallbackReason).not.toBe(true)
  }, 135_000)
})
