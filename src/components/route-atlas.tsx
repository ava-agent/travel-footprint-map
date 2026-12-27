import { useCallback, useMemo, useState, type ComponentType } from "react"
import { ArrowLeft, ChevronRight, ExternalLink, MapPin, Search, X } from "lucide-react"
import { routeMaps } from "@/data/route-maps"
import type { FootprintPoint } from "@/data/travel-report"
import { useNotebook } from "@/hooks/use-notebook"
import type { RankedDestination } from "@/lib/travel-workbench"
import type ChinaFootprintMap from "@/components/china-footprint-map"

const noProvince = () => undefined

export default function RouteAtlas({ ranking, back, MapComponent }: {
  ranking: RankedDestination[]
  back: () => void
  MapComponent: ComponentType<React.ComponentProps<typeof ChinaFootprintMap>>
}) {
  const { openRoute } = useNotebook()
  const [query, setQuery] = useState("")
  const routes = useMemo(() => ranking.filter(route =>
    [route.label, route.region, ...routeMaps[route.id].stops.map(stop => stop.name)]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase())), [ranking, query])
  const points = useMemo<FootprintPoint[]>(() => routes.map(route => {
    const { name, coords } = routeMaps[route.id].stops[1]
    return { name, coordinates: coords, value: [coords[0], coords[1], 1],
      color: route.status === "visited" ? "#576b67" : "#b23c21", region: route.label }
  }), [routes])
  const select = useCallback((point: FootprintPoint) => {
    const selected = routes[points.indexOf(point)]
    if (selected) openRoute(selected.id)
  }, [openRoute, points, routes])
  return (
    <div className="footprint-layout route-atlas">
      <form className="map-search" role="search" onSubmit={e => {
        e.preventDefault()
        if (routes.length) openRoute(routes[0].id)
      }}>
        <Search aria-hidden="true" size={18} />
        <input value={query} type="search" aria-label="搜索候选路线" autoComplete="off"
          placeholder="搜索路线、区域或站点" onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === "Escape") setQuery("") }} />
        {query && <button type="button" title="清空搜索" aria-label="清空搜索" onClick={() => setQuery("")}><X size={17} /></button>}
      </form>
      <div className="map-panel">
        <div className="map-panel-head">
          <button type="button" onClick={back}><ArrowLeft size={15} />返回足迹</button>
        </div>
        <MapComponent viewKey={0} region={null} points={points} onSelect={select} demo={false}
          coverage={false} onCoverage={noProvince} onProvince={noProvince} planning />
        <div className="map-caption-grid">
          <span aria-live="polite"><MapPin size={14} aria-hidden="true" />候选路线 · {routes.length} 个代表站</span>
          <a href="#map-credits">地图来源 <ExternalLink size={12} /></a>
        </div>
      </div>
      <aside className="region-panel" aria-label="路线目录">
        <div className="region-panel-head">
          <h3>候选路线</h3><span role="status">{routes.length} 条路线</span>
        </div>
        <div className="region-list route-directory">
          {routes.map(route => (
            <button key={route.id} type="button" className="region-pill region-photo" onClick={() => openRoute(route.id)}>
              <img src={"/places/" + route.id + ".webp"} width={62} height={44} alt="" />
              <span>{route.label}<small>{routeMaps[route.id].stops.map(stop => stop.name).join(" · ")}</small></span>
              <ChevronRight size={16} />
            </button>
          ))}
          {!routes.length && <p className="map-empty">没有匹配的路线。<button type="button" onClick={() => setQuery("")}>查看全部</button></p>}
        </div>
      </aside>
    </div>
  )
}
