import { footprintPoints } from "@/data/travel-report"
import type {
  DestinationCandidate,
  FootprintEntry,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

export interface WorkbenchDestination extends DestinationCandidate {
  duration: string
  theme: string
  summary: string
}

const visitPeriods = ["2022-Q4", "2023-Q2", "2023-Q4", "2024-Q2", "2024-Q4", "2025-Q2"]

export const workbenchFootprints: FootprintEntry[] = footprintPoints.map(
  (point, index) => ({
    id: `footprint-${String(index + 1).padStart(3, "0")}`,
    label: point.name,
    province: point.region,
    visitedAt: visitPeriods[index % visitPeriods.length],
    status: "visited",
    source: index % 3 === 0 ? "reference" : "manual",
    coordinates: point.coordinates,
    privateNote: index < 3 ? "仅用于演示脱敏，公开导出中应移除" : undefined,
    rawAddress: index === 0 ? "示例精确地址，不进入公开导出" : undefined,
    sourceAccount: index === 1 ? "private-source@example.com" : undefined,
  }),
)

export const workbenchCandidates: WorkbenchDestination[] = [
  {
    id: "yulin-heritage",
    label: "陕北榆林 · 波浪谷与石峁",
    region: "华北/西北东缘",
    duration: "4-5 天",
    theme: "地貌 + 遗址",
    summary: "短假期内补齐丹霞、边塞与史前遗址，交通和预算都相对可控。",
    status: "want",
    scores: { freshness: 80, access: 80, weekendFit: 86, value: 90, budget: 82 },
    references: ["目的地官方文旅资料", "铁路公开时刻", "公开地图地理信息"],
  },
  {
    id: "shanxi-architecture",
    label: "山西古建 · 黑神话线",
    region: "华北/西北东缘",
    duration: "4-5 天",
    theme: "古建 + 壁画",
    summary: "佛光寺、南禅寺、永乐宫和小西天组成高密度文化线，执行门槛低。",
    status: "want",
    scores: { freshness: 68, access: 96, weekendFit: 98, value: 95, budget: 92 },
    references: ["全国重点文保名录", "场馆公开开放信息", "铁路公开时刻"],
  },
  {
    id: "jingmai-wengding",
    label: "滇西南 · 景迈山与翁丁",
    region: "西南高原/云贵川",
    duration: "6-8 天",
    theme: "茶山 + 村寨",
    summary: "把古茶林、佤寨和边地小城串成完整文化路线，差异度很高。",
    status: "later",
    scores: { freshness: 100, access: 50, weekendFit: 42, value: 82, budget: 65 },
    references: ["世界遗产公开资料", "目的地官方文旅资料", "公开交通信息"],
  },
  {
    id: "western-sichuan",
    label: "川西深线 · 措普沟与格聂",
    region: "西南高原/云贵川",
    duration: "7-8 天",
    theme: "雪山 + 公路",
    summary: "地貌强、路线辨识度高，但高海拔与长距离驾驶会明显提高出行摩擦。",
    status: "later",
    scores: { freshness: 100, access: 35, weekendFit: 30, value: 74, budget: 45 },
    references: ["自然保护地公开资料", "公路通行公开信息", "公开地图地理信息"],
  },
  {
    id: "jeju-olle",
    label: "济州岛 · 火山与 Olle 步道",
    region: "东北亚",
    duration: "4-6 天",
    theme: "火山 + 海岸",
    summary: "短假期可完成火山地貌、海岸步道与饮食体验，适合作为境外轻启动。",
    status: "want",
    scores: { freshness: 85, access: 82, weekendFit: 90, value: 74, budget: 58 },
    references: ["济州官方旅游资料", "航班公开信息", "步道公开资料"],
  },
  {
    id: "uzbekistan-silk-road",
    label: "乌兹别克斯坦 · 丝路三城",
    region: "中亚",
    duration: "8-12 天",
    theme: "丝路 + 古城",
    summary: "撒马尔罕、布哈拉与希瓦形成成熟闭环，是中亚路线的稳妥入口。",
    status: "later",
    scores: { freshness: 99, access: 55, weekendFit: 25, value: 88, budget: 72 },
    references: ["UNESCO 公开资料", "目的地官方旅游资料", "航班公开信息"],
  },
]

export const defaultWorkbenchFilters: WorkbenchFilters = {
  budgetPressure: 65,
  freshness: 75,
  transportDifficulty: 30,
  weekendFit: "great",
}
