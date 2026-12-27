import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { captionAt, tourCues } from "@/data/tour-cues"

it("matches the seven published WebVTT cues and uses exclusive end times", () => {
  const stamp = (ms: number) => new Date(ms).toISOString().slice(11, 23)
  const vtt = readFileSync(new URL("../../public/media/fieldbook-tour.vtt", import.meta.url), "utf8")
  expect(tourCues.length).toBe(7)
  const blocks = tourCues.map(([start, end, caption]) => {
    expect(captionAt(start / 1000)).toBe(caption)
    expect(captionAt(end / 1000)).toBe("")
    return stamp(start) + " --> " + stamp(end) + "\n" + caption
  })
  expect(vtt.trim().replace(/\r/g, "")).toBe("WEBVTT\n\n" + blocks.join("\n\n"))
})
