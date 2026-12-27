import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react"
import { Bookmark, CloudRain, ExternalLink, List, Map, Search, X } from "lucide-react"
import { RouteLink, SaveIdea } from "@/components/trip-notebook"
import { useNotebook } from "@/hooks/use-notebook"
import "@/library-map.css"

import {
  deltaActivities,
  domesticCandidates,
  domesticRouteSummaries,
  globalTypes,
  neighborCountries,
  neighborRouteSummaries,
  type DeltaActivity,
  type RouteSummary,
  type TravelCard,
} from "@/data/travel-report"

type PlacesMap = typeof import("@/components/library-map").default
export type EvidenceView = "domestic" | "neighbors" | "gaps" | "local"

type AccentStyle = CSSProperties & { "--type-accent": string }

const views: Array<{ id: EvidenceView; label: string }> = [
  { id: "domestic", label: "国内深度" },
  { id: "neighbors", label: "周边国家" },
  { id: "gaps", label: "全球体验" },
  { id: "local", label: "长三角玩法" },
]

function filterLibrary(query: string, saved?: Set<string>) {
  const terms = query.trim().toLowerCase().split(/\s+/)
  const match = (title: string, ...parts: string[]) => {
    if (saved && !saved.has(title)) return false
    const text = [title, ...parts].join(" ").toLowerCase()
    return terms.every((term) => text.includes(term))
  }
  const cardMatch = (item: TravelCard) => match(item.title, item.meta, item.tag, item.description)
  const routeMatch = (item: RouteSummary) => match(item.title, item.detail)
  const domestic = domesticCandidates.filter((item) => match(item.title, item.places, item.tag, item.duration))
  const domesticRoutes = domesticRouteSummaries.filter(routeMatch)
  const neighbors = neighborCountries.filter(cardMatch)
  const neighborRoutes = neighborRouteSummaries.filter(routeMatch)
  const gaps = globalTypes.map((type) => ({
    ...type,
    items: type.items.filter((item) => match(item.title, item.detail, type.title, type.description)),
  })).filter((type) => type.items.length)
  const local = deltaActivities.filter(item => match(item.title, item.meta, item.description, item.tag, item.slot,
    item.indoor ? "室内 雨天" : "户外", item.reference.label))
  const counts = {
    domestic: domestic.length + domesticRoutes.length,
    neighbors: neighbors.length + neighborRoutes.length,
    gaps: gaps.reduce((total, type) => total + type.items.length, 0),
    local: local.length,
  }
  return { domestic, domesticRoutes, neighbors, neighborRoutes, gaps, local, counts }
}

function RouteList({ routes }: { routes: RouteSummary[] }) {
  if (!routes.length) return null
  return (
    <ul className="route-list">
      {routes.map((route) => (
        <li key={route.title}>
          <SaveIdea title={route.title} />
          <b>{route.title}</b>
          <span>{route.detail}</span>
        </li>
      ))}
    </ul>
  )
}

function ScoreDots({ value }: { value: number }) {
  return (
    <span className="score" role="img" aria-label={`${value} / 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={index < value ? "active" : undefined} />
      ))}
    </span>
  )
}

function TravelCardGrid({ cards }: { cards: TravelCard[] }) {
  return (
    <div className="card-grid compact">
      {cards.map((card) => (
        <article className="report-card" key={card.title}>
          <SaveIdea title={card.title} />
          <div className="card-meta">
            <span>{card.meta}</span>
            <b>{card.tag}</b>
          </div>
          <h3>{card.title}</h3>
          <p>{card.description}</p>
          {card.routeId && <RouteLink id={card.routeId} />}
        </article>
      ))}
    </div>
  )
}

function Places({ view, items, render: MapView }: { view: EvidenceView; items: { title: string }[]; render: PlacesMap }) {
  const filter = JSON.stringify(items.map(item => item.title))
  return <MapView key={filter} view={view} items={items} />
}

function DeltaTrips({ cards, map }: { cards: DeltaActivity[]; map: PlacesMap | null }) {
  const [slot, setSlot] = useState("全部")
  const [indoor, setIndoor] = useState(false)
  const list = cards.filter(item => (slot === "全部" || slot === item.slot) && (!indoor || item.indoor))
  return <>
    <div className="delta-filter">
      <div role="group" aria-label="可用时间">
        {["全部", "晚间", "半日", "一日以上"].map(value => (
          <button key={value} type="button" aria-pressed={slot === value} onClick={() => setSlot(value)}>{value}</button>
        ))}
      </div>
      <label><input type="checkbox" checked={indoor} onChange={e => setIndoor(e.target.checked)} />
        <CloudRain size={16} />雨天备选
      </label>
      <span role="status">{list.length} 个玩法</span>
    </div>
    {list.length && map ? <Places view="local" items={list} render={map} /> : list.length ? <div className="card-grid compact delta-grid">
      {list.map(card => <article className="report-card" key={card.title}>
        <SaveIdea title={card.title} />
        <div className="card-meta">{card.meta}</div>
        <h3>{card.title}</h3>
        <p>{card.description}</p>
        <a href={card.reference.href} target="_blank" rel="noreferrer">{card.reference.label}<ExternalLink size={13} /></a>
      </article>)}
    </div> : <p className="map-empty" role="status">当前条件下暂无玩法。
      <button type="button" onClick={() => { setIndoor(false); setSlot("全部") }}>重置筛选</button>
    </p>}
  </>
}

function EvidencePanel({ view, results, map }: { view: EvidenceView; results: ReturnType<typeof filterLibrary>; map: PlacesMap | null }) {
  if (map && view !== "local") {
    const items = view === "domestic" ? [...results.domestic, ...results.domesticRoutes] :
      view === "neighbors" ? [...results.neighbors, ...results.neighborRoutes] : results.gaps.flatMap(type => type.items)
    return <Places view={view} items={items} render={map} />
  }
  if (view === "domestic") {
    return (
      <>
        <RouteList routes={results.domesticRoutes} />
        <div className="candidate-grid">
          {results.domestic.map((candidate) => (
            <article className="candidate-card" key={candidate.title}>
              <SaveIdea title={candidate.title} />
              <div className="candidate-top">
                <span>{candidate.duration}</span>
                <b>{candidate.tag}</b>
              </div>
              <h3>{candidate.title}</h3>
              <p>{candidate.places}</p>
              <div className="candidate-scores">
                <span>难度 <ScoreDots value={candidate.difficulty} /></span>
                <span>新鲜 <ScoreDots value={candidate.freshness} /></span>
              </div>
              {candidate.routeId && <RouteLink id={candidate.routeId} />}
            </article>
          ))}
        </div>
      </>
    )
  }

  if (view === "neighbors") {
    return (
      <>
        <RouteList routes={results.neighborRoutes} />
        <TravelCardGrid cards={results.neighbors} />
      </>
    )
  }

  if (view === "gaps") {
    return (
      <div className="type-grid">
        {results.gaps.map((type) => (
          <article
            className="type-block"
            key={type.title}
            style={{ "--type-accent": type.accent } as AccentStyle}
          >
            <div>
              <small>{type.items.length} 条路线</small>
              <h3>{type.title}</h3>
              <p>{type.description}</p>
            </div>
            <ul>
              {type.items.map((item) => (
                <li key={item.title}>
                  <SaveIdea title={item.title} />
                  <b>{item.title}</b>
                  <span>{item.detail}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    )
  }

  return <DeltaTrips cards={results.local} map={map} />
}

export function linkedMap() {
  const params = new URLSearchParams(window.location.search)
  if (params.has("route") || params.getAll("explore").length !== 1) return
  return views.find(item => item.id === params.get("explore"))?.id
}

export default function CandidateEvidenceLibrary({ initial }: { initial?: EvidenceView }) {
  const [view, setView] = useState<EvidenceView>(initial ?? "domestic")
  const [map, setMap] = useState(Boolean(initial))
  const [mapView, setMapView] = useState<PlacesMap | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  // Keep the filtered list mounted while the optional map chunk is in flight.
  useEffect(() => {
    if (!map || mapView) return
    let cancelled = false
    import("@/components/library-map").then(module => {
      if (!cancelled) setMapView(() => module.default)
    }, () => {
      if (cancelled) return
      setMap(false)
      setUnavailable(true)
    })
    return () => { cancelled = true }
  }, [map, mapView])
  const [query, setQuery] = useState("")
  const { saved, warning } = useNotebook()
  const [onlySaved, setOnlySaved] = useState(false)
  const results = filterLibrary(query, onlySaved ? saved : undefined)
  const search = (value: string, filterSaved = onlySaved) => {
    setQuery(value)
    setOnlySaved(filterSaved)
    const { counts } = filterLibrary(value, filterSaved ? saved : undefined)
    if (!counts[view]) setView(views.find((item) => counts[item.id])?.id ?? view)
  }
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex = currentIndex

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % views.length
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + views.length) % views.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = views.length - 1
    } else {
      return
    }

    event.preventDefault()
    setView(views[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section className="content-section evidence-section" id="evidence">
      <div className="library-head">
        <h2>目的地探索</h2>
        <div className="library-mode" role="group" aria-label="目的地展示方式">
          <button type="button" aria-pressed={!map} onClick={() => setMap(false)}><List size={16} />列表</button>
          <button type="button" aria-pressed={map} onClick={() => { setUnavailable(false); setMap(true) }}><Map size={16} />地图</button>
        </div>
        <button type="button" className="trip-action library-filter"
          aria-pressed={onlySaved} onClick={() => search(query, !onlySaved)}>
          <Bookmark size={16} fill={onlySaved ? "currentColor" : "none"} />只看收藏 · {saved.size}
        </button>
        <div className="map-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label="搜索目的地与玩法" autoComplete="off" placeholder="目的地、体验或天数"
            value={query} onChange={(event) => search(event.target.value)} />
          {query && <button type="button" onClick={() => search("")} aria-label="清空目的地搜索" title="清空搜索"><X size={17} /></button>}
        </div>
      </div>

      {warning && <p className="library-warning" role="status">{warning}</p>}
      {map && !mapView && <p role="status">正在加载目的地地图…</p>}
      {unavailable && <p className="library-warning" role="status">目的地地图暂不可用，已保留当前列表。</p>}
      <div className="evidence-tabs" role="tablist" aria-label="候选证据视图">
        {views.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[index] = node
            }}
            id={`evidence-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={view === item.id}
            aria-controls="evidence-panel"
            tabIndex={view === item.id ? 0 : -1}
            onClick={() => setView(item.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {item.label} <span>{results.counts[item.id]}</span>
          </button>
        ))}
      </div>
      <div
        id="evidence-panel"
        className="evidence-panel"
        role="tabpanel"
        aria-labelledby={`evidence-tab-${view}`}
      >
        {results.counts[view] ? <EvidencePanel view={view} results={results} map={map ? mapView : null} /> : (
          <p className="map-empty" role="status">{onlySaved ? "此分类暂无匹配的收藏。" : "此分类没有匹配内容。"}<button type="button" onClick={() => search("", false)}>查看全部</button></p>
        )}
      </div>
    </section>
  )
}
