import {
  AlertCircle,
  Bot,
  FileText,
  LoaderCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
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
  onLocal: () => void
  onCancel: () => void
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
  onLocal,
  onCancel,
}: AiAdvicePanelProps) {
  return (
    <section className="ai-advisor" aria-labelledby="ai-advisor-title">
      <div className="ai-advisor-heading">
        <div className="workbench-panel-title">
          <Sparkles size={18} aria-hidden="true" />
          <div>
            <h3 id="ai-advisor-title">首选路线简报</h3>
            <p>本地方案仅使用当前排序，AI 可额外考虑补充限制。</p>
          </div>
        </div>
        <span className="ai-provider-badge">
          <Bot size={14} aria-hidden="true" />Ark AI
        </span>
      </div>

      <form
        className="ai-prompt-row"
        onSubmit={(event) => {
          event.preventDefault()
          if (status !== "loading") void onGenerate()
        }}
      >
        <label htmlFor="ai-travel-question">补充限制</label>
        <input
          id="ai-travel-question"
          value={question}
          aria-describedby="advice-privacy"
          maxLength={240}
          placeholder="例如：不自驾，4 天内，避开高海拔"
          onChange={(event) => onQuestionChange(event.target.value)}
        />
        <button type="button" className="local-brief-button" onClick={onLocal}>
          <FileText size={16} aria-hidden="true" />本地方案
        </button>
        {status === "loading" ? (
          <button type="button" onClick={onCancel}><Square size={15} />取消生成</button>
        ) : (<button type="submit">
          <Send size={17} aria-hidden="true" />
          {result && !result.meta.local ? "重新生成" : "生成简报"}
        </button>)}
      </form>

      <p className="ai-privacy-note" id="advice-privacy">
        <ShieldCheck size={14} aria-hidden="true" />
        生成 AI 简报会发送首选、偏好、足迹计数与补充限制。请勿填写个人信息。每小时最多 8 次。
      </p>

      {status === "loading" && (
        <p className="ai-loading-status" role="status">
          <LoaderCircle className="ai-spinner" size={17} aria-hidden="true" />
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
              <p>{result.meta.local ? "本地方案 · 未发送数据" : result.meta.fallback ? "规则方案" : "Ark AI · " + confidenceLabels[result.advice.confidence]}</p>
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
          {result.meta.local && <p className="ai-fallback-note">根据当前偏好和路线资料整理，不处理补充限制。</p>}
          {result.meta.fallback && (
            <p className="ai-fallback-note">
              本次未获得可用的 AI 简报。以下为规则方案，未处理补充限制。
            </p>
          )}
          {isStale && <p className="ai-stale-note">筛选条件、候选或补充限制已变化，请重新生成。</p>}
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
