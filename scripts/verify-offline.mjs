import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { chromium, firefox, webkit } from "playwright"

const upstream = new URL(process.env.VERIFY_URL || "http://127.0.0.1:8793/")
let cut = false
let missing = false
// Service worker networking can bypass browser-context emulation. Use a disposable
// loopback origin that can reject an install and later disconnect at the TCP layer.
const origin = createServer(async (req, res) => {
  if (cut) return req.socket.destroy()
  const url = new URL(req.url, upstream)
  if (url.origin !== upstream.origin || req.method !== "GET") return res.writeHead(403).end()
  if (missing && url.pathname === "/terrain/jeju-olle.webp") return res.writeHead(503).end()
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(25000) })
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" })
    res.end(Buffer.from(await r.arrayBuffer()))
  } catch {
    res.destroy()
  }
})
await new Promise(resolve => origin.listen(0, "127.0.0.1", resolve))
const base = "http://127.0.0.1:" + origin.address().port + "/"
const engine = process.env.VERIFY_BROWSER || "chromium"
const out = process.env.VERIFY_OUTPUT || "output/playwright/offline-" + engine
await mkdir(out, { recursive: true })
const browser = await ({ chromium, firefox, webkit })[engine].launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })
const page = await context.newPage()
page.setDefaultTimeout(20000)
const button = (name, root = page) => root.getByRole("button", { name, exact: true })
const errors = []
page.on("pageerror", error => errors.push(error.message))
const list = () => page.evaluate(async () => {
  const keys = (await caches.keys()).filter(key => key.startsWith("travel-atlas-public-"))
  return Promise.all(keys.map(async key => ({
    key, paths: (await (await caches.open(key)).keys()).map(req => {
      const url = new URL(req.url)
      if (url.origin !== location.origin || url.search) throw new Error("unexpected origin / query")
      return url.pathname
    }).sort(),
  })))
})
try {
  await page.goto(base)
  await page.locator(".real-china-map canvas").first().waitFor()
  await button("下载离线包").waitFor()
  assert.deepEqual(await list(), [])
  {
    missing = true
    await button("下载离线包").click()
    await page.locator(".offline-pack").getByText(/离线包未就绪/).waitFor()
    assert.deepEqual(await list(), [])
    missing = false
  }
  await button("下载离线包").click()
  await button("移除离线包").waitFor({ timeout: 95000 })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const saved = await list()
  assert.equal(saved.length, 1)
  const { paths } = saved[0]
  assert.ok(paths.includes("/") && paths.includes("/china.json"))
  const terrain = ["asia", "delta", "earth", "jeju-olle", "jingmai-wengding",
    "shanxi-architecture", "uzbekistan-silk-road", "western-sichuan", "yulin-heritage"]
  assert.deepEqual(paths.filter(path => path.startsWith("/terrain/")),
    terrain.map(name => "/terrain/" + name + ".webp"))
  assert.equal(paths.filter(path => path.startsWith("/places/")).length, 13)
  assert(!paths.some(path => /api|auth|\.mp4|\.webm|\.vtt|\.env|\.html|\?/.test(path)))
  assert.ok(paths.some(path => path.startsWith("/assets/itinerary-calendar-")))
  assert.ok(paths.some(path => path.startsWith("/assets/library-map-")))
  assert.ok(paths.includes("/media/terrain.webp"))
  await page.locator(".ranked-candidate .idea-bookmark").first().click()
  cut = true
  const response = await page.goto(new URL("?route=jeju-olle", base).href)
  assert.equal(response.fromServiceWorker(), true)
  const dialog = page.getByRole("dialog")
  await dialog.getByText(/济州岛 · 火山/).first().waitFor()
  await dialog.locator(".stop-map img").evaluate(image => image.decode())
  await button("按天规划", dialog).click()
  await dialog.locator('input[type="date"]').fill("2028-02-28")
  await dialog.getByRole("link", { name: "下载日历" }).waitFor()
  await button("行程明信片", dialog).click()
  await dialog.locator(".print-view img").evaluate(image => image.decode())
  await page.keyboard.press("Escape")
  await page.locator(".real-china-map canvas").first().waitFor()
  await page.locator(".atlas-relief").evaluate(image => image.decode())
  await button("导出足迹图").click()
  await button("省域纪念图").click()
  await dialog.getByRole("img", { name: /点亮纪念图/ }).evaluate(image => image.decode())
  await page.keyboard.press("Escape")
  await page.locator(".saved-trigger").filter({ hasText: "1" }).waitFor()
  await button("地图", page.locator(".library-mode")).click()
  for (const [label,area] of [["国内深度","asia"], ["周边国家","earth"], ["全球体验","earth"], ["长三角玩法","delta"]]) {
    await page.getByRole("tab", { name: new RegExp(label) }).click()
    await page.locator('.library-raster img[src="/terrain/' + area + '.webp"]').evaluate(img => img.decode())
    await page.locator(".places-pin").first().waitFor()
  }
  await button("列表", page.locator(".library-mode")).click()
  assert.equal(await page.evaluate(async () => {
    try { await fetch("/china.json?unlisted=1"); return false }
    catch { return true }
  }), true)
  assert.deepEqual(await list(), saved)
  await page.screenshot({ path: out + "/offline.png" })
  cut = false
  await button("移除离线包").click()
  await button("下载离线包").waitFor()
  assert.deepEqual(await list(), [])
  assert.equal(await page.evaluate(() => !!localStorage.getItem("travel:notebook:v1:demo")), true)
  // Re-register without reloading the page controlled by the old worker.
  await button("下载离线包").click()
  await page.locator(".offline-pack [role=status]").filter({ hasText: /本机已就绪|离线包未就绪/ }).waitFor()
  assert.match(await page.locator(".offline-pack [role=status]").textContent(), /本机已就绪/)
  assert.deepEqual(await list(), saved)
  cut = true
  const restored = await page.reload()
  assert.equal(restored.fromServiceWorker(), true)
  await page.locator(".real-china-map canvas").first().waitFor()
  await page.locator(".atlas-relief").evaluate(image => image.decode())
  await button("移除离线包").waitFor()
  cut = false
  await button("移除离线包").click()
  await button("下载离线包").waitFor()
  assert.deepEqual(await list(), [])
  await page.reload()
  await page.locator(".saved-trigger").filter({ hasText: "1" }).waitFor()
  assert.equal(await page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration("/"))), false)
  assert.deepEqual(errors, [])
  await writeFile(out + "/files.json", JSON.stringify(saved, null, 2))
  console.log("PASS", engine, paths.length, "public assets, offline route, calendar, postcard, homepage, removal, reinstall")
} catch (error) {
  await page.screenshot({ path: out + "/failure.png" }).catch(() => {})
  console.log("State:", await page.locator(".offline-pack").textContent({ timeout: 500 }).catch(() => "not mounted"), errors)
  throw error
} finally {
  await browser.close()
  origin.close()
  origin.closeAllConnections()
}
