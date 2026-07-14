import type {
  DestinationStatus,
  RankedDestination,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

interface TravelAdviceCandidateSource {
  id: string
  label: string
  region: string
  duration: string
  theme: string
  summary: string
  status: DestinationStatus
  references: string[]
}

interface TravelAdviceCandidate {
  id: string
  label: string
  region: string
  duration: string
  theme: string
  summary: string
  status: DestinationStatus
  score: number
  reasons: string[]
  references: string[]
}

interface TravelAdviceRequest {
  filters: Pick<
    WorkbenchFilters,
    "budgetPressure" | "freshness" | "transportDifficulty" | "weekendFit"
  >
  footprintSummary: {
    visitedCities: number
    visitedRegions: number
    wantedDestinations: number
  }
  candidates: TravelAdviceCandidate[]
  question?: string
}

export interface TravelAdvice {
  title: string
  recommendation: string
  confidence: "high" | "medium" | "low"
  whyNow: string[]
  routeOutline: string[]
  tradeoffs: string[]
  checklist: string[]
}

export interface TravelAdviceResult {
  advice: TravelAdvice
  meta: {
    model: string
    generatedAt: string
    privacyBoundary: "sanitized-context-only"
    cached?: boolean
    fallback?: boolean
    fallbackReason?:
      | "empty_upstream"
      | "invalid_output"
      | "relay_upstream"
      | "upstream_error"
      | "upstream_timeout"
      | "upstream_unavailable"
  }
}

export type TravelAdviceProgressStage = "connected" | "generating"

interface AdvicePayload {
  ok?: boolean
  advice?: TravelAdvice
  meta?: TravelAdviceResult["meta"]
  error?: { message?: string }
}

interface WorkbenchSummary {
  visitedCities: number
  visitedRegions: number
  wantedDestinations: number
}

export function createTravelAdviceRequest(
  filters: WorkbenchFilters,
  summary: WorkbenchSummary,
  ranked: RankedDestination[],
  candidateSources: TravelAdviceCandidateSource[],
  question: string,
): TravelAdviceRequest {
  const sourceById = new Map(candidateSources.map((candidate) => [candidate.id, candidate]))
  const candidates = ranked.slice(0, 1).flatMap((rankedCandidate) => {
    const source = sourceById.get(rankedCandidate.id)
    if (!source) return []

    return [{
      id: source.id,
      label: source.label,
      region: source.region,
      duration: source.duration,
      theme: source.theme,
      summary: source.summary,
      status: source.status,
      score: rankedCandidate.totalScore,
      reasons: rankedCandidate.reasons,
      references: source.references,
    }]
  })

  const trimmedQuestion = question.trim()

  return {
    filters: {
      budgetPressure: filters.budgetPressure,
      freshness: filters.freshness,
      transportDifficulty: filters.transportDifficulty,
      weekendFit: filters.weekendFit,
    },
    footprintSummary: {
      visitedCities: summary.visitedCities,
      visitedRegions: summary.visitedRegions,
      wantedDestinations: summary.wantedDestinations,
    },
    candidates,
    ...(trimmedQuestion ? { question: trimmedQuestion.slice(0, 240) } : {}),
  }
}

export async function fetchTravelAdvice(
  request: TravelAdviceRequest,
  signal?: AbortSignal,
  onProgress?: (stage: TravelAdviceProgressStage) => void,
): Promise<TravelAdviceResult> {
  const response = await fetch("/api/travel-advice", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Travel-Client": "workbench-v1",
    },
    body: JSON.stringify(request),
    signal,
  })
  let payload: AdvicePayload

  if (response.headers.get("Content-Type")?.includes("text/event-stream")) {
    payload = await readAdviceEventStream(response, onProgress)
  } else {
    payload = await response.json() as AdvicePayload
  }

  if (!response.ok || !payload.ok || !payload.advice || !payload.meta) {
    throw new Error(payload.error?.message ?? "AI 简报暂时不可用，请稍后重试。")
  }

  return { advice: payload.advice, meta: payload.meta }
}

async function readAdviceEventStream(
  response: Response,
  onProgress?: (stage: TravelAdviceProgressStage) => void,
): Promise<AdvicePayload> {
  const reader = response.body?.getReader()
  if (!reader) {
    return {
      ok: false,
      error: { message: "AI 流式响应不可读取，请重新生成。" },
    }
  }

  const decoder = new TextDecoder()
  let buffer = ""
  let terminal: AdvicePayload | null = null

  const consumeBlock = (block: string) => {
    const event = block.match(/^event:\s*(.+)$/m)?.[1]
    const data = block.match(/^data:\s*(.+)$/m)?.[1]
    if (!event || !data) return

    try {
      const parsed = JSON.parse(data) as AdvicePayload & { stage?: unknown }
      if (
        event === "progress" &&
        (parsed.stage === "connected" || parsed.stage === "generating")
      ) {
        onProgress?.(parsed.stage)
      }
      if (event === "result" || event === "error") terminal = parsed
    } catch {
      // Ignore malformed intermediate events; the terminal event remains authoritative.
    }
  }

  for (;;) {
    const { done, value } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    const blocks = buffer.split(/\r?\n\r?\n/)
    buffer = blocks.pop() ?? ""
    blocks.forEach(consumeBlock)
    if (done) break
  }
  if (buffer.trim()) consumeBlock(buffer)

  return terminal ?? {
    ok: false,
    error: { message: "AI 流式响应未完整结束，请重新生成。" },
  }
}
