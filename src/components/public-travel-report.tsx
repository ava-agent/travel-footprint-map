import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowDownRight, ArrowRight, Compass, Play, Route } from "lucide-react"
import WorkspaceControls from "@/components/workspace-controls"
import FieldbookTour from "@/components/fieldbook-tour"

import CandidateEvidenceLibrary, { linkedMap } from "@/components/candidate-evidence-library"
import DataBoundaryDiagram from "@/components/data-boundary-diagram"
import FootprintExplorer from "@/components/footprint-explorer"
import TravelDecisionWorkbench from "@/components/travel-decision-workbench"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useTravelWorkbench } from "@/hooks/use-travel-workbench"

import RouteDetail from "@/components/route-detail"
import { SavedTrips } from "@/components/trip-notebook"
import { NotebookContext, useProfileNotebook } from "@/hooks/use-notebook"
import { routeMaps } from "@/data/route-maps"
import { tripEditions } from "@/data/trip-editions"

const sections = [
  { id: "footprint", title: "足迹地图" },
  { id: "workbench", title: "下一站" },
  { id: "evidence", title: "目的地探索" },
  { id: "boundary", title: "隐私说明" },
]

function Header({ profileId }: { profileId: string }) {
  const [active, setActive] = useState("footprint")
  useEffect(() => {
    // The workbench and library are remounted when the active profile changes.
    const elements = sections.map(({ id }) => document.getElementById(id))
    const trackSection = () => {
      const nearEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8
      const visible = elements.filter((el) => el && el.getBoundingClientRect().top < 155)
      setActive(nearEnd ? "boundary" : visible[visible.length - 1]?.id ?? "footprint")
    }
    trackSection()
    const observer = new ResizeObserver(trackSection)
    elements.forEach(element => { if (element) observer.observe(element) })
    window.addEventListener("scroll", trackSection, { passive: true })
    window.addEventListener("resize", trackSection)
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", trackSection)
      window.removeEventListener("resize", trackSection)
    }
  }, [profileId])

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#top" aria-label="旅行足迹首页">
          <Compass size={28} strokeWidth={2.1} aria-hidden="true" />
          <h1>旅行足迹</h1>
        </a>
        <nav className="nav-links" aria-label="产品导航">
          {sections.map(({ id, title }) => (
            <a key={id} href={"#" + id} aria-current={active === id ? "location" : undefined}>{title}</a>
          ))}
        </nav>
        <SavedTrips />
      </div>
    </header>
  )
}

export default function PublicTravelReport() {
  const workbench = useTravelWorkbench()
  const { topChoice } = workbench
  const notebook = useProfileNotebook(workbench.session.id)
  const [explore] = useState(linkedMap)
  useEffect(() => {
    if (!explore || (location.hash && location.hash !== "#evidence")) return
    const frame = requestAnimationFrame(() => document.getElementById("evidence")?.scrollIntoView({ behavior: "instant" }))
    return () => cancelAnimationFrame(frame)
  }, [explore])
  const opener = useRef<HTMLElement | null>(null)
  const [routeId, setRouteId] = useState(() => new URLSearchParams(window.location.search).get("route"))
  const [initialDays, setInitialDays] = useState<number>()
  const openRoute = useCallback((id: string, days?: number) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setInitialDays(days)
    setRouteId(id)
  }, [])
  const closeRoute = () => {
    setRouteId(null)
    const url = new URL(window.location.href)
    if (url.searchParams.has("route")) {
      url.searchParams.delete("route")
      window.history.replaceState(window.history.state, "", url)
    }
  }

  return (
    <NotebookContext.Provider value={{ ...notebook, openRoute }}>
      <div id="top">
        <Header profileId={workbench.session.id} />
        <main className="report-page">
          <section id="footprint" aria-labelledby="map-title">
            <WorkspaceControls workbench={workbench} />
            <FootprintExplorer key={workbench.session.id} workbench={workbench} />
            <div className="next-stop next-print">
              {topChoice && <button className="next-art" type="button" onClick={() => openRoute(topChoice.id)}
                aria-label={topChoice.label + "行程详情"}>
                <img src={"/media/" + tripEditions[topChoice.id].print + ".webp"} alt={tripEditions[topChoice.id].title + "意境插画"} />
              </button>}
              <div aria-live="polite" className="next-meta">
                <span><Route size={15} aria-hidden="true" />{topChoice ? "下一站首选" : "路线回顾"}</span>
                <strong>{topChoice?.label ?? "所有候选均已去过"}</strong>
                {topChoice && <small>{workbench.candidateById.get(topChoice.id)?.duration} · 匹配度 {topChoice.totalScore} 分</small>}
              </div>
              {topChoice && <ol className="next-stops">
                {routeMaps[topChoice.id].stops.map(stop => <li key={stop.name}>{stop.name}</li>)}
              </ol>}
              <div className="next-actions">
                <a href="#workbench">比较候选<ArrowDownRight size={16} aria-hidden="true" /></a>
                {topChoice && <button className="trip-action primary" type="button" onClick={() => openRoute(topChoice.id)}>
                  查看行程<ArrowRight size={16} aria-hidden="true" />
                </button>}
              </div>
            </div>
          </section>
          <TravelDecisionWorkbench key={workbench.session.id} workbench={workbench} />
          <CandidateEvidenceLibrary key={"library:" + workbench.session.id} initial={explore} />
          <DataBoundaryDiagram />
          <footer className="report-footer">
            <Compass size={18} aria-hidden="true" />旅行足迹
            <span>城市与区域代表点，不代表精确轨迹。</span>
            <Dialog>
              <DialogTrigger asChild>
                <button className="promo-trigger" type="button" aria-label="播放 20 秒速览">
                  <Play size={14} fill="currentColor" aria-hidden="true" />20 秒速览
                </button>
              </DialogTrigger>
              <DialogContent className="promo-dialog" data-testid="promo-dialog">
                <DialogHeader>
                  <DialogTitle>旅行足迹 · 20 秒速览</DialogTitle>
                  <DialogDescription>示例地图、点亮纪念图与晋北五日行程。静音，含中文字幕。</DialogDescription>
                </DialogHeader>
                <FieldbookTour />
              </DialogContent>
            </Dialog>
            <a href="#top">回到顶部</a>
          </footer>
        </main>
        {routeId && workbench.candidateById.has(routeId) && (
          <RouteDetail key={routeId + workbench.session.id} id={routeId} initialDays={initialDays}
            workbench={workbench} onClose={closeRoute} opener={opener} />
        )}
      </div>
    </NotebookContext.Provider>
  )
}
