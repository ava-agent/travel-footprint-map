type RouteStop = {
  name: string
  coords: [number, number]
  plan: string
}

type RouteMap = {
  dayStops: number[]
  bounds: [number, number, number, number]
  zoom: number
  stops: RouteStop[]
}

// Representative points for trip planning only, not wayfinding coordinates.
export const routeMaps: Record<string, RouteMap> = {
  "shanxi-architecture": {
    dayStops: [0, 1, 2, 0],
    bounds: [111.75,37.45,114.57,39.0], zoom: 9,
    stops: [
      { name: "太原", coords: [112.55,37.86], plan: "抵达后前往五台县，提前确认接驳。" },
      { name: "南禅寺", coords: [113.11,38.70], plan: "留出半天看唐代木构，村间往返另留时间。" },
      { name: "佛光寺", coords: [113.39,38.87], plan: "在开放范围内看东大殿，再返回太原。" },
    ],
  },
  "yulin-heritage": {
    dayStops: [0, 0, 1, 2],
    bounds: [107.65,36.85,111.55,39.01], zoom: 9,
    stops: [
      { name: "靖边", coords: [108.79,37.60], plan: "波浪谷和统万城分开安排，按假期选取。" },
      { name: "榆林", coords: [109.74,38.29], plan: "作为转场中点，预留往神木的交通时间。" },
      { name: "石峁", coords: [110.33,38.56], plan: "先核实石峁博物馆的开放与返程安排。" },
    ],
  },
  "jingmai-wengding": {
    dayStops: [0, 1, 2, 2],
    bounds: [98.55,21.52,101.60,23.52], zoom: 9,
    stops: [
      { name: "普洱", coords: [100.97,22.78], plan: "作为出发地，核实到茶山的交通和住宿。" },
      { name: "景迈山", coords: [100.00,22.20], plan: "古茶林和村落各留一天，尽量减少换住处。" },
      { name: "翁丁", coords: [99.16,23.28], plan: "沧源转场后单留一天，只有六天则不强求两地。" },
    ],
  },
  "western-sichuan": {
    dayStops: [0, 1, 1, 2],
    bounds: [98.35,28.86,102.85,31.58], zoom: 9,
    stops: [
      { name: "康定", coords: [101.96,30.05], plan: "分段进山，先核实天气、路况和接驳。" },
      { name: "理塘", coords: [100.27,29.99], plan: "留出机动日，只考虑格聂允许进入的区域。" },
      { name: "巴塘", coords: [99.11,30.00], plan: "措普沟单独安排，返程预留缓冲。" },
    ],
  },
  "jeju-olle": {
    dayStops: [0, 1, 2, 0],
    bounds: [126.06,33.09,127.09,33.69], zoom: 11,
    stops: [
      { name: "济州市", coords: [126.53,33.50], plan: "按住宿与公交选择步道，不必走完全程。" },
      { name: "金宁", coords: [126.75,33.56], plan: "20 号线西端，按开放公告选择沿海步道。" },
      { name: "城山", coords: [126.94,33.46], plan: "另留一天看火山海岸与市场。" },
    ],
  },
  "uzbekistan-silk-road": {
    dayStops: [0, 1, 2, 2],
    bounds: [59.18,37.53,68.80,42.65], zoom: 8,
    stops: [
      { name: "撒马尔罕", coords: [66.97,39.65], plan: "两天分开看历史街区和雷吉斯坦广场。" },
      { name: "布哈拉", coords: [64.43,39.77], plan: "步行分区游览，短假从这里返程。" },
      { name: "希瓦", coords: [60.36,41.38], plan: "长假再加内城，单列长途接驳时间。" },
    ],
  },
}
