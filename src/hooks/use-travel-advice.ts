import { useEffect, useMemo, useRef, useState } from "react"

import type { WorkbenchDestination } from "@/data/travel-workbench-demo"
import {
  createTravelAdviceRequest,
  fetchTravelAdvice,
  type TravelAdviceProgressStage,
  type TravelAdviceResult,
} from "@/lib/travel-advice"
import type {
  RankedDestination,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

type AdviceStatus = "idle" | "loading" | "success" | "error"
type AdviceStage = "connecting" | TravelAdviceProgressStage | "finalizing"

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
  finalizing: "正在校验结构化简报",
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
      candidate: ranked[0]
        ? { id: ranked[0].id, totalScore: ranked[0].totalScore, status: ranked[0].status }
        : null,
    }),
    [filters, ranked],
  )
  const isStale = Boolean(result && generatedContextKey !== contextKey)

  useEffect(() => () => activeRequest.current?.abort(), [])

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

  useEffect(() => {
    if (status === "loading" && stage === "generating" && elapsedSeconds >= 35) {
      setStage("finalizing")
    }
  }, [elapsedSeconds, stage, status])

  const generate = async () => {
    activeRequest.current?.abort()
    const controller = new AbortController()
    activeRequest.current = controller
    setStatus("loading")
    setStage("connecting")
    setError("")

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
        (nextStage) => setStage(nextStage),
      )
      setResult(nextResult)
      setGeneratedContextKey(contextKey)
      setStatus("success")
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return
      setError(caught instanceof Error
        ? caught.message
        : "AI 简报暂时不可用，请稍后重试。")
      setStatus("error")
    } finally {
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
    reset,
  }
}
