import { useEffect, useMemo, useRef, useState } from "react"

import type { WorkbenchDestination } from "@/data/travel-workbench-demo"
import {
  createTravelAdviceRequest,
  fetchTravelAdvice,
  localAdvice,
  type TravelAdviceProgressStage,
  type TravelAdviceResult,
} from "@/lib/travel-advice"
import type {
  RankedDestination,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

type AdviceStatus = "idle" | "loading" | "success" | "error"
type AdviceStage = "connecting" | TravelAdviceProgressStage

interface WorkbenchSummary {
  visitedCities: number
  visitedRegions: number
  wantedDestinations: number
}

interface UseTravelAdviceOptions {
  filters: WorkbenchFilters
  summary: WorkbenchSummary
  ranked: RankedDestination[]
  candidates: WorkbenchDestination[]
}

const progressLabels: Record<AdviceStage, string> = {
  connecting: "正在连接 Ark Agent Plan",
  connected: "已连接，正在提交脱敏上下文",
  generating: "模型正在生成路线与取舍",
}

export function useTravelAdvice({
  filters,
  summary,
  ranked,
  candidates,
}: UseTravelAdviceOptions) {
  const [question, setQuestion] = useState("")
  const [result, setResult] = useState<TravelAdviceResult | null>(null)
  const [status, setStatus] = useState<AdviceStatus>("idle")
  const [error, setError] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [stage, setStage] = useState<AdviceStage>("connecting")
  const [generatedContextKey, setGeneratedContextKey] = useState("")
  const activeRequest = useRef<AbortController | null>(null)

  const contextKey = useMemo(
    () => JSON.stringify({
      filters,
      summary: [summary.visitedCities, summary.visitedRegions, summary.wantedDestinations],
      question: question.trim(),
      candidate: ranked[0] && ranked[0].status !== "visited"
        ? { id: ranked[0].id, totalScore: ranked[0].totalScore, status: ranked[0].status, reasons: ranked[0].reasons }
        : null,
    }),
    [filters, ranked, question, summary],
  )
  const isStale = Boolean(result && generatedContextKey !== contextKey)

  const cancel = () => {
    activeRequest.current?.abort()
    activeRequest.current = null
    setStatus("idle")
    setError("")
  }

  useEffect(() => {
    cancel()
    return () => activeRequest.current?.abort()
  }, [contextKey])

  useEffect(() => {
    if (status !== "loading") {
      setElapsedSeconds(0)
      return
    }

    const startedAt = Date.now()
    const timer = window.setInterval(
      () => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1_000)),
      1_000,
    )
    return () => window.clearInterval(timer)
  }, [status])

  const generateLocal = () => {
    cancel()
    const request = createTravelAdviceRequest(filters, summary, ranked, candidates, "")
    setResult(localAdvice(request))
    setGeneratedContextKey(contextKey)
    setStatus("success")
  }

  const generate = async () => {
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    setStatus("loading")
    setStage("connecting")
    setError("")
    const timeout = window.setTimeout(() => {
      if (activeRequest.current !== controller) return
      controller.abort()
      activeRequest.current = null
      setError("等待超时，可重新生成或使用本地方案。")
      setStatus("error")
    }, 135_000)

    try {
      const request = createTravelAdviceRequest(
        filters,
        summary,
        ranked,
        candidates,
        question,
      )
      const nextResult = await fetchTravelAdvice(
        request,
        controller.signal,
        (nextStage) => { if (!controller.signal.aborted) setStage(nextStage) },
      )
      if (controller.signal.aborted || activeRequest.current !== controller) return
      setResult(nextResult)
      setGeneratedContextKey(contextKey)
      setStatus("success")
    } catch (caught) {
      if (controller.signal.aborted || activeRequest.current !== controller) return
      setError(caught instanceof Error && !(caught instanceof TypeError || caught instanceof SyntaxError)
        ? caught.message
        : "AI 服务连接失败，可重新生成或使用本地方案。")
      setStatus("error")
    } finally {
      window.clearTimeout(timeout)
      if (activeRequest.current === controller) activeRequest.current = null
    }
  }

  const reset = () => {
    activeRequest.current?.abort()
    activeRequest.current = null
    setQuestion("")
    setResult(null)
    setStatus("idle")
    setError("")
    setStage("connecting")
    setGeneratedContextKey("")
  }

  return {
    question,
    setQuestion,
    result,
    status,
    error,
    elapsedSeconds,
    progressMessage: progressLabels[stage],
    isStale,
    generate,
    generateLocal,
    cancel,
    reset,
  }
}
