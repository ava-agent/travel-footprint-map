import assert from "node:assert/strict"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { chromium, firefox, webkit } from "playwright"

const url = process.env.VERIFY_URL ?? "http://127.0.0.1:5187/"
const engine = process.env.VERIFY_BROWSER ?? "chromium"
const output = process.env.VERIFY_OUTPUT ?? ("output/playwright/atlas-" + engine)
const dimensions = [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 700]]
const engineType = { chromium, firefox, webkit }[engine]
const baseline = JSON.parse(await readFile(new URL("../public/china.json", import.meta.url), "utf8"))
await mkdir(output, { recursive: true })

async function pixelEvidence(canvas) {
  return canvas.evaluate(async (element) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const { width, height } = element
    const bytes = element.getContext("2d").getImageData(0, 0, width, height).data
    let visible = 0
    let firstNorthwest
    let moment = 0
    for (let i = 0; i < bytes.length; i += 4) {
      if (bytes[i + 3] > 0) {
        visible++
        moment += i
      }
      // Anti-aliasing and Canvas shadows change the exact RGB value at high DPI.
      if (!firstNorthwest && Math.abs(bytes[i] - 219) < 20 &&
        Math.abs(bytes[i + 1] - 85) < 16 && Math.abs(bytes[i + 2] - 72) < 16 && bytes[i + 3] === 255) {
        firstNorthwest = {
          x: ((i / 4) % width) * element.clientWidth / width,
          y: Math.floor(i / 4 / width) * element.clientHeight / height,
        }
      }
    }
    return { width, height, visible, moment, firstNorthwest }
  })
}

async function download(page) {
  const started = Date.now()
  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "下载脱敏 JSON" }).click()
  const result = await download
  assert.equal(result.suggestedFilename(), "travel-footprint-sanitized.json")
  const raw = await readFile(await result.path(), "utf8")
  const parsed = JSON.parse(raw)
  assert.ok(Date.parse(parsed.exportedAt) >= started - 100, "Export timestamp is stale")
  assert.ok(!/private-source@|13612345678|116\.4074/.test(raw), "Unexpected private value")
  const allowed = new Set(["id", "label", "province", "visitedAt", "status", "source"])
  assert.ok(parsed.footprints.every((item) => Object.keys(item).every((key) => allowed.has(key))))
  assert.ok(!/"(coordinates|rawAddress|sourceAccount|privateNote|placeId|question)"\s*:/.test(raw))
  return parsed
}

async function verifySnapshot(page, width) {
  await page.getByRole("button", { name: "导出足迹图" }).click()
  const dialog = page.getByRole("dialog")
  const image = dialog.locator("img")
  await image.waitFor()
  const result = await image.evaluate(async (img) => {
    await img.decode()
    const canvas = document.createElement("canvas")
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext("2d")
    ctx.drawImage(img, 0, 0)
    const pixels = ctx.getImageData(0, 104, canvas.width, 940).data
    let land = 0, marks = 0, sea = 0, vegetation = 0
    for (let pos = 0; pos < pixels.length; pos += 4) {
      if (pixels[pos] > 240 && pixels[pos+1] > 240 && pixels[pos+2] > 220) land++
      if (pixels[pos+2] - pixels[pos] > 40 && pixels[pos+1] > 160) sea++
      if (pixels[pos+1] - pixels[pos] > 10 && pixels[pos+1] > 140 && pixels[pos+2] < pixels[pos+1] - 9) vegetation++
      if (pixels[pos] - pixels[pos+1] > 100) marks++
    }
    return { land, marks, sea, vegetation, width: img.naturalWidth, height: img.naturalHeight }
  })
  if (await page.locator(".atlas-relief").isVisible()) {
    assert.ok(result.vegetation > 100_000 && result.sea > 200_000, "Exported terrain is missing or obscured")
  } else {
    assert.ok(result.land > 100_000, "Exported plain map missing land")
  }
  assert.ok(result.marks > 200, "Exported map missing points")
  assert.equal(result.width, 1120)
  assert.equal(result.height, 1120)
  await page.screenshot({ path: output + "/" + width + "-preview.png", animations: "disabled" })
  const pending = page.waitForEvent("download")
  await dialog.getByRole("link", { name: "下载 PNG" }).click()
  const file = await pending
  assert.equal(file.suggestedFilename(), "travel-footprint.png")
  const bytes = await readFile(await file.path())
  assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a")
  assert.equal(bytes.readUInt32BE(16), result.width)
  assert.equal(bytes.readUInt32BE(20), result.height)
  if (width === 1440) await file.saveAs(output + "/travel-footprint.png")
  await page.keyboard.press("Escape")
  await dialog.waitFor({ state: "hidden" })
}

async function verify(browser, width, height) {
  const context = await browser.newContext({
    viewport: { width, height }, reducedMotion: "reduce", hasTouch: width <= 768,
    deviceScaleFactor: width === 390 ? 2 : 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  const errors = []
  const requests = []
  const button = (name) => page.getByRole("button", { name, exact: true })
  const snap = (name) => page.screenshot({ path: output + "/" + width + "-" + name + ".png", animations: "disabled" })
  const align = async (selector) => page.locator(selector).evaluate((node) => {
    window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - document.querySelector(".topbar").offsetHeight - 12, behavior: "instant" })
  })
  const checkWidth = async (name) => {
    const diff = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    assert.ok(diff <= 1, name + ": overflow by " + diff + "px")
  }
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()) })
  await page.route("**/api/travel-advice", async (route) => {
    requests.push(route.request().postDataJSON())
    if (requests.length === 1) {
      await route.fulfill({ contentType: "text/event-stream", body: [
        'event: progress\ndata: {"stage":"connected"}\n\n',
        "event: result\ndata: " + JSON.stringify({
          ok: true, advice: {
            title: "测试路线", recommendation: "仅用于测试流式返回", confidence: "medium",
            whyNow: ["测试甲", "测试乙"], routeOutline: ["甲", "乙"], tradeoffs: ["丙"], checklist: ["丁", "戊"],
          }, meta: { generatedAt: new Date().toISOString(), model: "test", privacyBoundary: "sanitized-context-only" },
        }) + "\n\n",
      ].join("") })
    } else {
      await new Promise((resolve) => setTimeout(resolve, 600))
      await route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: false }) }).catch(() => {})
    }
  })
  try {
    const mapResponse = page.waitForResponse((response) => new URL(response.url()).pathname === "/china.json", { timeout: 20_000 })
    const response = await page.goto(url, { waitUntil: "domcontentloaded" })
    assert.equal(response.status(), 200)
    const actual = await mapResponse
    assert.equal(actual.status(), 200)
    assert.deepEqual(await actual.json(), baseline, "Unexpected geographic data")
    const canvas = page.locator(".real-china-map canvas").first()
    await canvas.waitFor({ state: "visible", timeout: 20_000 })
    // On a cold connection the plain, interactive layer renders before the DEM.
    // Compare like-for-like terrain frames for the exact reset assertion below.
    const terrain = page.locator(".atlas-relief")
    await terrain.waitFor({ state: "visible", timeout: 25_000 })
    await terrain.evaluate(img => img.decode())
    const initial = await pixelEvidence(canvas)
    assert.ok(initial.visible > initial.width * initial.height * 0.08)
    assert.ok(initial.firstNorthwest, "Missing northwestern mark")
    await checkWidth("map")
    await snap("home")
    await button("放大地图").click()
    await page.waitForFunction(() => !document.querySelector('[aria-label="缩小地图"]').disabled)
    const zoomed = await pixelEvidence(canvas)
    assert.ok(zoomed.visible > initial.visible * 1.15, "Zoom did not visibly enlarge the map")
    await page.locator(".real-china-map").press("ArrowRight")
    const panned = await pixelEvidence(canvas)
    assert.notEqual(panned.moment, zoomed.moment)
    await verifySnapshot(page, width)
    assert.equal((await pixelEvidence(canvas)).visible, panned.visible)
    await button("恢复视野").click()
    await page.waitForFunction(() => document.querySelector('[aria-label="缩小地图"]').disabled)
    const reset = await pixelEvidence(canvas)
    assert.equal(reset.visible, initial.visible)
    const position = { x: initial.firstNorthwest.x + 0.5, y: initial.firstNorthwest.y + 1 }
    if (width <= 768) await canvas.tap({ position })
    else await canvas.click({ position })
    await page.locator(".map-caption-grid").getByText("北疆/阿勒泰").waitFor()
    await button("全部区域").click()
    const counts = []
    for (let i = 0; i < 7; i++) {
      const item = page.locator(".region-list button").nth(i)
      const count = Number(await item.locator("b").textContent())
      await item.click()
      await page.getByText("真实省级底图 · " + count + " 个脱敏代表点", { exact: true }).waitFor()
      assert.equal(await page.locator(".city-row").count(), count)
      counts.push(count)
      if (i === 1) {
        await align("#footprint")
        await snap("delta")
      }
      await button("全部区域").click()
    }
    assert.deepEqual(counts, [11, 15, 19, 12, 9, 13, 11])
    const search = page.getByRole("searchbox", { name: "搜索足迹" })
    await search.fill("不存在的城市")
    await page.getByText(/没有匹配的足迹/).waitFor()
    await search.fill("乌镇")
    await search.press("Enter")
    await page.locator(".map-caption-grid").getByText("嘉兴/乌镇/西塘").waitFor()
    assert.ok(await page.locator(".region-list").evaluate((list) => {
      const active = list.querySelector('[aria-pressed="true"]')
      return active && active.offsetTop >= list.scrollTop &&
        active.offsetTop + active.offsetHeight <= list.scrollTop + list.clientHeight + 1
    }), "Selected city not visible in directory")
    await checkWidth("focused point")
    await button("全部区域").click()
    const first = page.locator(".ranked-candidate").first()
    const name = async () => first.locator("h3").innerText()
    const choice = async () => page.locator(".next-stop strong").innerText()
    assert.equal(await name(), await choice())
    assert.equal(await name(), "山西古建 · 黑神话线")
    assert.equal(await page.locator(".candidate-references a[href^='https:']").count(), 18)
    await page.locator(".comparison summary").click()
    await page.locator(".comparison select").last().selectOption("jeju-olle")
    assert.match(await page.locator(".comparison thead").innerText(), /济州岛/)
    await checkWidth("route comparison")
    await align(".comparison")
    await snap("compare")
    await button("重置工作台").click()
    assert.equal(await page.locator(".comparison[open]").count(), 0)
    assert.equal(await page.locator(".compare-choices button").count(), 0)
    await page.locator("input[type=range]").nth(0).press("End")
    await page.locator("input[type=range]").nth(1).press("Home")
    await page.locator("input[type=range]").nth(2).press("End")
    await button("不限").click()
    assert.equal(await name(), await choice())
    assert.equal(await name(), "滇西南 · 景迈山与翁丁")
    const demo = await download(page)
    assert.equal(demo.footprints.length, 90)
    assert.ok(demo.footprints.every((item) => !item.visitedAt))
    assert.equal(demo.recommendations[0].label, await name())
    assert.equal(demo.recommendations[0].score, Number(await first.locator("strong").innerText()))
    assert.equal(demo.preferences.freshness, 100)
    const localOnly = await page.locator(".local-route").count()
    if (localOnly) {
      assert.equal(await page.locator("#local-route-title").innerText(), await name())
      assert.equal(await page.locator(".route-sources a").count(), 3)
      await page.locator(".route-brief-details summary").click()
      await page.locator(".route-brief-details .route-columns").waitFor()
      await align(".local-route")
      await snap("brief")
      await checkWidth("local brief")
      const pending = page.waitForEvent("download")
      await button("下载出行清单").click()
      const file = await pending
      const content = await readFile(await file.path(), "utf8")
      assert(content.includes(await name()))
      assert.equal(content.match(/https:\/\//g).length, 3)
      assert.doesNotMatch(content, /placeId|user_id|visitedAt|footprint|私密|季度|档案/)
      assert.equal(requests.length, 0)
    } else {
      await button("本地方案").click()
      await page.getByText("本地方案 · 未发送数据").waitFor()
      assert.equal(requests.length, 0)
      await align(".ai-advisor")
      await snap("brief")
      await checkWidth("local brief")
      const question = page.getByLabel("补充限制")
      await question.fill("联系 13612345678")
      await button("生成简报").click()
      await page.locator(".ai-error").waitFor()
      assert.equal(requests.length, 0)
      await question.fill("不自驾")
      await button("生成简报").click()
      await page.locator(".ai-brief").getByText("测试路线").waitFor()
      assert.equal(requests[0].candidates.length, 1)
      assert.equal(requests[0].question, "不自驾")
      assert.doesNotMatch(JSON.stringify(requests[0]), /coordinates|visitedAt|privateNote|placeId|13612345678/)
      await question.fill("六天")
      await page.locator(".ai-stale-note").waitFor()
      await button("重新生成").click()
      await button("取消生成").click()
      await page.locator(".ai-loading-status").waitFor({ state: "hidden" })
    }
    await first.getByRole("button", { name: "已去" }).click()
    assert.notEqual(await choice(), demo.recommendations[0].label)
    await page.reload()
    await page.locator(".ranked-candidate.visited").waitFor()
    assert.equal(await name(), await choice())
    if (!localOnly) assert.equal(await page.getByLabel("补充限制").inputValue(), "")
    else assert.equal(await page.locator("#local-route-title").innerText(), await name())
    for (let i = 0; i < 5; i++) await first.getByRole("button", { name: "已去" }).click()
    assert.equal(await choice(), "所有候选均已去过")
    assert.equal(await page.locator(".ai-advisor, .local-route").count(), 0)
    await button("重置工作台").click()
    assert.equal(await name(), "山西古建 · 黑神话线")
    const evidence = page.getByLabel("搜索目的地与玩法")
    await evidence.fill("昆曲")
    await page.locator(".evidence-panel").getByText(/中张家巷/).first().waitFor()
    await evidence.fill("Olle")
    assert.equal(await page.locator(".evidence-panel .report-card").count(), 1)
    await evidence.fill("找不到的地方")
    await page.locator("#evidence .map-empty").waitFor()
    await button("清空目的地搜索").click()
    await page.getByRole("tab", { name: /国内深度/ }).press("End")
    assert.match(await page.locator('[role=tab][aria-selected=true]').innerText(), /长三角玩法/)
    assert.equal(await page.locator(".evidence-panel .report-card").count(), 12)
    await checkWidth("library")
    await align("#evidence")
    await snap("library")
    assert.deepEqual(errors, [])
    return { width, height, counts, visible: initial.visible, zoomed: zoomed.visible, requests: requests.length, errors }
  } catch (error) {
    await snap("failure").catch(() => {})
    console.error(width, errors)
    throw error
  } finally {
    await context.close()
  }
}

async function recovery(browser) {
  const page = await browser.newPage()
  page.setDefaultTimeout(10_000)
  try {
    // WebKit may issue separate preload and fetch requests before the user retries.
    let unavailable = true
    let recovered = false
    await page.route("**/china.json", async (route) => {
      if (unavailable) return route.fulfill({ json: { type: "FeatureCollection", features: [] } })
      recovered = true
      await route.continue()
    })
    await page.goto(url)
    await page.getByRole("button", { name: "重试" }).waitFor()
    if (await page.locator(".local-route").count()) {
      await page.getByRole("button", { name: "下载出行清单" }).waitFor()
      assert.equal(await page.locator(".local-route .route-sources a").count(), 3)
    } else {
      await page.getByRole("button", { name: "本地方案" }).click()
      await page.locator(".ai-brief").waitFor()
    }
    unavailable = false
    await page.getByRole("button", { name: "重试" }).click()
    await page.locator(".real-china-map canvas").first().waitFor()
    assert.ok(recovered)
  } finally {
    await page.close()
  }
}

const browser = await engineType.launch()
try {
  const results = []
  for (const [w, h] of dimensions) {
    if (process.env.VERIFY_WIDTH && !process.env.VERIFY_WIDTH.split(",").includes(String(w))) continue
    const record = await verify(browser, w, h)
    results.push(record)
    console.log("PASS", engine, w, h, record.visible, record.zoomed)
  }
  assert.ok(results.length)
  await recovery(browser)
  console.log("PASS map recovery")
  await writeFile(output + "/results.json", JSON.stringify({ url, engine, results, recovery: true }, null, 2))
} finally {
  await browser.close()
}
