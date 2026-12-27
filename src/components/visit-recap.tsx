import { useMemo, useState } from "react"
import { CalendarRange, ChevronDown, MapPin } from "lucide-react"
import type { Visit } from "@/lib/visits"
import { quarterLabel } from "@/lib/visits"
import { visitRecap } from "@/lib/visit-recap"

type Props = {
  visits: Visit[]
  year: string
  locate: (province: string, name: string) => void
}

export default function VisitRecap({ visits, year, locate }: Props) {
  const { total, firsts, repeats, seasons, quarters } = useMemo(() => visitRecap(visits, year), [visits, year])
  const [expanded, setExpanded] = useState(false)
  const high = Math.max(...seasons, 1)
  return (
    <details className="visit-recap" onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>
        <CalendarRange size={18} aria-hidden="true" />
        <span>
          <b>{year ? year + " 年回顾" : "足迹回顾"}</b>
          <small>初访 {firsts} 城 · 重访 {repeats} 条</small>
        </span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      {expanded && <div className="recap-content">
        <div className="recap-seasons" aria-label="各季度足迹记录数" role="group">
          {seasons.map((n, index) =>
            <div key={index}>
              <span>{index + 1} 季度</span>
              <b>{n}</b>
              <i aria-hidden="true"><i style={{ width: 100 * n / high + "%" }} /></i>
            </div>)}
        </div>
        <p>共 {total} 条 · 同城不同季度分开记录</p>
        {quarters.map(([key, entries]) => (
          <section key={key}>
            <h4>{quarterLabel(key)}</h4>
            {entries.map(entry => (
              <button type="button" key={entry.id} onClick={() => locate(entry.province, entry.name)}>
                <MapPin size={14} aria-hidden="true" /><span>{entry.name}</span>
                <small>{entry.first ? "初访" : "重访"}</small>
              </button>
            ))}
          </section>
        ))}
      </div>}
    </details>
  )
}
