import type { travelSources } from "./travel-sources"
import type { DestinationCandidate } from "../lib/travel-workbench"

export interface WorkbenchDestination extends DestinationCandidate {
  references: (keyof typeof travelSources)[]
  duration: string
  theme: string
  summary: string
}

export const workbenchCandidates: WorkbenchDestination[] = [
  {
    id: "yulin-heritage",
    label: "陕北榆林 · 波浪谷与石峁",
    region: "陕西省",
    coverageGroup: "华北/山东/中原",
    duration: "4-5 天",
    theme: "地貌 + 遗址",
    summary: "在靖边看波浪谷砂岩和统万城，再去神木看石峁博物馆。两地之间单独留出转场时间。",
    status: "want",
    scores: { freshness: 80, access: 80, weekendFit: 86, value: 90, budget: 82 },
    references: ["波浪谷地貌", "石峁博物馆", "靖边文旅"],
  },
  {
    id: "shanxi-architecture",
    label: "山西古建 · 黑神话线",
    region: "山西省",
    coverageGroup: "华北/山东/中原",
    duration: "4-5 天",
    theme: "古建 + 壁画",
    summary: "以五台的佛光寺和南禅寺为主线，看唐代木构。假期短就留在晋北，时间充裕再另排晋南永乐宫壁画。",
    status: "want",
    scores: { freshness: 68, access: 96, weekendFit: 98, value: 95, budget: 92 },
    references: ["五台山遗产", "佛光寺与南禅寺", "山西古建保护"],
  },
  {
    id: "jingmai-wengding",
    label: "滇西南 · 景迈山与翁丁",
    region: "云南省",
    coverageGroup: "西南/滇西",
    duration: "6-8 天",
    theme: "茶山 + 村寨",
    summary: "在景迈山留两天走茶林和村落，再到沧源看翁丁佤寨。山路转场较长，适合放慢节奏。",
    status: "later",
    scores: { freshness: 100, access: 50, weekendFit: 42, value: 82, budget: 65 },
    references: ["景迈山古茶林", "翁丁佤寨", "沧源文旅"],
  },
  {
    id: "western-sichuan",
    label: "川西深线 · 措普沟与格聂",
    region: "四川省",
    coverageGroup: "西南/滇西",
    duration: "7-8 天",
    theme: "雪山 + 公路",
    summary: "把巴塘措普沟和理塘格聂分成两段，预留天气和路况缓冲。仅考虑当地允许进入的开放区域。",
    status: "later",
    scores: { freshness: 100, access: 35, weekendFit: 30, value: 74, budget: 45 },
    references: ["巴塘文旅", "理塘格聂", "理塘概况"],
  },
  {
    id: "jeju-olle",
    label: "济州岛 · 火山与 Olle 步道",
    region: "东北亚",
    duration: "4-6 天",
    theme: "火山 + 海岸",
    summary: "偏爱北岸海景可选偶来 20 号线，想兼顾海岸和村落可看 16 号线。出发前核对步道公告与返程公交。",
    status: "want",
    scores: { freshness: 85, access: 82, weekendFit: 90, value: 74, budget: 58 },
    references: ["济州火山岛", "偶来步道 16", "偶来步道 20"],
  },
  {
    id: "uzbekistan-silk-road",
    label: "乌兹别克斯坦 · 丝路三城",
    region: "中亚",
    duration: "8-12 天",
    theme: "丝路 + 古城",
    summary: "从撒马尔罕到布哈拉，再看希瓦内城。假期不足时保留前两城，减少一次长途转场。",
    status: "later",
    scores: { freshness: 99, access: 55, weekendFit: 25, value: 88, budget: 72 },
    references: ["撒马尔罕", "布哈拉", "希瓦内城"],
  },
]
