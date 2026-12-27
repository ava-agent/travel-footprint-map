import assert from "node:assert/strict"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { mkdir } from "node:fs/promises"
import { setTimeout as hold } from "node:timers/promises"
import { chromium } from "playwright"

const adapter = process.env.CAPTURE_ADAPTER
if (!adapter) throw new Error("Set CAPTURE_ADAPTER to the demo-videos capture.mjs helper")
const { startCapture } = await import(pathToFileURL(resolve(adapter)).href)
const test = process.argv.includes("--test")
const url = new URL(process.env.CAPTURE_URL ?? "http://127.0.0.1:5177/")
assert.equal(url.hostname, "127.0.0.1")
const parent = resolve("output/fieldbook-tour")
await mkdir(parent, { recursive: true })
const dir = resolve(parent, (test ? "test-" : "demo-") + Date.now())
const task = test ? "从地形图点亮省份" : "从真实地形到省域纪念图，再为山西五天行程制作明信片"
const browser = await chromium.launch()
const page = await browser.newPage({ locale: "zh-CN", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const dialog = page.getByRole("dialog")
const button = (root, name) => root.getByRole("button", { name, exact: true })
async function press(target) {
  await target.waitFor()
  const rect = await target.boundingBox()
  assert.ok(rect && rect.y >= 0 && rect.y + rect.height < 900)
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2, { steps: 10 })
  await hold(220)
  await target.click()
}
let outcome = "录制未完成"
try {
  await page.goto(url.href)
  await page.locator(".real-china-map canvas").first().waitFor()
  await page.locator(".atlas-relief").evaluate(img => img.decode())
  await page.locator(".region-photo img, .next-art img").evaluateAll(images => Promise.all(images.map(img => img.decode())))
  await page.evaluate(() => document.fonts.ready)
  assert.match(await page.locator(".trip-title").innerText(), /示例足迹/)
  assert.match(await page.locator(".next-meta").innerText(), /山西古建/)
  const capture = await startCapture(page, dir)
  try {
    await page.mouse.move(1188, 120)
    await hold(test ? 520 : 1800)
    await press(button(page, "点亮"))
    await page.locator(".map-caption-grid").getByText(/32 \/ 34/).first().waitFor()
    await hold(test ? 800 : 1900)
    if (!test) {
      await press(button(page, "导出足迹图"))
      await hold(1200)
      await press(button(dialog,"省域纪念图"))
      await dialog.getByRole("img", { name: /省级行政区/ }).evaluate(img => img.decode())
      await hold(2650)
      await press(button(dialog,"关闭"))
      await dialog.waitFor({state:"hidden"})
      await hold(880)
      await press(button(page.locator(".next-stop"), "查看行程"))
      await dialog.locator(".stop-map img").evaluate(img => img.decode())
      await hold(2300)
      await press(button(dialog, "按天规划"))
      await dialog.locator("figure img").evaluate(img => img.decode())
      await hold(1600)
      await press(button(dialog, "5 天"))
      assert.equal(await dialog.locator(".itinerary-view li").count(), 5)
      await hold(1850)
      await press(button(dialog, "行程明信片"))
      await dialog.locator(".print-view img").evaluate(img => img.decode())
      await page.mouse.move(884, 702, { steps: 8 })
      await hold(3700)
    }
    outcome = test ? "已点亮示例省域" : "已生成示例省域纪念图和山西五天行程明信片"
  } finally {
    await capture.stop(task, outcome)
    console.log(dir, outcome)
  }
} finally {
  await browser.close()
}
