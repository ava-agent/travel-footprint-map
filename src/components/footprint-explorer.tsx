import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { ArrowLeft, ChevronRight, ExternalLink, MapPin, MapPinned, Search, X } from "lucide-react"
import RouteAtlas from "@/components/route-atlas"

import type { FootprintPoint } from "@/data/travel-report"
import { regionalPictures } from "@/data/gallery"
import { findFootprints } from "@/lib/footprint-map"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import { provincialPoints, provinceNames, provinceShade, shades, yearlyPoints, yearsOf } from "@/lib/atlas-layers"
import VisitManager from "@/components/visit-manager"
import VisitRecap from "@/components/visit-recap"

const ChinaFootprintMap = lazy(() => import("@/components/china-footprint-map"))

class MapBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="map-loading" role="alert">
        <div>暂时无法打开地图。<button type="button" onClick={() => location.reload()}>刷新页面</button></div>
      </div>
    )
  }
}

const accent = (color: string) => ({ "--region-color": color } as CSSProperties)

export default function FootprintExplorer({ workbench }: { workbench: TravelWorkbench }) {
  const { session: { demo }, points: allPoints, visits } = workbench
  const [coverage, setCoverage] = useState(false)
  const [planning, setPlanning] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)
  const [selectedYear, setYear] = useState("")
  const years = useMemo(() => yearsOf(visits), [visits])
  const year = years.includes(selectedYear) ? selectedYear : ""
  const period = useMemo(() => year ? yearlyPoints(visits, year) : allPoints, [allPoints, visits, year])
  const source = useMemo(() => coverage ? provincialPoints(period) : period, [coverage, period])
  const [selectedRegion, setRegion] = useState<string | null>(null)
  const [selectedPoint, setFocus] = useState<FootprintPoint>()
  const [query, setQuery] = useState("")
  const [viewKey, resetView] = useState(0)
  const directory = useRef<HTMLDivElement>(null)
  const regions = useMemo(() => {
    const groups = new Map<string, { name: string; color: string; cities: string[] }>()
    for (const point of source) {
      const group = groups.get(point.region) ?? { name: point.region, color: point.color, cities: [] as string[] }
      group.cities.push(point.name)
      groups.set(point.region, group)
    }
    if (!coverage) return Array.from(groups.values())
    return provinceNames.map(name => {
      const cities = groups.get(name)?.cities ?? []
      return { name, cities, color: provinceShade(cities.length) }
    }).sort((a, b) => b.cities.length - a.cities.length)
  }, [source, coverage])
  const region = regions.some(item => item.name === selectedRegion) ? selectedRegion : null
  const points = useMemo(() => findFootprints("", region, source), [region, source])
  const focus = points.find(point => point.name === selectedPoint?.name)
  const matches = useMemo(() => findFootprints(query, region, source), [query, region, source])
  const searching = Boolean(query.trim())

  useEffect(() => {
    const list = directory.current
    if (!list) return
    const active = list.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (searching || !active) {
      list.scrollTop = 0
    } else if (active.offsetTop < list.scrollTop || active.offsetTop + active.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = active.offsetTop - (list.clientHeight - active.offsetHeight) / 2
    }
  }, [region, focus, searching, query, year, coverage, planning])

  const selectRegion = (next: string | null) => {
    if (next === region && !focus) resetView(current => current + 1)
    setQuery("")
    setFocus(undefined)
    setRegion(next)
  }
  const selectPoint = useCallback((point: FootprintPoint) => {
    setQuery("")
    setRegion(point.region)
    setFocus(point)
  }, [])
  const selectProvince = useCallback((name: string) => {
    setQuery("")
    setFocus(undefined)
    setRegion(name)
  }, [])
  const changeLayer = (next: boolean) => {
    if (coverage === next) return
    setCoverage(next)
    setRegion(null)
    setQuery("")
    setFocus(undefined)
  }
  const canAdd = !demo && !searching && !!region
  const provinceTotal = regions.filter(group => group.cities.length).length

  if (planning) return (
    <MapBoundary>
      <Suspense fallback={<div role="status">正在准备路线地图…</div>}>
        <RouteAtlas ranking={workbench.ranked} back={() => setPlanning(false)} MapComponent={ChinaFootprintMap} />
      </Suspense>
    </MapBoundary>
  )

  return (
    <div className={`footprint-layout${searching ? " has-results" : ""}${coverage ? " showing-coverage" : ""}${!region && !coverage && !searching && demo ? " atlas-overview" : ""}`}>
      {adding !== null && <VisitManager workbench={workbench} start="edit" initialQuery={adding}
        close={saved => { setAdding(null); if (saved) setYear("") }} />}
      <form
        className="map-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          if (searching && matches.length) selectPoint(matches[0])
        }}
      >
        <Search aria-hidden="true" size={18} />
        <input
          value={query}
          type="search"
          aria-label="搜索足迹"
          autoComplete="off"
          placeholder="搜索城市或区域"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Escape") setQuery("") }}
        />
        {query && (
          <button type="button" title="清空搜索" aria-label="清空搜索" onClick={() => setQuery("")}><X size={17} /></button>
        )}
        {years.length > 0 && (
          <select value={year} aria-label="查看足迹年份" onChange={e => {
            setYear(e.target.value)
            setQuery("")
            setFocus(undefined)
            setRegion(null)
          }}>
            <option value="">全部年份</option>
            {years.map(value => <option key={value} value={value}>{value} 年</option>)}
          </select>
        )}
      </form>
      <div className="map-panel">
        <div className="map-panel-head">
          <button
            type="button"
            className="map-reset-button"
            aria-pressed={!region}
            onClick={() => selectRegion(null)}
          >
            {region && <ArrowLeft size={15} />}全部区域
          </button>
          {region && (
            <button type="button" className="map-breadcrumb" onClick={() => selectRegion(region)}>
              <ChevronRight size={15} />{region}
            </button>
          )}
        </div>
        {!searching && <button className="show-routes" type="button" onClick={() => setPlanning(true)}>
          <MapPinned size={16} />候选路线
        </button>}
        <MapBoundary>
          <Suspense fallback={<div className="map-loading" role="status">正在准备地图…</div>}>
            <ChinaFootprintMap viewKey={viewKey} region={region} points={points} focus={focus} onSelect={selectPoint} demo={demo}
              coverage={coverage} onCoverage={changeLayer} onProvince={selectProvince} />
          </Suspense>
        </MapBoundary>
        {coverage && !focus && (
          <div className="map-legend" aria-label="省域点亮图例">
            <span>地点</span>
            {shades.map(shade => <span key={shade.min} style={accent(shade.color)}>{shade.label}</span>)}
          </div>
        )}
        <div className="map-caption-grid">
          <span aria-live="polite">
            <MapPin size={14} aria-hidden="true" />
            {focus ? focus.name : coverage ? region ? `${region} · ${points.length} 个地点` : `点亮 ${provinceTotal} / ${regions.length} 个省级行政区` :
              year ? `${year} 年 · ${points.length} 个地点` : `真实省级底图 · ${points.length} 个脱敏代表点`}
            {focus && focus.value[2] > 1 && ` · ${focus.value[2]} 个季度`}
          </span>
          <a href="#map-credits">
            地图来源 <ExternalLink size={12} />
          </a>
        </div>
      </div>
      <aside className={`region-panel${searching ? " searching" : ""}`} aria-label="足迹目录">
        <div className="region-panel-head">
          {region && !searching ? (
            <button className="region-back" type="button" onClick={() => selectRegion(null)}>
              <ArrowLeft size={16} />{region}
            </button>
          ) : <h3>{!searching && year && year + " 年 · "}{searching ? "搜索结果" : coverage ? "省域点亮" : "区域分布"}</h3>}
          <span role="status">{searching ? matches.length : points.length} 个地点</span>
        </div>
        <div className="region-list" ref={directory}>
          {!region && !searching ? regions.map((item) => (
            <button
              key={item.name}
              className={demo && !coverage ? "region-pill region-photo" : "region-pill"}
              type="button"
              style={accent(item.color)}
              onClick={() => selectRegion(item.name)}
            >
              {demo && !coverage && <img src={"/places/" + regionalPictures[item.name] + ".webp"} width={62} height={44} alt="" />}
              <span>{item.name}</span>
              <b>{item.cities.length}</b>
              <ChevronRight size={16} />
            </button>
          )) : matches.map((point) => (
            <button
              key={point.name}
              className="region-pill city-row"
              type="button"
              style={accent(point.color)}
              aria-pressed={focus === point}
              onClick={() => selectPoint(point)}
            >
              <span>{point.name}</span>
              {searching && <small>{point.region}</small>}
              {!searching && point.value[2] > 1 && <small>{point.value[2]} 个季度</small>}
              <MapPin size={15} />
            </button>
          ))}
          {!coverage && !source.length && <p className="map-empty">还没有足迹。记录第一站后，城市会出现在这里。</p>}
          {coverage && region && !searching && !matches.length && (
            <p className="map-empty">{year ? year + " 年" : "这里"}还没有足迹。</p>
          )}
          {canAdd && <button type="button" className="province-add trip-action" onClick={() => setAdding(region)}>
            <MapPin size={15} />记录{region}足迹
          </button>}
          {searching && !matches.length && (coverage || !!source.length) && (
            <p className="map-empty">没有匹配的足迹。<button type="button" onClick={() => setQuery("")}>清空搜索</button></p>
          )}
        </div>
        {!demo && !searching && !region && !!visits.length && (
          <VisitRecap key={year} visits={visits} year={year} locate={(province, name) => {
            const point = source.find(item => item.region === province && item.name === name)
            if (!point) return
            selectPoint(point)
            requestAnimationFrame(() => {
              const parent = directory.current?.closest(".footprint-layout")
              parent?.querySelector<HTMLButtonElement>(".map-breadcrumb")?.focus({ preventScroll: true })
              parent?.scrollIntoView({ block: "nearest" })
            })
          }} />
        )}
      </aside>
    </div>
  )
}
