import { tripEditions } from "@/data/trip-editions"
import { planDays } from "@/lib/itinerary"

const family = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
const ink = "#133d36"

function splitIntoLines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const size = (value: string) => ctx.measureText(value).width
  const remaining = size(text)
  if (remaining <= width) return [text]
  // Balance short Chinese columns and prefer a natural break after punctuation.
  const target = remaining / Math.ceil(remaining / width)
  let split = 1, minPenalty = Infinity
  for (let i = 1; i < text.length; i++) {
    const first = text.slice(0, i)
    const used = size(first)
    if (used > width) break
    if (/^[，。！？：、；]/.test(text.slice(i))) continue
    const penalty = Math.abs(used - target) - (/[，。！？；]$/.test(first) ? 90 : 0)
    if (penalty < minPenalty) {
      split = i
      minPenalty = penalty
    }
  }
  return [text.slice(0, split), ...splitIntoLines(ctx, text.slice(split), width)]
}

// Input is intentionally limited to a public itinerary and a day count, never a visit or a date.
export async function itineraryPostcard(id: string, days: number) {
  const itinerary = planDays(id, days)
  const { print, title } = tripEditions[id]
  const landscape = new Image()
  landscape.src = "/media/" + print + ".webp"
  await landscape.decode()
  const sheet = document.createElement("canvas")
  sheet.width = 1080
  const ctx = sheet.getContext("2d")
  if (!ctx) throw new Error("无法生成行程图")
  const font = (size: number, weight = 400) => `${weight} ${size}px ${family}`
  ctx.font = font(27)
  const rows = itinerary.map(item => ({ ...item, lines: splitIntoLines(ctx, item.plan, 654) }))
  const rowHeight = (count: number) => Math.max(days <= 5 ? 138 : 94, count * 41 + 38)
  sheet.height = 540 + 184 + rows.reduce((sum, row) => sum + rowHeight(row.lines.length), 0) + 104
  ctx.fillStyle = "#fbfaf6"
  ctx.fillRect(0, 0, 1080, sheet.height)
  ctx.drawImage(landscape, 0, 0, 1080, 540)
  ctx.fillStyle = ink
  ctx.fillRect(0, 540, 1080, 146)
  ctx.fillStyle = "#ffffff"
  ctx.font = font(56, 700)
  ctx.fillText(title, 54, 633)
  ctx.font = font(34, 600)
  ctx.textAlign = "right"
  ctx.fillStyle = "#ffe0a0"
  ctx.fillText(days + " 天行程", 1026, 626)
  ctx.textAlign = "left"
  let y = 724
  for (const [index, row] of rows.entries()) {
    const height = rowHeight(row.lines.length)
    const baseline = y + height / 2 + 10
    ctx.font = font(32, 700)
    ctx.fillStyle = "#ad531f"
    ctx.fillText(String(index + 1).padStart(2, "0"), 54, baseline)
    ctx.fillStyle = ink
    ctx.font = font(30, 650)
    ctx.fillText(row.title, 130, baseline, 218)
    ctx.fillStyle = "#304d46"
    ctx.font = font(27)
    row.lines.forEach((line, i) => ctx.fillText(line, 372, baseline - (row.lines.length - 1) * 20.5 + 41 * i))
    y += height
    ctx.fillStyle = "#bccfc5"
    ctx.fillRect(54, y, 972, 1)
  }
  ctx.font = font(24, 600)
  ctx.fillStyle = "#245e51"
  ctx.fillText("旅行足迹  /  路线明信片", 54, y + 63)
  ctx.fillStyle = "#52675f"
  ctx.font = font(22)
  ctx.textAlign = "right"
  ctx.fillText("意境插画 · 出发前请核实交通、开放范围与预约要求", 1026, y + 62)
  return sheet.toDataURL("image/png")
}
