import { BookOpenText, Clock3 } from "lucide-react"

import type { WorkbenchDestination } from "@/data/travel-workbench-demo"
import type {
  DestinationStatus,
  RankedDestination,
} from "@/lib/travel-workbench"

const statusLabels: Record<DestinationStatus, string> = {
  want: "想去",
  later: "以后",
  visited: "已去",
}

const reasonLabels: Record<string, string> = {
  "Already visited": "已完成",
  "New region": "新区域",
  "Easy to reach": "交通友好",
  "Weekend-ready": "短假适配",
  "Good value": "性价比高",
  "Fresh option": "体验新鲜",
}

interface RankedDestinationListProps {
  ranked: RankedDestination[]
  candidateById: Map<string, WorkbenchDestination>
  onStatusChange: (candidateId: string, status: DestinationStatus) => void
}

function CandidateStatusControl({
  candidate,
  onChange,
}: {
  candidate: WorkbenchDestination
  onChange: (status: DestinationStatus) => void
}) {
  return (
    <div className="candidate-status-control" aria-label={`${candidate.label}状态`}>
      {(Object.keys(statusLabels) as DestinationStatus[]).map((status) => (
        <button
          key={status}
          type="button"
          className={candidate.status === status ? "active" : undefined}
          aria-pressed={candidate.status === status}
          onClick={() => onChange(status)}
        >
          {statusLabels[status]}
        </button>
      ))}
    </div>
  )
}

export default function RankedDestinationList({
  ranked,
  candidateById,
  onStatusChange,
}: RankedDestinationListProps) {
  return (
    <section className="recommendation-panel" aria-labelledby="ranking-title">
      <div className="workbench-panel-title">
        <Clock3 size={18} aria-hidden="true" />
        <div>
          <h3 id="ranking-title">动态候选顺序</h3>
          <p>标记“已去”后自动沉底，不再占用下一站首选。</p>
        </div>
      </div>
      <div className="ranked-list">
        {ranked.map((rankedCandidate, index) => {
          const candidate = candidateById.get(rankedCandidate.id)
          if (!candidate) return null

          return (
            <article
              className={`ranked-candidate${candidate.status === "visited" ? " visited" : ""}`}
              key={candidate.id}
            >
              <div className="candidate-rank" aria-label={`第 ${index + 1} 名`}>
                {String(index + 1).padStart(2, "0")}
              </div>
              <div className="ranked-candidate-main">
                <div className="ranked-candidate-head">
                  <div>
                    <p>{candidate.theme} · {candidate.duration}</p>
                    <h3>{candidate.label}</h3>
                  </div>
                  <strong>{rankedCandidate.totalScore}</strong>
                </div>
                <p className="candidate-summary">{candidate.summary}</p>
                <div className="candidate-reasons">
                  {rankedCandidate.reasons.map((reason) => (
                    <span key={reason}>{reasonLabels[reason] ?? reason}</span>
                  ))}
                </div>
                <p className="candidate-references">
                  <BookOpenText size={13} aria-hidden="true" />
                  公开参考：{candidate.references.join(" · ")}
                </p>
                <CandidateStatusControl
                  candidate={candidate}
                  onChange={(status) => onStatusChange(candidate.id, status)}
                />
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
