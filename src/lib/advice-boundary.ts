// Both the browser and the Pages Function check text before forwarding it.
export function containsSensitiveText(input: string) {
  const text = input.normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/g, "")
  return /[\w.+-]+\s*@\s*[\w.-]+\.[A-Za-z]{2,}/.test(text) ||
    /(?:^|\D)1[3-9](?:[ -]?\d){9}(?!\d)/.test(text) ||
    /\b\d{17}[\dXx]\b/.test(text) ||
    /(?:经度|纬度|经纬度|坐标|地址|身份证|账号|微信号|手机号)\s*[:：]?\s*[\w\u4e00-\u9fff-]+/.test(text) ||
    /(?:路|街|巷|弄|道|村|小区|公寓|大厦)\s*\d+\s*(?:号|栋|室|单元|幢)/.test(text) ||
    /(?:^|[^\d.])[+-]?\d{1,3}\.\d+\s*(?:[,;、/]\s*|\s+)[+-]?\d{1,3}(?:\.\d+)?(?![\d.])/.test(text) ||
    /(?:^|[^\d.])[+-]?\d{1,3}\s*[,;、/]\s*[+-]?\d{1,3}\.\d+(?![\d.])/.test(text) ||
    /(?:^|[^\d.])[+-]?\d{2,3}\s*[,;]\s*[+-]?\d{2,3}(?![\d.天晚人元年月日时分岁公里])/u.test(text)
}

export const reasonLabels: Record<string, string> = {
  "Already visited": "已完成",
  "New region": "未覆盖的区域",
  "Easy to reach": "交通友好",
  "Weekend-ready": "短假适配",
  "Good value": "性价比高",
  "Fresh option": "体验新鲜",
}

const outline: Record<string, string[]> = {
  "shanxi-architecture": [
    "第 1 天：抵达太原，前往五台县，确认次日的寺院接驳。",
    "第 2 天：看南禅寺木构，留半天给村落与往返路程。",
    "第 3 天：以佛光寺东大殿为主，按开放范围参观。",
    "第 4 至 5 天：回太原返程。假期多一天就留在晋北，不赶赴晋南。",
  ],
  "yulin-heritage": [
    "第 1 天：抵达靖边，确认波浪谷开放区域与接驳点。",
    "第 2 天：走波浪谷开放线路，留出拍摄与往返时间。",
    "第 3 天：从靖边往神木方向转场。假期多一天，可在靖边加统万城。",
    "第 4 至 5 天：看石峁博物馆，按返程时间选择是否在榆林停留。",
  ],
  "jingmai-wengding": [
    "第 1 天：抵达普洱，核对去景迈山的交通和村内住宿。",
    "第 2 至 3 天：一天走古茶林，一天看村落与茶文化。",
    "第 4 至 5 天：往沧源转场，视接驳情况在途中留宿。",
    "第 6 至 8 天：单独留一天给翁丁佤寨。只有六天时可留在景迈山后返程。",
  ],
  "western-sichuan": [
    "第 1 至 2 天：经康定分段前往理塘，根据天气和路况调整停留。",
    "第 3 天：在理塘停留，核实格聂开放区域和返程交通。",
    "第 4 至 5 天：格聂与巴塘分开安排。遇限行直接取消相应路段。",
    "第 6 至 8 天：措普沟和返程各留时间。只有七天时在两段景区中选一段。",
  ],
  "jeju-olle": [
    "第 1 天：抵达济州岛，按住宿位置挑选一段偶来步道。",
    "第 2 天：走选定的海岸段，预先确认终点返程公交。",
    "第 3 天：安排火山地貌与市场，恶劣天气改为室内行程。",
    "第 4 至 6 天：短假直接返程。多两天可另选一段步道，留一天机动。",
  ],
  "uzbekistan-silk-road": [
    "第 1 至 3 天：抵达撒马尔罕，分两天看历史街区和广场。",
    "第 4 至 6 天：转至布哈拉，按步行距离分区游览古城。",
    "第 7 至 8 天：八天假期从前两城返程。长假可改为向希瓦转场。",
    "第 9 至 12 天：留整天给希瓦内城，并为长距离返程预留缓冲。",
  ],
}

export function createFallbackAdvice(input: {
  filters: { budgetPressure: number }
  candidates: Array<{ id: string; label: string; score: number; duration: string; theme: string; reasons: string[] }>
}) {
  const candidate = input.candidates[0]
  const reasons = candidate.reasons.slice(0, 2).map((reason) => reasonLabels[reason] ?? reason)
  if (reasons.length < 2) reasons.push("当前推荐分 " + candidate.score + " / 100")
  if (reasons.length < 2) reasons.push("参考时长：" + candidate.duration)
  return {
    title: candidate.label,
    recommendation: "按 " + candidate.duration + " 预留时间，围绕「" + candidate.theme + "」安排核心体验。",
    confidence: "medium" as const,
    whyNow: reasons,
    routeOutline: outline[candidate.id] ?? ["先安排核心体验", "预留交通与返程缓冲"],
    tradeoffs: [input.filters.budgetPressure >= 60 ? "优先控制住宿与跨城费用，少换住宿点。" : "避免同一天安排长途转场和密集参观。"],
    checklist: ["核验去程、返程及中间接驳。", "确认开放范围、预约要求及当地最新公告。"],
  }
}
