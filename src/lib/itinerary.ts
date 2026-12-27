import { tripEditions } from "@/data/trip-editions"

export function planDays(id: string, days: number) {
  const edition = tripEditions[id]
  if (!Object.prototype.hasOwnProperty.call(tripEditions, id) || !Number.isInteger(days) || days < edition.min || days > edition.max) {
    throw new RangeError("请选择有效的路线和天数。")
  }
  return edition.itinerary(days)
}

// The start is a calendar day, not a local midnight. UTC arithmetic avoids DST offsets.
export function tripDate(start: string, offset = 0) {
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(start) || !Number.isInteger(offset)) return ""
  const date = new Date(start + "T00:00:00Z")
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== start) return ""
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export function dayList(id: string, days: number) {
  const rows = planDays(id, days)
  return [
    tripEditions[id].title + " · " + days + " 天", "",
    ...rows.map((row, index) => "第 " + (index + 1) + " 天 · " + row.title + "\n" + row.plan + "\n"),
    "旅行足迹 · 参考行程，出发前请核实交通、预约及当地公告。",
  ].join("\n")
}
