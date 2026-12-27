import { useState } from "react"
import { BookOpenText, ListFilter, RotateCcw } from "lucide-react"
import { SaveIdea, RouteLink } from "@/components/trip-notebook"
import { routeIdea } from "@/lib/notebook"
import { useNotebook } from "@/hooks/use-notebook"

import type { WorkbenchDestination } from "@/data/travel-workbench-demo"
import { tripEditions } from "@/data/trip-editions"
import { travelSources } from "@/data/travel-sources"
import { reasonLabels } from "@/lib/advice-boundary"
import type {
  DestinationStatus,
  RankedDestination,
} from "@/lib/travel-workbench"

const statusLabels: Record<DestinationStatus, string> = {
  want: "想去",
  later: "以后",
  visited: "已去",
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
    <div role="group" className="candidate-status-control" aria-label={`${candidate.label}状态`}>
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
  const { openRoute } = useNotebook()
  const [status, setStatus] = useState("")
  const [days, setDays] = useState("")
  const visible = ranked.filter(item => (!status || item.status === status) &&
    (!days || tripEditions[item.id]?.min <= Number(days)))
  const resetList = () => {
    setStatus("")
    setDays("")
  }
  return (
    <section className="recommendation-panel" aria-labelledby="ranking-title">
      <div className="workbench-panel-title">
        <ListFilter size={18} aria-hidden="true" />
        <div>
          <h3 id="ranking-title">候选路线</h3>
          <p role="status">共 {visible.length} 条 · 按偏好评分排序，已去的排在最后</p>
        </div>
      </div>
      <div className="candidate-filters">
        <select aria-label="假期上限" value={days} onChange={event => setDays(event.target.value)}>
          <option value="">天数不限</option>
          {[4, 5, 6, 7, 8].map(limit => <option key={limit} value={limit}>最多 {limit} 天</option>)}
        </select>
        <select aria-label="候选状态" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">全部状态</option>
          {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        {(days || status) && <button type="button" title="清除筛选" aria-label="清除筛选" onClick={resetList}>
          <RotateCcw size={16} aria-hidden="true" />
        </button>}
      </div>
      <div className="ranked-list">
        {!visible.length && <div className="no-candidates">
          <p>暂无符合条件的路线</p>
          <button type="button" onClick={resetList}>查看全部路线</button>
        </div>}
        {visible.map((rankedCandidate, index) => {
          const candidate = candidateById.get(rankedCandidate.id)
          if (!candidate) return null

          return (
            <article
              className={`ranked-candidate${candidate.status === "visited" ? " visited" : ""}`}
              key={candidate.id}
            >
              <div className="candidate-rank">
                <span className="sr-only">第 {index + 1} 名</span>
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <button type="button" className="rank-image" aria-label={"行程地图：" + candidate.label}
                  onClick={() => openRoute(candidate.id)} title={candidate.label}>
                  <img src={"/places/" + candidate.id + ".webp"} loading="lazy" alt="" />
                </button>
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
                  {!!rankedCandidate.revisitAdjustment && candidate.status !== "visited" && (
                    <span>同省已有足迹 · 新鲜度减 {rankedCandidate.revisitAdjustment} 分</span>
                  )}
                  {rankedCandidate.reasons.map((reason) => (
                    <span key={reason}>{reasonLabels[reason] ?? reason}</span>
                  ))}
                </div>
                <p className="candidate-references">
                  <BookOpenText size={13} aria-hidden="true" />
                  {candidate.references.map((reference) => (
                    <a key={reference} href={travelSources[reference]} rel="noreferrer" target="_blank">{reference}</a>
                  ))}
                </p>
                <div className="rank-actions">
                  <CandidateStatusControl
                    candidate={candidate}
                    onChange={(status) => onStatusChange(candidate.id, status)}
                  />
                  <RouteLink id={candidate.id} days={days ? Math.min(Number(days), tripEditions[candidate.id].max) : undefined} />
                  <SaveIdea title={routeIdea.get(candidate.id)!.title} />
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
