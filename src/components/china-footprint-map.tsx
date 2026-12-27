import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Download, Focus, ImageDown, Layers, Map as MapIcon, Minus, Mountain, Plus, RefreshCw, X } from "lucide-react"
import { ScatterChart, type ScatterSeriesOption } from "echarts/charts"
import { GeoComponent, TooltipComponent, type GeoComponentOption, type TooltipComponentOption } from "echarts/components"
import * as echarts from "echarts/core"
import { LabelLayout } from "echarts/features"
import { CanvasRenderer } from "echarts/renderers"

import type { FootprintPoint } from "@/data/travel-report"
import { terrainExtent } from "@/data/terrain-extent"
import { provinceCounts, provinceNames, provinceShade } from "@/lib/atlas-layers"
import { provincePrint } from "@/lib/province-print"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { isChinaBoundary, MAP_ASPECT, MAP_BOUNDS, mapView, MAX_ZOOM } from "@/lib/footprint-map"

echarts.use([GeoComponent, TooltipComponent, ScatterChart, CanvasRenderer, LabelLayout])

const mapName = "travel-footprint-china"
type MapOption = echarts.ComposeOption<GeoComponentOption | TooltipComponentOption | ScatterSeriesOption>
type MapProps = {
  points: FootprintPoint[]
  region: string | null
  focus?: FootprintPoint
  demo: boolean
  onSelect: (point: FootprintPoint) => void
  coverage: boolean
  onCoverage: (enabled: boolean) => void
  onProvince: (name: string) => void
  viewKey: number
  planning?: boolean
}

let registration: Promise<void> | undefined

function loadMap() {
  if (!registration) {
    registration = fetch("/china.json", { signal: AbortSignal.timeout(15_000) })
      .then(async (response) => {
        if (!response.ok) throw new Error("Map unavailable")
        const data = await response.json()
        if (!isChinaBoundary(data)) throw new Error("Invalid map data")
        echarts.registerMap(mapName, data)
      })
      .catch((error) => {
        registration = undefined
        throw error
      })
  }
  return registration
}

const mainLabels = new Set(["北京", "上海", "成都", "广州", "拉萨", "西安", "哈尔滨", "喀什", "兰州", "昆明", "三亚", "武汉", "北疆/阿勒泰"])
const compactLabels = new Set(["北京", "上海", "成都", "拉萨", "哈尔滨", "喀什", "三亚", "北疆/阿勒泰"])

function geoAppearance(relief: boolean): GeoComponentOption {
  return {
    itemStyle: relief ? { areaColor: "rgba(250,255,250,.11)", borderColor: "#536c648c", borderWidth: 1.05 }
      : { areaColor: "#fafbf3", borderColor: "#a0bcb4", borderWidth: 1 },
    emphasis: {
      label: { show: false },
      itemStyle: { areaColor: relief ? "rgba(255,255,250,.26)" : "#e3f0e2" },
    },
    select: { disabled: true },
    regions: relief ? [] : [
      { name: "新疆维吾尔自治区", itemStyle: { areaColor: "#edf2de" } },
      { name: "青海省", itemStyle: { areaColor: "#f5f5e7" } },
      { name: "西藏自治区", itemStyle: { areaColor: "#f7f3e5" } },
      { name: "内蒙古自治区", itemStyle: { areaColor: "#e7f1df" } },
      { name: "四川省", itemStyle: { areaColor: "#edf5e5" } },
      { name: "云南省", itemStyle: { areaColor: "#e6f1df" } },
      { name: "黑龙江省", itemStyle: { areaColor: "#eff4e4" } },
      { name: "福建省", itemStyle: { areaColor: "#edf5e5" } },
      { name: "浙江省", itemStyle: { areaColor: "#e7f1df" } },
    ],
  }
}

function terrainRect(chart: echarts.EChartsType) {
  const [west, south, east, north] = terrainExtent.bounds
  const [x, y] = chart.convertToPixel({ geoIndex: 0 }, [west, north])
  const [right, bottom] = chart.convertToPixel({ geoIndex: 0 }, [east, south])
  return { x, y, w: right - x, h: bottom - y }
}

function coverageAppearance(counts: Map<string, number>, region: string | null, width: number): GeoComponentOption {
  const compact = width < 550
  const labelProvinces = compact ? /新疆|青海|西藏|内蒙古|黑龙江|四川|云南|湖北|广东|山西|山东/
    : /新疆|青海|西藏|内蒙古|黑龙江|四川|云南|湖北|广东|山西|山东|吉林|陕西|江西|广西|贵州|河南|河北|辽宁|福建/
  return {
    itemStyle: { areaColor: "#f6f9f6", borderColor: "#89aaa6", borderWidth: 1 },
    select: { disabled: true },
    emphasis: { label: { show: false }, itemStyle: { areaColor: "#fac17f" } },
    regions: provinceNames.map(name => {
      const count = counts.get(name) ?? 0
      const chosen = name === region
      return {
        name,
        itemStyle: {
          areaColor: provinceShade(count),
          borderColor: chosen ? "#b4471a" : count ? "#ffffff" : "#95b3ae",
          borderWidth: chosen ? 2 : 1,
        },
        label: {
          show: !region && count > 0 && (labelProvinces.test(name) || counts.size <= 1),
          formatter: name.replace(/(市|省|壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区)$/, "") + " " + count,
          fontSize: compact ? 10 : 12,
          fontWeight: 650, color: count >= 4 ? "white" : "#0e433c",
          textBorderWidth: 2, textBorderColor: provinceShade(count),
        },
      }
    }),
  }
}

function options(width: number, height: number, { points, focus, region, planning }: Pick<MapProps, "points" | "focus" | "region" | "planning">, exporting = false, relief = false, coverage = false): MapOption {
  const view = mapView(width, height, exporting || (coverage && !region) ? [] : points, focus)
  if (planning && points.length > 1) {
    // Include Central Asia in narrow screens; reserve the right edge for map controls.
    view.center = [99, 32]
    view.size = Math.min((width - 32) * 63 / 82, (height - 28) * 63 * MAP_ASPECT / 51)
    view.zoom = 1
  }
  const counts = coverage ? provinceCounts(points) : null
  const compact = width < 500
  const reserveHeader = !exporting && !planning && !region && view.zoom === 1 && width - view.size < 270
  if (reserveHeader) {
    // Both the layer control and the caption sit inside the map on smaller screens.
    view.size = Math.min(view.size, (height - 82) * 63 * MAP_ASPECT / 51)
  }
  return {
    animation: false,
    tooltip: {
      confine: true,
      renderMode: "richText",
      trigger: "item",
      backgroundColor: "#153e38",
      borderWidth: 0,
      borderRadius: 6,
      textStyle: { color: "#fff", fontSize: 13 },
      formatter: (params) => {
        const item = Array.isArray(params) ? params[0] : params
        if (item.componentType === "geo" && counts && item.name && !region) {
          return item.name + " · " + (counts.get(item.name) ?? 0) + " 个地点"
        }
        const point = points[item.dataIndex]
        if (item.componentType !== "series" || !point) return ""
        const repeat = point.value[2] > 1 ? " · " + point.value[2] + " 个季度" : ""
        return point.name + "\n" + point.region + repeat
      },
    },
    geo: {
      map: mapName,
      boundingCoords: MAP_BOUNDS,
      layoutCenter: ["50%", reserveHeader ? height / 2 + 15 : "50%"],
      layoutSize: view.size,
      aspectScale: MAP_ASPECT,
      center: view.center,
      zoom: view.zoom,
      scaleLimit: { min: 1, max: MAX_ZOOM },
      roam: "move",
      roamTrigger: "global",
      ...(counts ? coverageAppearance(counts, region, width) : geoAppearance(relief)),
    },
    series: [{
      type: "scatter",
      coordinateSystem: "geo",
      symbol: planning ? "pin" : "circle",
      labelLayout: { hideOverlap: true },
      emphasis: { scale: 1.4 },
      data: coverage && !region ? [] : points.map((point) => {
        const active = point === focus
        const major = points.length <= 12 || (compact ? compactLabels : mainLabels).has(point.name.replace(/市$/, ""))
        return {
          name: point.name,
          value: point.value,
          symbolSize: planning ? (compact ? 24 : 34) : active ? 20 : exporting ? 15 : region ? 14 : compact ? 9 : 11,
          itemStyle: {
            color: point.color,
            borderWidth: active ? 4 : compact ? 1.4 : 2,
            borderColor: "#fff",
            opacity: 1,
            shadowColor: active ? point.color : "rgba(14,62,48,0.28)",
            shadowBlur: active ? 9 : 3,
            shadowOffsetY: 1,
          },
          label: {
            show: active || (focus ? false : !!region || major),
            formatter: active ? point.name : point.name === "北疆/阿勒泰" ? "阿勒泰" : point.name.split("/")[0],
            position: active ? "top" : planning && ["榆林", "理塘"].includes(point.name) ? "left"
              : point.name === "上海" || (planning && point.name === "南禅寺") ? "right" : "bottom",
            distance: active ? 9 : 3,
            fontSize: exporting ? 17 : active ? 14 : compact ? 11 : 13,
            fontWeight: active ? 700 : 550,
            color: active ? "#fff" : "#223c3b",
            textBorderWidth: active ? 0 : 3,
            textBorderColor: "#ffffffed",
            backgroundColor: active ? "#145c50" : "transparent",
            padding: active ? [7, 10] : 0,
            borderRadius: 5,
          },
        }
      }),
    }],
  }
}

// Render a separate national view so a pan, hover, or profile name can never enter the file.
function renderSnapshot(points: FootprintPoint[], region: string | null, demo: boolean, coverage: boolean, terrain?: HTMLImageElement | null) {
  const width = 1120
  const height = 940
  const page = document.createElement("canvas")
  page.width = width
  page.height = 1120
  const ctx = page.getContext("2d")!
  ctx.fillStyle = "#f7faf8"
  ctx.fillRect(0, 0, width, page.height)
  ctx.fillStyle = "#123e35"
  ctx.font = "bold 38px sans-serif"
  const title = coverage ? "省域点亮" : "旅行足迹"
  ctx.fillText(demo ? title + " · 示例" : title, 44, 66)
  ctx.font = "25px sans-serif"
  ctx.textAlign = "right"
  ctx.fillText((region ?? "全国") + "  /  " + points.length + " 个地点", width - 44, 64)
  ctx.fillStyle = "#dceef1"
  ctx.fillRect(0, 104, width, height)
  const surface = document.createElement("canvas")
  const chart = echarts.init(surface, undefined, { width, height, devicePixelRatio: 1 })
  try {
    chart.setOption(options(width, height, { points, region: coverage ? region : null }, true, !!terrain, coverage))
    chart.getZr().flush()
    if (terrain) {
      const { x, y, w, h } = terrainRect(chart)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 104, width, height)
      ctx.clip()
      ctx.drawImage(terrain, x, y + 104, w, h)
      ctx.restore()
    }
    ctx.drawImage(surface, 0, 104)
  } finally {
    chart.dispose()
  }
  ctx.fillStyle = "#385e57"
  ctx.font = "19px sans-serif"
  ctx.textAlign = "left"
  ctx.fillText("城市与区域代表点，不代表精确轨迹", 44, 1090)
  ctx.textAlign = "right"
  ctx.fillText("底图：DataV.GeoAtlas · 高德开放平台 2021.05 · 仅供学习交流", width - 44, terrain ? 1075 : 1090)
  if (terrain) ctx.fillText("地形：Mapzen / USGS / NOAA", width - 44, 1102)
  return page.toDataURL("image/png")
}

function ProvincePreview({ selected, demo }: { selected: Set<string>; demo: boolean }) {
  const [image, setImage] = useState<string>()
  useEffect(() => {
    let active = true
    provincePrint(mapName, selected, demo).then(
      url => { if (active) setImage(url) },
      () => { if (active) setImage("") },
    )
    return () => { active = false }
  }, [selected, demo])
  if (image === undefined) return <p role="status">正在生成省域纪念图…</p>
  if (!image) return <p role="alert">暂时无法生成纪念图，请重新选择样式。</p>
  return <>
    <img src={image} alt="只显示省级行政区的点亮纪念图" width={1120} height={1460} />
    <a className="trip-action primary" href={image} download="travel-provinces.png">
      <Download size={17} aria-hidden="true" />下载 PNG
    </a>
  </>
}

function SnapshotDialog({ points, region, demo, coverage, imageRef }: Pick<MapProps, "points" | "region" | "demo" | "coverage"> & {
  imageRef?: React.RefObject<HTMLImageElement>
}) {
  const [image, setImage] = useState("")
  const [provinces, setProvinces] = useState(new Set<string>())
  const [isPrint, setPrint] = useState(false)
  return (
    <Dialog onOpenChange={(open) => {
      setPrint(false)
      setProvinces(open ? new Set(provinceCounts(points).keys()) : new Set())
      try { setImage(open ? renderSnapshot(points, region, demo, coverage, imageRef?.current) : "") }
      catch { setImage("") }
    }}>
      <DialogTrigger asChild>
        <button type="button" title="导出足迹图" aria-label="导出足迹图" disabled={!points.length}><ImageDown /></button>
      </DialogTrigger>
      <DialogContent className="trip-dialog snapshot-dialog">
        <DialogHeader>
          <DialogTitle>足迹图预览</DialogTitle>
          <DialogDescription>{isPrint
            ? "仅保留已点亮的省级行政区，不含城市点位、档案名、时间或到访次数。"
            : "图片包含地点分布，不含档案名和到访时间。请先检查再分享。"}</DialogDescription>
        </DialogHeader>
        <div className="plan-length print-choice" role="group" aria-label="图片样式">
          <button type="button" aria-pressed={!isPrint} onClick={() => setPrint(false)}>{coverage ? "省域分布图" : "足迹分布图"}</button>
          <button type="button" aria-pressed={isPrint} onClick={() => setPrint(true)}>省域纪念图</button>
        </div>
        {isPrint ? <ProvincePreview selected={provinces} demo={demo} /> : image ? (
          <>
            <img src={image} alt="当前足迹在全国底图上的分布" width={1120} height={1120} />
            <a className="trip-action primary" href={image} download="travel-footprint.png">
              <Download size={17} aria-hidden="true" />下载 PNG
            </a>
          </>
        ) : <p role="alert">暂时无法生成图片，请关闭后重试。</p>}
      </DialogContent>
    </Dialog>
  )
}

export default function ChinaFootprintMap({ points, region, focus, onSelect, demo, coverage, onCoverage, onProvince, viewKey, planning }: MapProps) {
  const element = useRef<HTMLDivElement>(null)
  const terrain = useRef<HTMLImageElement>(null)
  const instance = useRef<echarts.EChartsType | null>(null)
  const [layer, setLayer] = useState<"relief" | "plain">("relief")
  const [terrainState, setTerrainState] = useState<"pending" | "ready" | "error">("pending")
  const relief = !coverage && layer === "relief" && terrainState === "ready"
  const reliefRef = useRef(relief)
  const [nearby, setNearby] = useState<FootprintPoint[]>([])
  const overlapping = nearby.filter(p => points.includes(p))
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")
  const [reset, setReset] = useState(0)
  const [zoom, setZoom] = useState(1)

  useEffect(() => {
    if (state !== "loading") return
    let current = true
    loadMap().then(
      () => { if (current) setState("ready") },
      () => { if (current) setState("error") },
    )
    return () => { current = false }
  }, [state])

  useEffect(() => {
    if (state !== "ready" || !element.current) return
    // A province already has a large hit area. Expanding it can pick its neighbor.
    const chart = echarts.init(element.current, undefined, coverage && !region ? { useCoarsePointer: false } : undefined)
    instance.current = chart
    const alignTerrain = () => {
      const image = terrain.current
      if (!image) return
      // The raster was sampled in lon/lat space. Project both corners using the active geo transform.
      const { x, y, w, h } = terrainRect(chart)
      image.style.transform = `translate(${x}px,${y}px) scale(${w/terrainExtent.width},${h/terrainExtent.height})`
    }
    const updateZoom = () => {
      const geo = chart.getOption().geo as GeoComponentOption[]
      setZoom(geo[0]?.zoom ?? 1)
    }
    const redraw = () => {
      try {
        chart.resize()
        chart.setOption(options(chart.getWidth(), chart.getHeight(), { points, region, focus, planning }, false, reliefRef.current, coverage), true)
        alignTerrain()
        updateZoom()
      } catch {
        registration = undefined
        setState("error")
      }
    }
    redraw()
    if (coverage && !region) {
      // On busy touch devices ZRender's 300 ms wall-clock click cutoff can elapse
      // while the browser processes a short tap. Use the original event timestamps.
      let touch: { name: string; x: number; y: number; time: number } | undefined
      chart.on("mousedown", "geo", ({ event, name }) => {
        const raw = event?.event
        touch = raw && "touches" in raw && raw.touches.length === 1 && event
          ? { name, x: event.offsetX, y: event.offsetY, time: raw.timeStamp } : undefined
      })
      chart.on("georoam", () => { touch = undefined })
      chart.on("mouseup", "geo", ({ event, name }) => {
        const down = touch
        touch = undefined
        const raw = event?.event
        if (!down || !event || !raw || !("touches" in raw) || raw.touches.length ||
            down.name !== name || raw.timeStamp - down.time > 500 ||
            Math.hypot(event.offsetX - down.x, event.offsetY - down.y) > 5) return
        if (provinceNames.includes(name)) onProvince(name)
      })
      chart.on("click", "geo", params => {
        if (params.event?.event && "touches" in params.event.event) return
        if (provinceNames.includes(params.name)) onProvince(params.name)
      })
    }
    chart.on("click", "series.scatter", (params) => {
      const point = points[params.dataIndex]
      if (!point) return
      const [cx, cy] = chart.convertToPixel({ geoIndex: 0 }, point.coordinates)
      const radius = chart.getWidth() < 520 ? 16 : 12
      const neighbors = points.filter(p => {
        const [x, y] = chart.convertToPixel({ geoIndex: 0 }, p.coordinates)
        return Math.hypot(cx - x, cy - y) < radius
      })
      if (neighbors.length >= 3 || (planning && neighbors.length >= 2)) setNearby([point, ...neighbors.filter(p => p !== point)])
      else {
        setNearby([])
        onSelect(point)
      }
    })
    chart.on("georoam", (event) => {
      alignTerrain()
      setNearby(previous => previous.length ? [] : previous)
      if (event && typeof event === "object" && "zoom" in event) updateZoom()
    })
    const observer = new ResizeObserver(() => {
      if (element.current && (element.current.clientWidth !== chart.getWidth() ||
        element.current.clientHeight !== chart.getHeight())) redraw()
    })
    observer.observe(element.current)
    return () => {
      observer.disconnect()
      chart.dispose()
      instance.current = null
    }
  }, [state, points, region, focus, onSelect, reset, coverage, onProvince, viewKey, planning])

  useEffect(() => {
    reliefRef.current = relief
    if (!coverage) instance.current?.setOption({ geo: geoAppearance(relief) })
  }, [relief, coverage])

  const roam = (factor: number, dx = 0, dy = 0) => {
    const chart = instance.current
    if (!chart) return
    chart.dispatchAction({
      type: "geoRoam", geoIndex: 0, dx, dy, zoom: factor,
      originX: chart.getWidth() / 2, originY: chart.getHeight() / 2,
    })
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === "Escape") setNearby([])
    const commands: Record<string, () => void> = {
      "+": () => roam(1.5), "=": () => roam(1.5), "-": () => roam(1 / 1.5),
      Home: () => setReset((current) => current + 1),
      ArrowUp: () => roam(1, 0, 60), ArrowDown: () => roam(1, 0, -60),
      ArrowLeft: () => roam(1, 60, 0), ArrowRight: () => roam(1, -60, 0),
    }
    if (Object.prototype.hasOwnProperty.call(commands, event.key)) {
      event.preventDefault()
      commands[event.key]()
    }
  }

  if (state !== "ready") {
    return (
      <div className="map-loading" role="status">
        {state === "loading" ? "正在加载省级底图…" : (
          <div>底图暂不可用，仍可浏览足迹列表。
            <button type="button" onClick={() => setState("loading")}><RefreshCw size={16} />重试</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="relief-viewport" aria-hidden="true">
        <img
          className="atlas-relief" ref={terrain} src="/terrain/asia.webp" alt="" draggable={false}
          width={terrainExtent.width} height={terrainExtent.height} hidden={!relief} onLoad={() => setTerrainState("ready")}
          onError={() => setTerrainState("error")}
        />
      </div>
      <div className="map-layer-switch" role="group" aria-label="地图样式">
        {terrainState !== "error" && <button type="button" aria-pressed={!coverage && layer === "relief"}
          onClick={() => { setLayer("relief"); onCoverage(false) }}><Mountain />地形</button>}
        <button type="button" aria-pressed={!coverage && (layer === "plain" || terrainState === "error")}
          onClick={() => { setLayer("plain"); onCoverage(false) }}><MapIcon />简图</button>
        {!planning && <button type="button" aria-pressed={coverage} onClick={() => onCoverage(true)}><Layers />点亮</button>}
      </div>
      <div
        className="real-china-map"
        ref={element}
        tabIndex={0}
        role="img"
        aria-label={planning ? "候选路线地图，" + points.length + " 个代表站" :
          `${region ?? "全国"}足迹地图，${points.length} 个代表点${focus ? "，当前选中" + focus.name : ""}`}
        onKeyDown={onKeyDown}
      />
      {overlapping.length > 1 && (
        <div className="neighbor-picker" role="group" aria-label="相邻足迹">
          <div><strong>附近 {overlapping.length} 个地点</strong>
            <button type="button" aria-label="关闭附近地点" onClick={() => setNearby([])}><X size={16} /></button>
          </div>
          <div>{overlapping.map(point => <button key={point.name} type="button" onClick={() => {
            setNearby([])
            onSelect(point)
          }}>{point.name}</button>)}</div>
        </div>
      )}
      <div className="map-tools" role="group" aria-label="地图视野">
        <button aria-label="放大地图" title="放大地图" disabled={zoom >= MAX_ZOOM} onClick={() => roam(1.5)}><Plus /></button>
        <button aria-label="缩小地图" title="缩小地图" disabled={zoom <= 1} onClick={() => roam(1 / 1.5)}><Minus /></button>
        <button aria-label="恢复视野" title="恢复视野" onClick={() => {setNearby([]); setReset(current => current + 1)}}><Focus /></button>
        {!planning && <SnapshotDialog points={points} region={region} demo={demo} coverage={coverage} imageRef={relief ? terrain : undefined} />}
      </div>
    </>
  )
}
