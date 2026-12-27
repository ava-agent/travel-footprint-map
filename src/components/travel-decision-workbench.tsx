import { useState } from "react"
import { RotateCcw } from "lucide-react"

import AiAdvicePanel from "@/components/workbench/ai-advice-panel"
import LocalBrief from "@/components/workbench/local-brief"
import { onlineAdvice } from "@/lib/route-brief"
import DestinationComparison from "@/components/workbench/destination-comparison"
import PreferenceControls from "@/components/workbench/preference-controls"
import RankedDestinationList from "@/components/workbench/ranked-destination-list"
import SanitizedExportPanel from "@/components/workbench/sanitized-export-panel"
import { useTravelAdvice } from "@/hooks/use-travel-advice"
import type { useTravelWorkbench } from "@/hooks/use-travel-workbench"

export default function TravelDecisionWorkbench({ workbench }: {
  workbench: ReturnType<typeof useTravelWorkbench>
}) {
  const advice = useTravelAdvice({
    filters: workbench.filters,
    summary: workbench.summary,
    ranked: workbench.ranked,
    candidates: workbench.candidates,
  })

  const [comparisonKey, setComparisonKey] = useState(0)
  const reset = () => {
    workbench.resetWorkbench()
    advice.reset()
    setComparisonKey(current => current + 1)
  }

  return (
    <section className="content-section workbench-section" id="workbench">
      <div className="workbench-heading">
        <div>
          <h2>下一站去哪儿</h2>
        </div>
        <p>
          {workbench.topChoice
            ? <>首选 <strong>{workbench.topChoice.label}</strong> · {workbench.topChoice.totalScore} 分</>
            : "所有候选均已去过，暂无下一站。"}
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
          <span>未去候选平均匹配度</span>
          <b>{workbench.averageScore}</b>
          <small>/ 100</small>
        </div>
        <div>
          <span>{workbench.session.demo ? "示例足迹" : "个人足迹"}</span>
          <b>{workbench.summary.visitedCities}</b>
          <small>城市 / 区域点</small>
        </div>
        <div>
          <span>想去</span>
          <b>{workbench.summary.wantedDestinations}</b>
          <small>个候选</small>
        </div>
        <div>
          <span>已去</span>
          <b>{workbench.candidates.length - workbench.summary.wantedDestinations - workbench.summary.laterDestinations}</b>
          <small>个候选</small>
        </div>
      </div>

      {!onlineAdvice && <LocalBrief workbench={workbench} />}
      {onlineAdvice && workbench.topChoice && <AiAdvicePanel
        question={advice.question}
        onQuestionChange={advice.setQuestion}
        result={advice.result}
        status={advice.status}
        error={advice.error}
        elapsedSeconds={advice.elapsedSeconds}
        progressMessage={advice.progressMessage}
        isStale={advice.isStale}
        onGenerate={advice.generate}
        onLocal={advice.generateLocal}
        onCancel={advice.cancel}
      />}

      <DestinationComparison key={comparisonKey} workbench={workbench} />
      <div className="workbench-content-grid">
        <PreferenceControls
          filters={workbench.filters}
          onChange={workbench.updateFilter}
        />
        <RankedDestinationList
          key={comparisonKey}
          ranked={workbench.ranked}
          candidateById={workbench.candidateById}
          onStatusChange={workbench.setCandidateStatus}
        />
        <SanitizedExportPanel value={workbench.sanitizedExport} />
      </div>
    </section>
  )
}
