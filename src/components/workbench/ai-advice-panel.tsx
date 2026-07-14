import {
  AlertCircle,
  Bot,
  LoaderCircle,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react"

import type { TravelAdviceResult } from "@/lib/travel-advice"

const confidenceLabels = {
  high: "高置信",
  medium: "中等置信",
  low: "低置信",
} as const

interface AiAdvicePanelProps {
  question: string
  onQuestionChange: (value: string) => void
  result: TravelAdviceResult | null
  status: "idle" | "loading" | "success" | "error"
  error: string
  elapsedSeconds: number
  progressMessage: string
  isStale: boolean
  onGenerate: () => Promise<void>
}

export default function AiAdvicePanel({
  question,
  onQuestionChange,
  result,
  status,
  error,
  elapsedSeconds,
  progressMessage,
  isStale,
  onGenerate,
}: AiAdvicePanelProps) {
  return (
    <section className="ai-advisor" aria-labelledby="ai-advisor-title">
      <div className="ai-advisor-heading">
        <div className="workbench-panel-title">
          <Sparkles size={18} aria-hidden="true" />
          <div>
            <h3 id="ai-advisor-title">Ark AI 决策简报</h3>
            <p>只解释当前首选，不替代确定性排序。</p>
          </div>
        </div>
        <span className="ai-provider-badge">
          <Bot size={14} aria-hidden="true" />Agent Plan · ark-code-latest
        </span>
      </div>

      <form
        className="ai-prompt-row"
        onSubmit={(event) => {
          event.preventDefault()
          void onGenerate()
        }}
      >
        <label htmlFor="ai-travel-question">补充限制</label>
        <input
          id="ai-travel-question"
          value={question}
          maxLength={240}
          placeholder="例如：不自驾，4 天内，避开高海拔"
          onChange={(event) => onQuestionChange(event.target.value)}
        />
        <button type="submit" disabled={status === "loading"}>
          {status === "loading"
            ? <LoaderCircle className="ai-spinner" size={17} aria-hidden="true" />
            : <Send size={17} aria-hidden="true" />}
          {status === "loading" ? "生成中" : result ? "重新生成" : "生成简报"}
        </button>
      </form>

      <p className="ai-privacy-note">
        <ShieldCheck size={14} aria-hidden="true" />
        仅发送首选候选、偏好数值与足迹聚合统计 · 每小时最多 8 次
      </p>

      {status === "loading" && (
        <p className="ai-loading-status" role="status">
          <span>{progressMessage}</span>
          <time>{elapsedSeconds}s</time>
        </p>
      )}

      {status === "error" && (
        <div className="ai-error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <article className={`ai-brief${isStale ? " stale" : ""}`} aria-live="polite">
          <div className="ai-brief-head">
            <div>
              <p>{confidenceLabels[result.advice.confidence]}</p>
              <h3>{result.advice.title}</h3>
            </div>
            <time dateTime={result.meta.generatedAt}>
              {result.meta.fallback
                ? <span>稳健回退 · </span>
                : result.meta.cached && <span>缓存 · </span>}
              {new Intl.DateTimeFormat("zh-CN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }).format(new Date(result.meta.generatedAt))}
            </time>
          </div>
          <p className="ai-recommendation">{result.advice.recommendation}</p>
          {result.meta.fallback && (
            <p className="ai-fallback-note">
              Ark 本次未返回可用结构，当前展示确定性排序生成的脱敏回退简报。
            </p>
          )}
          {isStale && <p className="ai-stale-note">偏好或首选已变化，请重新生成。</p>}
          <div className="ai-brief-grid">
            <section>
              <h4>为什么是现在</h4>
              <ul>{result.advice.whyNow.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
            <section>
              <h4>路线骨架</h4>
              <ol>{result.advice.routeOutline.map((item) => <li key={item}>{item}</li>)}</ol>
            </section>
            <section>
              <h4>主要取舍</h4>
              <ul>{result.advice.tradeoffs.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
            <section>
              <h4>出发前核验</h4>
              <ul>{result.advice.checklist.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          </div>
          <p className="ai-brief-footnote">
            不含实时天气、票价、签证、开放时间或路况，出发前请核验公开来源。
          </p>
        </article>
      )}
    </section>
  )
}
