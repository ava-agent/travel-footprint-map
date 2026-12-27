// Milliseconds, shared with the standalone WebVTT file bundled alongside the video.
export const tourCues: [number, number, string][] = [
  [100, 2100, "90 个示例地点，落在真实地形上"],
  [2200, 4100, "按省点亮，查看足迹分布"],
  [4200, 6100, "两种足迹图，可以先预览"],
  [6300, 8900, "省域纪念图，隐去城市和到访时间"],
  [9200, 12500, "下一站：从太原出发，寻访晋北古建"],
  [12800, 16550, "从四天到五天，给行程多留一天"],
  [16850, 19950, "把五天日程，装进一张明信片"],
]

export function captionAt(seconds: number) {
  const ms = Math.round(seconds * 1000)
  return tourCues.find(([start, end]) => ms >= start && ms < end)?.[2] ?? ""
}
