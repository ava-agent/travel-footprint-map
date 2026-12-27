import { Download, ExternalLink, Route } from "lucide-react"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import { downloadText, routeBrief } from "@/lib/route-brief"
import { useNotebook } from "@/hooks/use-notebook"
import { RouteLink } from "@/components/trip-notebook"

export default function LocalBrief({ workbench }: { workbench: TravelWorkbench }) {
  const choice = workbench.topChoice
  const { checked } = useNotebook()
  if (!choice) return null
  const route = workbench.candidateById.get(choice.id)!
  const { advice, sources, text } = routeBrief(route, choice, workbench.filters, checked)
  const download = () => downloadText(route.label + " · 出行清单", text)
  return (
    <section className="local-route" aria-labelledby="local-route-title">
      <div className="local-route-head">
        <div>
          <div className="local-caption"><Route size={16} />首选 · {route.duration} · {choice.totalScore} 分</div>
          <h3 id="local-route-title">{route.label}</h3>
        </div>
        <div className="trip-actions">
          <RouteLink id={route.id} />
          <button type="button" className="trip-action" onClick={download}><Download size={16} />下载出行清单</button>
        </div>
      </div>
      <details className="route-brief-details">
        <summary>日程、预算与参考来源</summary>
        <div className="route-columns">
        <div>
          <h4>建议日程</h4>
          <ol>{advice.routeOutline.map(line => {
            const [day, plan] = line.split("：")
            return <li key={day}><b>{day}</b>{plan}</li>
          })}</ol>
        </div>
        <div>
          <h4>时间与预算</h4>
          <p>{advice.tradeoffs[0]}</p>
          <p>{advice.checklist.join("")}</p>
        </div>
      </div>
        <div className="route-sources">
          {sources.map(({ label, href }) => (
            <a key={href} href={href} rel="noreferrer" target="_blank">{label}<ExternalLink size={13} /></a>
          ))}
        </div>
      </details>
    </section>
  )
}
