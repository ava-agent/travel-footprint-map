import { RotateCcw } from "lucide-react"

import AiAdvicePanel from "@/components/workbench/ai-advice-panel"
import PreferenceControls from "@/components/workbench/preference-controls"
import RankedDestinationList from "@/components/workbench/ranked-destination-list"
import SanitizedExportPanel from "@/components/workbench/sanitized-export-panel"
import { useTravelAdvice } from "@/hooks/use-travel-advice"
import { useTravelWorkbench } from "@/hooks/use-travel-workbench"

export default function TravelDecisionWorkbench() {
  const workbench = useTravelWorkbench()
  const advice = useTravelAdvice({
    filters: workbench.filters,
    summary: workbench.summary,
    ranked: workbench.ranked,
    candidates: workbench.candidates,
  })

  const reset = () => {
    workbench.resetWorkbench()
    advice.reset()
  }

  return (
    <section className="content-section workbench-section" id="workbench">
      <div className="workbench-heading">
        <div>
          <p className="section-eyebrow">Next stop workbench</p>
          <h2>下一站决策工作台</h2>
        </div>
        <p>
          调整偏好、比较候选并生成一份可执行简报。工作区保存在当前浏览器，公开导出始终移除可识别行程的字段。
        </p>
        <button
          className="workbench-reset"
          type="button"
          aria-label="重置工作台"
          title="重置工作台"
          onClick={reset}
        >
          <RotateCcw size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="workbench-summary" aria-label="工作台摘要">
        <div>
          <span>当前匹配度</span>
          <b>{workbench.averageScore}</b>
          <small>/ 100</small>
        </div>
        <div>
          <span>公开足迹</span>
          <b>{workbench.summary.visitedCities}</b>
          <small>城市 / 区域点</small>
        </div>
        <div>
          <span>想去</span>
          <b>{workbench.summary.wantedDestinations}</b>
          <small>个候选</small>
        </div>
        <div>
          <span>已脱敏</span>
          <b>{workbench.summary.sanitizedRecords}</b>
          <small>条私密记录</small>
        </div>
      </div>

      <PreferenceControls
        filters={workbench.filters}
        onChange={workbench.updateFilter}
      />

      <AiAdvicePanel
        question={advice.question}
        onQuestionChange={advice.setQuestion}
        result={advice.result}
        status={advice.status}
        error={advice.error}
        elapsedSeconds={advice.elapsedSeconds}
        progressMessage={advice.progressMessage}
        isStale={advice.isStale}
        onGenerate={advice.generate}
      />

      <div className="workbench-content-grid">
        <RankedDestinationList
          ranked={workbench.ranked}
          candidateById={workbench.candidateById}
          onStatusChange={workbench.setCandidateStatus}
        />
        <SanitizedExportPanel value={workbench.sanitizedExport} />
      </div>
    </section>
  )
}
