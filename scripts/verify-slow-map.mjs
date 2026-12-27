import assert from "node:assert/strict"
import { chromium, firefox, webkit } from "playwright"
import { mkdir, writeFile } from "node:fs/promises"

const base = process.env.VERIFY_URL ?? "http://127.0.0.1:8793/"
const out = process.env.VERIFY_OUTPUT ?? "output/slow-map"
await mkdir(out, { recursive: true })
const results = []
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    for (const missing of [false, true]) {
      const page = await browser.newPage({ viewport: { width: missing ? 390 : 1440, height: 844 }, reducedMotion: "reduce" })
      const errors = []
      page.on("pageerror", error => errors.push(error.message))
      const hold = Promise.withResolvers()
      await page.route("**/terrain/asia.webp", async route => {
        await hold.promise
        if (missing) await route.abort()
        else await route.continue()
      })
      const pending = page.waitForRequest("**/terrain/asia.webp")
      await page.goto(base, { waitUntil: "domcontentloaded" })
      await pending
      const map = page.locator(".real-china-map")
      const img = page.locator(".atlas-relief")
      const button = name => page.getByRole("button", { name, exact: true })
      await map.locator("canvas").first().waitFor()
      assert.ok(!await img.isVisible())
      const read = () => map.locator("canvas").first().evaluate(async canvas => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const { width, height } = canvas
        const pixels = canvas.getContext("2d").getImageData(0, 0, width, height).data
        let marks = 0, sum = 0
        for (let p = 0; p < pixels.length; p += 4) {
          if (pixels[p] > 190 && pixels[p + 1] < 110 && pixels[p + 2] < 90 && pixels[p + 3] === 255) {
            marks++
            sum += p
          }
        }
        return { marks, sum, transform: document.querySelector(".atlas-relief").style.transform }
      })
      const start = await read()
      await button("放大地图").click()
      await map.press("ArrowRight")
      const moved = await read()
      assert.notEqual(start.transform, moved.transform)
      assert.notEqual(start.sum, moved.sum)
      assert.ok(moved.marks > 10)
      hold.resolve()
      if (missing) {
        await button("地形").waitFor({ state: "detached" })
        assert.equal(await button("简图").getAttribute("aria-pressed"), "true")
      } else {
        await img.waitFor()
        await img.evaluate(el => el.decode())
      }
      const settled = await read()
      assert.equal(settled.transform, moved.transform)
      assert.equal(settled.marks, moved.marks)
      assert.equal(settled.sum, moved.sum)
      assert.ok(await button("缩小地图").isEnabled())
      await button("恢复视野").click()
      const search = page.getByRole("searchbox", { name: "搜索足迹" })
      await search.fill("乌镇")
      await search.press("Enter")
      await page.locator(".map-caption-grid").getByText("嘉兴/乌镇/西塘").waitFor()
      assert.deepEqual(errors, [])
      results.push({ engine: engine.name(), missing, moved, settled, search: "乌镇" })
      console.log("PASS", engine.name(), missing ? "unavailable" : "delayed", "DEM, retained pan and zoom, search")
      await page.close()
    }
  } finally { await browser.close() }
}
await writeFile(out + "/results.json", JSON.stringify(results, null, 2))
