import { init } from "echarts/core"
import type { GeoComponentOption } from "echarts/components"
import { provinceNames } from "@/lib/atlas-layers"
import { MAP_ASPECT, MAP_BOUNDS, mapView } from "@/lib/footprint-map"

const width = 1120
const height = 986
const top = 224
const ink = "#113f3d"
const font = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'

// Construct a brand-new geo-only surface. No scatter, labels, city names, dates or visit order.
export async function provincePrint(map: string, selected: ReadonlySet<string>, demo: boolean) {
  const provinces = provinceNames.filter(name => selected.has(name))
  const relief = new Image()
  relief.src = "/media/terrain.webp"
  const texture = await relief.decode().then(() => relief, () => null)
  const page = document.createElement("canvas")
  page.width = width
  page.height = 1460
  const ctx = page.getContext("2d")!
  ctx.fillStyle = "#f6faf7"
  ctx.fillRect(0, 0, width, page.height)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, width, top)
  ctx.fillStyle = "#f8c77b"
  ctx.font = "600 26px " + font
  ctx.fillText(demo ? "旅行足迹   /   示例档案" : "旅行足迹   /   省域纪念图", 56, 70)
  ctx.fillStyle = "#ffffff"
  ctx.font = "700 68px " + font
  ctx.fillText("走过的山河", 52, 164)
  ctx.textAlign = "right"
  ctx.font = "700 88px " + font
  ctx.fillText(String(provinces.length), width - 156, 112)
  ctx.fillStyle = "#bce0d9"
  ctx.font = "500 36px " + font
  ctx.fillText("/ " + provinceNames.length, width - 55, 109)
  ctx.font = "500 26px " + font
  ctx.fillText("点亮省级行政区", width - 55, 166)
  ctx.fillStyle = "#e2f0ef"
  ctx.fillRect(0, top, width, height)
  const surface = document.createElement("canvas")
  const chart = init(surface, undefined, { width, height, devicePixelRatio: 1 })
  try {
    const view = mapView(width, height, [])
    const geo: GeoComponentOption = {
      map, boundingCoords: MAP_BOUNDS,
      layoutCenter: ["50%", "50%"], layoutSize: view.size,
      aspectScale: MAP_ASPECT, center: view.center,
      silent: true,
      itemStyle: { areaColor: "#fdfcf5", borderColor: "#90aaa8", borderWidth: 1.25 },
      regions: provinces.map(name => ({
        name, itemStyle: { areaColor: "#137b70", borderColor: "#d9f5ee", borderWidth: 1.6 },
      })),
    }
    chart.setOption({ animation: false, geo })
    chart.getZr().flush()
    const [west, south] = MAP_BOUNDS[0]
    const [east, north] = MAP_BOUNDS[1]
    const [x, y] = chart.convertToPixel({ geoIndex: 0 }, [west, north])
    const [right, bottom] = chart.convertToPixel({ geoIndex: 0 }, [east, south])
    if (texture) {
      // Clip physical relief to the exact administrative silhouette rendered by ECharts.
      const land = surface.getContext("2d")!
      land.save()
      land.globalCompositeOperation = "source-atop"
      land.globalAlpha = .32
      land.drawImage(texture, x, y, right - x, bottom - y)
      land.restore()
    }
    ctx.drawImage(surface, 0, top)
  } finally {
    chart.dispose()
  }

  ctx.textAlign = "left"
  ctx.font = "600 23px " + font
  ctx.fillStyle = "#157469"
  ctx.fillRect(56, 1132, 24, 24)
  ctx.fillText("已到访", 94, 1153)
  ctx.fillStyle = "#fdfcf5"
  ctx.fillRect(217, 1132, 24, 24)
  ctx.strokeStyle = "#90aaa8"
  ctx.strokeRect(217, 1132, 24, 24)
  ctx.fillStyle = "#506761"
  ctx.fillText("未点亮", 256, 1153)
  ctx.fillStyle = ink
  ctx.font = "600 25px " + font
  const short = provinces.map(name => name.replace(/(市|省|壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区)$/, ""))
  const lines = Math.ceil(short.length / 12) || 1
  const perLine = Math.ceil(short.length / lines)
  for (let index = 0; index < lines; index++) {
    const row = short.slice(index * perLine, (index + 1) * perLine)
    ctx.fillText(row.join("  ·  "), 54, 1264 + index * 44, width - 108)
  }
  ctx.fillStyle = "#b1cac2"
  ctx.fillRect(54, 1391, width - 108, 1)
  ctx.font = "20px " + font
  ctx.fillStyle = "#425c55"
  ctx.fillText("底图：DataV.GeoAtlas · 高德开放平台 2021.05 · 仅供学习交流", 54, 1432)
  if (texture) {
    ctx.textAlign = "right"
    ctx.fillText("地形：Natural Earth", width - 54, 1432)
  }
  return page.toDataURL("image/png")
}
