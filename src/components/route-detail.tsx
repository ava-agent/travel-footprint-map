import { useRef, useState, type RefObject } from "react"
import { CalendarDays, Check, Download, ExternalLink, Link2, MapPinned } from "lucide-react"
import TripPlanner from "@/components/trip-planner"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { SaveIdea } from "@/components/trip-notebook"
import { photoCredits } from "@/data/gallery"
import { routeMaps } from "@/data/route-maps"
import { useNotebook } from "@/hooks/use-notebook"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import { prepTasks, routeIdea } from "@/lib/notebook"
import { downloadText, routeBrief } from "@/lib/route-brief"

export default function RouteDetail({ id, initialDays, workbench, onClose, opener }: {
  id: string; initialDays?: number; workbench: TravelWorkbench; onClose: () => void; opener: RefObject<HTMLElement>
}) {
  const [day, setDay] = useState(0)
  const [planning, setPlanning] = useState(!!initialDays)
  const [started, setStarted] = useState(!!initialDays)
  const [linkState, setLinkState] = useState<"copy" | "copied" | "manual">("copy")
  const heading = useRef<HTMLHeadingElement>(null)
  const { checked, toggleTask, warning } = useNotebook()
  const map = routeMaps[id]
  const route = workbench.candidateById.get(id)!
  const choice = workbench.ranked.find(item => item.id === id)!
  const { advice, sources, text } = routeBrief(route, choice, workbench.filters, checked)
  const active = map.dayStops[day]
  const [west, south, east, north] = map.bounds
  const points = map.stops.map(({ coords: [lon, lat] }) => ({
    x: 100 * (lon - west) / (east - west), y: 100 * (north - lat) / (north - south),
  }))
  const taskCount = prepTasks.filter((_, index) => checked.has(id + ":" + index)).length
  const link = new URL(window.location.pathname, window.location.origin)
  link.searchParams.set("route", id)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.href)
      setLinkState("copied")
    } catch {
      setLinkState("manual")
    }
  }
  return (
    <Dialog open onOpenChange={value => { if (!value) onClose() }}>
      <DialogContent className="route-dialog" onKeyDown={event => {
        // WebKit can deliver Escape before Radix has registered a newly opened layer.
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing ||
            (event.target instanceof HTMLInputElement && event.target.type === "date")) return
        event.preventDefault()
        onClose()
      }} onOpenAutoFocus={event => {
        event.preventDefault()
        heading.current?.focus({ preventScroll: true })
      }} onCloseAutoFocus={event => {
        event.preventDefault()
        const origin = opener.current
        if (origin?.isConnected) origin.focus({ preventScroll: true })
        else document.querySelector<HTMLButtonElement>(".saved-trigger")?.focus({ preventScroll: true })
      }}>
        <DialogHeader>
          <img src={"/places/" + id + ".webp"} alt={photoCredits.find(photo => photo.id === id)?.label} />
          <div>
            <small>{route.region} · {route.duration} · {route.theme}</small>
            <DialogTitle tabIndex={-1} ref={heading}>{route.label}</DialogTitle>
            <DialogDescription>{route.summary}</DialogDescription>
          </div>
          <SaveIdea title={routeIdea.get(id)!.title} />
        </DialogHeader>
        <div className="plan-mode" role="group" aria-label="行程视图">
          <button type="button" aria-pressed={!planning} onClick={() => setPlanning(false)}>
            <MapPinned size={16} />路线总览
          </button>
          <button type="button" aria-pressed={planning} onClick={() => { setStarted(true); setPlanning(true) }}>
            <CalendarDays size={16} />按天规划
          </button>
        </div>
        {started && <div hidden={!planning} className="planner-wrap"><TripPlanner id={id} initialDays={initialDays} /></div>}
        <div className="plan-body" hidden={planning}>
          <div className="plan-grid">
            <div className="plan-geography">
              <div className="stop-map" role="group" aria-label="路线地形图">
                <img src={"/terrain/" + id + ".webp"} alt="" />
                <svg viewBox="0 0 1000 700" aria-hidden="true">
                  <polyline points={points.map(point => point.x * 10 + "," + point.y * 7).join(" ")} />
                </svg>
                {map.stops.map(({ name }, i) => (
                  <button key={name} type="button" aria-label={"第 " + (i + 1) + " 站：" + name}
                    title={name} aria-pressed={i === active} onClick={() => setDay(map.dayStops.indexOf(i))}
                    style={{ left: points[i].x + "%", top: points[i].y + "%" }}>{i + 1}</button>
                ))}
              </div>
              <div className="stop-labels">
                {map.stops.map(({ name }, i) => <button key={name} type="button"
                  aria-pressed={i === active} onClick={() => setDay(map.dayStops.indexOf(i))}>
                  <b>{i + 1}</b>{name}
                </button>)}
              </div>
              <p className="stop-info" aria-live="polite"><b>{map.stops[active].name}</b>{map.stops[active].plan}</p>
              <small>站点顺序示意，非导航路线 · 地形 Mapzen / USGS / NOAA</small>
            </div>
            <div className="plan-day">
              <h3>分日安排</h3>
              <ol>{advice.routeOutline.map((line, index) => {
                const [title, detail] = line.split("：")
                return <li key={title}><button type="button" aria-pressed={day === index} onClick={() => setDay(index)}>
                  <b>{title}</b>{detail}
                </button></li>
              })}</ol>
              <div className="route-sources">
                {sources.map(({ label, href }) => (
                  <a key={href} href={href} rel="noreferrer" target="_blank">{label}<ExternalLink size={13} /></a>
                ))}
              </div>
            </div>
          </div>
          <div className="plan-check">
            <h3>出发清单 <span aria-live="polite">{taskCount} / {prepTasks.length}</span></h3>
            <div>
              {prepTasks.map((task, index) => {
                const key = id + ":" + index
                return <label key={key}>
                  <input type="checkbox" checked={checked.has(key)} onChange={() => toggleTask(key)} />
                  {task}
                </label>
              })}
            </div>
            {warning && <p role="status">{warning}</p>}
          </div>
        </div>
        <div className="notebook-actions" hidden={planning}>
          {linkState === "manual" ? <input type="text" aria-label="公开路线链接" readOnly
            value={link.href} onFocus={e => e.currentTarget.select()} /> :
            <button type="button" className="trip-action" onClick={copy}>
              {linkState === "copied" ? <><Check size={16} />已复制公开链接</> : <><Link2 size={16} />复制路线链接</>}
            </button>}
          <button type="button" className="trip-action primary" onClick={() => downloadText(route.label + " · 出行清单", text)}>
            <Download size={16} />下载出行清单
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
