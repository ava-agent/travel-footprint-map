import { useEffect, useMemo, useRef, useState } from "react"
import { CRS, imageOverlay, latLngBounds, map, type Map as LeafletMap } from "leaflet"
import { Check, ChevronLeft, ChevronRight, ExternalLink, Focus, Link2, MapPin, Minus, Plus } from "lucide-react"
import type { EvidenceView } from "@/components/candidate-evidence-library"
import { SaveIdea, RouteLink } from "@/components/trip-notebook"
import { ideas } from "@/lib/notebook"
import { libraryPlaces } from "@/data/library-places"

type Props = { view: EvidenceView; items: {title: string}[] }
type Spot = typeof ideas[number] & { place: typeof libraryPlaces[string] }
type Marker = { x: number; y: number; ids: number[] }

const sources = {
  local: { src: "/terrain/delta.webp", bounds: latLngBounds([30, 120], [33, 123]), max: 10 },
  domestic: { src: "/terrain/asia.webp", bounds: latLngBounds([-24, 18], [80, 179]), max: 5 },
  world: { src: "/terrain/earth.webp", bounds: latLngBounds([-90, -180], [90, 180]), max: 5 },
}
const lookup = new Map(ideas.map(item => [item.title, item]))
const coordinates = ({place}: Spot): [number, number] => [place.lat, place.lon]

function project(chart: LeafletMap, spots: Spot[], selected: number) {
  const points: Marker[] = []
  const order = [selected, ...spots.map((_, i) => i).filter(i => i !== selected)]
  order.forEach(id => {
    const { x, y } = chart.latLngToContainerPoint(coordinates(spots[id]))
    const close = points.find(point => Math.hypot(point.x - x, point.y - y) < 38)
    if (close) close.ids.push(id)
    else points.push({ x, y, ids: [id] })
  })
  return points
}

function availableLabels(markers: Marker[], spots: Spot[], width: number, height: number) {
  const boxes: {x: number; y: number}[] = []
  return markers.map((pin, i) => {
    const x = Math.max(62, Math.min(width - 62, pin.x))
    if (i > 0 && pin.ids.some(id => spots[id].place.name !== spots[pin.ids[0]].place.name)) return null
    const y = [pin.y - 34, pin.y + 34].find(pos => pos >= 14 && pos <= height - 14 &&
      !boxes.some(box => Math.abs(box.x - x) < 98 && Math.abs(box.y - pos) < 30) &&
      !markers.some((point, j) => j !== i && Math.abs(point.x - x) < 62 && Math.abs(point.y - pos) < 32))
    if (y === undefined) return null
    boxes.push({x,y})
    return { left: 18 + x - pin.x, below: y > pin.y }
  })
}

function Attribution({view}: {view: EvidenceView}) {
  return <details className="place-credits">
    <summary>地图来源</summary>
    <div>
    {view === "local" ? <span>
      <a href="https://esa-worldcover.org/en/data-access" target="_blank" rel="noreferrer">© ESA WorldCover project 2021</a>
      {" / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · "}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · 裁切与重配色
    </span> : view === "domestic" ? <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Mapzen · USGS · NOAA</a> :
      <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>}
    <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>
    <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
    <a href="https://leafletjs.com/" target="_blank" rel="noreferrer">Leaflet</a>
    </div>
  </details>
}

function PublicLink({ view }: { view: EvidenceView }) {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle")
  const url = new URL("/", window.location.origin)
  url.searchParams.set("explore", view)
  url.hash = "evidence"
  useEffect(() => {
    if (status !== "copied") return
    const token = window.setTimeout(() => setStatus("idle"), 2200)
    return () => clearTimeout(token)
  }, [status])
  const share = async () => {
    try {
      await navigator.clipboard.writeText(url.href)
      setStatus("copied")
    } catch { setStatus("manual") }
  }
  const label = status === "copied" ? "已复制公开分类链接" : "复制公开分类链接"
  return <>
    <button type="button" aria-label={label} title={label} onClick={share}>
      {status === "copied" ? <Check /> : <Link2 />}
    </button>
    {status === "manual" && <input type="text" aria-label="公开分类链接" readOnly value={url.href}
      onFocus={event => event.currentTarget.select()} onClick={event => event.currentTarget.select()} />}
    <span className="sr-only" role="status">{status === "copied" ? label : ""}</span>
  </>
}

export default function LibraryMap({view, items}: Props) {
  const element = useRef<HTMLDivElement>(null)
  const chart = useRef<LeafletMap>()
  const fit = useRef<() => void>()
  const [markers, setMarkers] = useState<Marker[]>([])
  const [selected, setSelected] = useState(0)
  const activeId = useRef(0)
  const [group, setGroup] = useState<number[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [limits, setLimits] = useState({ min: true, max: false })
  const list = useRef<HTMLDivElement>(null)
  // The wrapper keys the view by its ordered result set, not the bookmark state.
  const [spots] = useState(() => items.map(({title}) => ({ ...lookup.get(title)!, place: libraryPlaces[title] })))
  const source = view === "domestic" || view === "local" ? sources[view] : sources.world
  const ids = useMemo(() => spots.map((_, i) => i), [spots])
  const current = spots[selected]
  const sequence = group ?? ids

  useEffect(() => {
    if (!element.current) return
    const surface = element.current
    const layer = map(surface, {
      crs: CRS.EPSG4326, zoomControl: false, attributionControl: false, maxZoom: source.max,
      scrollWheelZoom: false, zoomSnap: 0, zoomDelta: 0.7, keyboard: false, boxZoom: false,
      zoomAnimation: false, fadeAnimation: false, inertia: false, maxBoundsViscosity: 1,
    })
    const bounds = latLngBounds(spots.map(coordinates))
    const redraw = () => {
      setMarkers(project(layer, spots, activeId.current))
      setLimits({min: layer.getZoom() <= layer.getMinZoom() + 0.01, max: layer.getZoom() >= layer.getMaxZoom() - 0.01})
    }
    const reset = () => {
      const { x, y } = layer.getSize()
      if (!x || !y) return
      const min = view === "local" ? Math.log2(Math.max(x, y) * 360 / (512 * 3)) :
        Math.log2(Math.min(x / 512, y / 256))
      layer.setMinZoom(min)
      layer.fitBounds(bounds, { paddingTopLeft: [29, 48], paddingBottomRight: [29, 38],
        maxZoom: view === "local" ? 9 : view === "gaps" ? 2 : 4, animate: false })
      redraw()
    }
    fit.current = reset
    chart.current = layer
    reset()
    layer.setMaxBounds(source.bounds)
    const raster = imageOverlay(source.src, source.bounds, { alt: "" })
    raster.on("error", () => setFailed(true)).addTo(layer)
    layer.on("move resize", redraw)
    const observer = new ResizeObserver(() => {
      layer.invalidateSize({ pan: false })
      reset()
    })
    observer.observe(surface)
    return () => {
      observer.disconnect()
      chart.current = undefined
      fit.current = undefined
      layer.remove()
    }
  }, [source, spots, view])

  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!row || !list.current) return
    const rect = row.getBoundingClientRect()
    const visible = list.current.getBoundingClientRect()
    if (rect.top < visible.top || rect.bottom > visible.bottom) {
      list.current.scrollTop += rect.top - visible.top
    }
  }, [selected, group])

  const pick = (id: number) => {
    setSelected(id)
    activeId.current = id
    const layer = chart.current
    if (!layer) return
    const coords = coordinates(spots[id])
    const {x,y} = layer.latLngToContainerPoint(coords)
    const size = layer.getSize()
    if (x < 27 || y < 48 || x > size.x - 27 || y > size.y - 38) layer.panTo(coords, {animate:false})
    setMarkers(project(layer, spots, id))
  }
  const step = (offset: number) => pick(sequence[(sequence.indexOf(selected) + offset + sequence.length) % sequence.length])
  const width = element.current?.clientWidth ?? 0
  const height = element.current?.clientHeight ?? 0
  const labels = availableLabels(markers, spots, width, height)
  return <div className="places-explorer">
    <div className={"places-scene places-" + view}>
      <div className="places-map" role="group" aria-label="目的地代表点地图" tabIndex={0}
        onKeyDown={event => {
          if (event.target !== event.currentTarget || event.altKey || event.metaKey || event.ctrlKey) return
          const shift: Record<string, [number, number]> = {ArrowUp:[0,-70], ArrowDown:[0,70], ArrowLeft:[-70,0], ArrowRight:[70,0]}
          if (event.key in shift) chart.current?.panBy(shift[event.key], { animate: false })
          else if (event.key === "+" || event.key === "=") chart.current?.zoomIn(.7)
          else if (event.key === "-") chart.current?.zoomOut(.7)
          else if (event.key === "Home") fit.current?.()
          else return
          event.preventDefault()
        }}>
        <div ref={element} className="library-raster" aria-hidden="true" />
        {failed && <p role="status" className="places-error">地形暂不可用，仍可浏览代表点与清单。</p>}
        {markers.map((pin, index) => {
          const active = pin.ids.includes(selected)
          const first = spots[active ? selected : pin.ids[0]]
          const name = first.place.name
          const label = pin.ids.length > 1 ? name + "附近 · " + pin.ids.length + " 项" : name + " · " + first.title
          if (pin.x < 0 || pin.y < 0 || pin.x > width || pin.y > height) return null
          return <button className="places-pin" key={pin.ids[0]} type="button"
            style={{ left: pin.x, top: pin.y }} title={label} aria-label={label} aria-pressed={active}
            onClick={() => {
              setGroup(pin.ids.length > 1 ? pin.ids : null)
              pick(active ? selected : pin.ids[0])
            }}>
            <span>{pin.ids.length > 1 ? pin.ids.length : <MapPin size={17} aria-hidden="true" />}</span>
            {labels[index] && <b className={(labels[index].below ? "pin-label-under " : "") + (active ? "" : "places-name")}
              style={{left: labels[index].left}}>{name}</b>}
          </button>
        })}
      </div>
      <div className="places-bar">
        <div className="places-legend">
          <span>{view === "local" ? "© ESA WorldCover 2021" : view === "domestic" ? "Mapzen 地形" : "Natural Earth"}</span>
          <Attribution view={view} />
        </div>
        <div className="places-tools" role="group" aria-label="目的地地图工具">
          <button type="button" title="放大目的地" aria-label="放大目的地" disabled={limits.max} onClick={() => chart.current?.zoomIn(.7)}><Plus /></button>
          <button type="button" title="缩小目的地" aria-label="缩小目的地" disabled={limits.min} onClick={() => chart.current?.zoomOut(.7)}><Minus /></button>
          <button type="button" title="显示全部目的地" aria-label="显示全部目的地" onClick={() => { setGroup(null); fit.current?.() }}><Focus /></button>
          <PublicLink view={view} />
        </div>
      </div>
    </div>
    <div className="places-side">
      <div className="places-choice">
        <div className="places-line">
          <span><MapPin size={15} />{current.place.name} · 区域代表点</span>
          <SaveIdea title={current.title} />
        </div>
        <div aria-live="polite">
          <h3>{current.title}</h3>
          <p>{current.detail}</p>
        </div>
        {current.routeId && <RouteLink id={current.routeId} />}
        {current.source && <a className="journey-link" href={current.source} target="_blank" rel="noreferrer">查看资料<ExternalLink size={14} /></a>}
      </div>
      <div className="places-line places-index">
        {group ? <button type="button" onClick={() => setGroup(null)}>全部 {spots.length} 项</button> : <strong>目的地清单</strong>}
        <span>{sequence.indexOf(selected) + 1} / {sequence.length}</span>
        <button type="button" aria-label="上一处" title="上一处" disabled={sequence.length < 2} onClick={() => step(-1)}><ChevronLeft /></button>
        <button type="button" aria-label="下一处" title="下一处" disabled={sequence.length < 2} onClick={() => step(1)}><ChevronRight /></button>
      </div>
      <div className="places-list" ref={list} role="group" aria-label="目的地清单">
        {sequence.map(id => <button type="button" key={spots[id].title}
          aria-current={selected === id ? "true" : undefined} onClick={() => pick(id)}>
          <span>{spots[id].place.name}</span>{spots[id].title}
        </button>)}
      </div>
    </div>
  </div>
}
