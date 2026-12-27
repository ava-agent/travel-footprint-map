import assert from "node:assert/strict"
import { mkdir, readFile } from "node:fs/promises"
import { chromium, firefox, webkit } from "playwright"
import sharp from "sharp"
import ICAL from "ical.js"
import axe from "axe-core"

const base = process.env.VERIFY_URL ?? "http://127.0.0.1:5187/"
const engine = process.env.VERIFY_BROWSER ?? "chromium"
const out = process.env.VERIFY_OUTPUT ?? "output/playwright/editions-" + engine
const sizes = [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 700]]
const viewports = sizes.filter(([width]) => !process.env.VERIFY_WIDTH || process.env.VERIFY_WIDTH.split(",").includes(String(width)))
assert.ok(viewports.length)
await mkdir(out, { recursive: true })

const browser = await ({ chromium, firefox, webkit })[engine].launch()
const button = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" })
const click = (root, name) => button(root, name).click()
const dialog = page => page.getByRole("dialog")
const waitText = (root, text) => root.filter({ hasText: text }).first().waitFor()
const errors = []
async function checkSize(page, label) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement
    return [
      ...(doc.scrollWidth - doc.clientWidth > 1 ? ["body"] : []),
      ...[...document.querySelectorAll(".map-layer-switch,.map-panel-head,.map-legend,.map-search,.plan-mode,.trip-planner,.planner-tools,.plan-length,.itinerary-view,.trip-planner .trip-action,.plan-body,.dialog-content,.candidate-filters,.rank-actions,.comparison table,.export-panel")].filter(node => {
        const box = node.getBoundingClientRect()
        return box.width && (node.clientWidth + 2 < node.scrollWidth || box.right > innerWidth + 1 || box.left < -1)
      }).map(node => [node.className, node.clientWidth, node.scrollWidth]),
    ]
  })
  assert.deepEqual(overflow, [], label + " overflow " + JSON.stringify(overflow))
}
async function download(page, root) {
  await root.waitFor()
  const [file] = await Promise.all([page.waitForEvent("download"), root.click()])
  return { bytes: await readFile(await file.path()), name: file.suggestedFilename(), file }
}

async function inspectA11y(page, label) {
  if (engine !== "chromium" || ![1440, 390].includes(page.viewportSize().width)) return
  await page.evaluate(axe.source)
  const issues = await page.evaluate(async () => {
    const scan = await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa"] } })
    return scan.violations.map(issue => [issue.id, issue.nodes.slice(0, 3).map(item => item.target)])
  })
  if (issues.length) errors.push([label, issues])
}

async function exercise(width, height) {
  const context = await browser.newContext({
    viewport: { width, height }, locale: "zh-CN", timezoneId: width < 500 ? "America/Los_Angeles" : "Asia/Shanghai",
    deviceScaleFactor: width === 390 ? 2 : 1, reducedMotion: "reduce", hasTouch: width < 800,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  const requests = []
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 140)) })
  page.on("request", req => { if (req.url().startsWith("http")) requests.push([req.method(), req.url()]) })
  const snap = async label => {
    await page.screenshot({ path: out + "/" + width + "-" + label + ".png", animations: "disabled" })
    await checkSize(page, label)
  }
  const map = page.locator(".real-china-map canvas").first()
  const details = dialog(page)
  const provinceFile = async (name) => {
    await click(page,"导出足迹图")
    await click(details,"省域纪念图")
    await details.locator("img").evaluate(image => image.decode())
    await details.getByRole("img", { name: /只显示省级行政区/ }).waitFor()
    if (name) await snap(name)
    const file = await download(page, details.getByRole("link", { name:"下载 PNG" }))
    assert.equal(file.name, "travel-provinces.png")
    const meta = await sharp(file.bytes).metadata()
    assert.deepEqual([meta.format,meta.width,meta.height],["png",1120,1460])
    if (name && width === 1440) await file.file.saveAs(out + "/" + name + ".png")
    await page.keyboard.press("Escape")
    await details.waitFor({state:"hidden"})
    return file.bytes
  }
  try {
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 30000 })
    await map.waitFor({ timeout: 30000 })
    await page.locator(".atlas-relief").evaluate(el => el.decode())
    await page.locator(".region-photo img").evaluateAll(images => Promise.all(images.map(im => im.decode())))
    await snap("overview")
    await click(page, "点亮")
    await waitText(page.locator(".map-caption-grid"), "32 / 34")
    assert.equal(await page.locator(".region-list .region-pill").count(), 34)
    await snap("lit")
    await inspectA11y(page, "coverage")
    const initialStorage = await page.evaluate(() => JSON.stringify(localStorage))
    await click(page, "添加足迹")
    await details.getByLabel("查找城市或地区").fill("重庆")
    await click(details,"取消")
    await details.waitFor({state:"hidden"})
    await waitText(page.locator(".map-caption-grid"), "32 / 34")
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), initialStorage)
    await provinceFile("provinces")
    const point = await map.evaluate(canvas => {
      const { width: w, height: h } = canvas
      const rgba = canvas.getContext("2d").getImageData(0, 0, w, h).data
      const isYunnan = i => rgba[i] === 18 && rgba[i+1] === 86 && rgba[i+2] === 80 && rgba[i+3] === 255
      // Find a solid patch inside the fill, not the first pixel of a jagged border.
      let best = 0, center
      for (let i = 0; i < rgba.length; i+=4) {
        if (!isYunnan(i)) continue
        let radius = 0
        while ([1,-1,w,-w,1+w,1-w,w-1,-w-1].every(offset => isYunnan(i + 4 * offset * radius))) radius++
        if (radius > best) {
          best = radius
          center = { x: (i/4 % w) * canvas.clientWidth/w, y: Math.floor(i/4/w) * canvas.clientHeight/h }
        }
      }
      return center
    })
    assert.ok(point, "province fill not found")
    if (width === 768) {
      // Simulate a slow handler without changing the physical duration of the touch.
      await map.evaluate(canvas => canvas.addEventListener("touchend", () => {
        const deadline = performance.now() + 340
        while (performance.now() < deadline) { /* hold this one dispatch */ }
      }, { once: true, capture: true }))
    }
    if (width < 800) await map.tap({ position: point })
    else await map.click({ position: point })
    await waitText(page.locator(".map-panel-head"), "云南省")
    assert.equal(await page.locator(".city-row").count(), 7)
    await snap("yunnan")
    await click(page, "全部区域")
    await click(page, "地形")
    await page.locator(".region-photo").first().waitFor()
    await click(page.locator(".next-stop"), "查看行程")
    await details.waitFor()
    await click(details, "按天规划")
    await details.locator("figure img").evaluate(img => img.decode())
    await snap("days")
    const date = details.getByLabel("出发日期")
    assert.equal(await date.inputValue(), "")
    assert.equal(await button(details, "下载日历").isDisabled(), true)
    await click(details, "5 天")
    await date.fill("2028-02-28")
    await waitText(details.locator(".itinerary-view"), "2028.03.03")
    assert.equal(await details.locator("time").nth(1).getAttribute("datetime"), "2028-02-29")
    await click(details, "路线总览")
    await click(details, "按天规划")
    assert.equal(await date.inputValue(), "2028-02-28")
    await details.getByRole("link", { name: "下载日历" }).waitFor()
    assert.equal(await details.getByText("下载日历", { exact: true }).count(), 1)
    await snap("dated")
    await inspectA11y(page, "itinerary")
    const cal = await download(page, details.getByRole("link", { name:"下载日历" }))
    assert.ok(cal.name.endsWith(".ics"))
    const events = new ICAL.Component(ICAL.parse(cal.bytes.toString())).getAllSubcomponents("vevent")
    assert.equal(events.length, 5)
    assert.equal(new ICAL.Event(events[4]).endDate.toString(), "2028-03-04")
    const text = await download(page, button(details, "下载文本"))
    assert.match(text.bytes.toString(), /第 5 天/)
    assert.doesNotMatch(text.bytes.toString(), /2028|placeId|visitedAt/)
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify([localStorage,sessionStorage,location.href])), /2028-02-28/)
    await click(details, "行程明信片")
    await details.locator(".print-view img").evaluate(img => img.decode())
    await details.locator(".print-view a:focus").waitFor()
    assert.ok(await details.locator(".print-view a").evaluate(node => {
      const bounds = node.getBoundingClientRect()
      const frame = node.closest(".dialog-content").getBoundingClientRect()
      return bounds.top >= frame.top - 1 && bounds.bottom <= frame.bottom + 1
    }))
    await snap("postcard")
    const fitsFrame = () => details.locator(".postcard-frame").evaluate(node =>
      node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1 &&
      node.querySelector("img").getBoundingClientRect().height > node.clientHeight / 2)
    assert.ok(await fitsFrame(), "full postcard requires scrolling")
    await click(details, "放大明信片")
    assert.equal(await fitsFrame(), false)
    await click(details, "查看全图")
    assert.ok(await fitsFrame())
    await inspectA11y(page, "postcard")
    const card = await download(page, details.getByRole("link", { name:"下载明信片" }))
    const info = await sharp(card.bytes).metadata()
    assert.equal(info.width, 1080)
    assert.ok(info.height >= 1450)
    if (width === 1440) await card.file.saveAs(out + "/shanxi-postcard.png")
    await click(details, "返回日程")
    await details.locator(".planner-tools button:focus").waitFor()
    assert.equal(await date.inputValue(), "2028-02-28")
    assert.equal(await details.locator(".itinerary-view li").count(),5)
    await page.keyboard.press("Escape")
    await details.waitFor({ state: "hidden" })
    await click(page.locator(".next-stop"), "查看行程")
    await click(details, "按天规划")
    assert.equal(await date.inputValue(), "")
    await page.keyboard.press("Escape")
    await details.waitFor({ state:"hidden" })
    await click(page, "添加足迹")
    async function save(place, quarter) {
      await details.getByLabel("查找城市或地区").fill(place)
      await click(details, new RegExp("^" + place))
      await details.getByLabel("年份").selectOption(quarter.slice(0,4))
      await details.getByLabel("季度").selectOption(quarter)
      await click(details, "保存足迹")
      await details.waitFor({ state: "hidden" })
    }
    await save("杭州市","2024-Q2")
    await click(page, "点亮")
    await waitText(page.locator(".map-caption-grid"),"1 / 34")
    await click(page.locator(".region-list"), /^山西省/)
    await click(page, "记录山西省足迹")
    assert.equal(await details.getByLabel("查找城市或地区").inputValue(), "山西省")
    await save("太原市","2023-Q1")
    await click(page,"全部区域")
    await waitText(page.locator(".map-caption-grid"),"2 / 34")
    const year = page.getByLabel("查看足迹年份")
    await year.selectOption("2024")
    await waitText(page.locator(".map-caption-grid"),"1 / 34")
    await click(page, "简图")
    await waitText(page.locator(".region-panel"),"浙江省")
    assert.equal(await page.locator(".region-list button").count(), 1)
    const firstPrint = width === 1440 ? await provinceFile("one-province") : null
    await year.selectOption("2023")
    await waitText(page.locator(".region-panel"),"山西省")
    await snap("year")
    if (firstPrint) {
      const secondPrint = await provinceFile()
      assert.ok(!firstPrint.equals(secondPrint), "Different provinces must not be identical")
      await click(page, "添加足迹")
      await save("宁波市", "2022-Q1")
      await year.selectOption("2022")
      const sameProvince = await provinceFile()
      assert.ok(firstPrint.equals(sameProvince), "A province-only print exposed a city or a time")
    }
    await year.selectOption("")
    assert.equal(await page.locator(".region-list button").count(), 2)
    await click(page, "添加足迹")
    await save("杭州市", "2021-Q3")
    await year.selectOption("2024")
    const recap = page.locator(".visit-recap")
    await waitText(recap, "初访 0 城 · 重访 1 条")
    await recap.locator("summary").click()
    await waitText(recap, "2024 年第 2 季度")
    await snap("recap")
    await click(recap, /杭州市.*重访/)
    await waitText(page.locator(".map-caption-grid"), "杭州市")
    await page.locator(".map-breadcrumb:focus").waitFor()
    await click(page,"全部区域")
    await year.selectOption("")
    const quarters = page.getByLabel("包含到访季度")
    await quarters.uncheck()
    await page.locator(".export-details summary").click()
    const preview = await page.locator(".export-preview").textContent()
    const undated = await download(page, button(page,"下载脱敏 JSON"))
    const file = JSON.parse(undated.bytes.toString())
    assert.deepEqual(file, {...JSON.parse(preview), exportedAt:file.exportedAt})
    assert.equal(undated.bytes.toString(), await page.locator(".export-preview").textContent())
    assert.doesNotMatch(preview, /"visitedAt"|20\d\d-Q|visit-|"(placeId|coordinates)"/)
    assert.equal(JSON.parse(preview).footprints.filter(p => p.label === "杭州市").length, 1)
    await quarters.check()
    const full = await page.locator(".export-preview").textContent()
    assert.match(full, /2021-Q3/)
    await page.locator(".export-details summary").click()
    const compare = page.locator(".comparison")
    await compare.locator("summary").click()
    await compare.locator("select").first().selectOption("shanxi-architecture")
    assert.equal(await compare.locator("tbody tr").filter({hasText:"同省"}).count(), 1)
    await compare.locator(".comparison-lead").waitFor()
    await compare.locator("summary").click()
    const candidates = page.locator(".ranked-candidate")
    const limit = page.getByLabel("假期上限")
    await limit.selectOption("5")
    assert.equal(await candidates.count(), 3)
    await page.locator(".candidate-filters").evaluate(el => el.scrollIntoView({block:"center"}))
    await page.locator('.nav-links [href="#workbench"][aria-current="location"]').waitFor()
    await snap("filtered")
    await click(candidates.first(), "5 天行程")
    await details.locator(".itinerary-view").waitFor()
    assert.equal(await details.locator(".itinerary-view li").count(),5)
    await page.keyboard.press("Escape")
    await details.waitFor({state:"hidden"})
    await page.getByLabel("候选状态").selectOption("visited")
    assert.equal(await candidates.count(),0)
    await click(page,"查看全部路线")
    assert.equal(await candidates.count(),6)
    assert.equal(await page.locator(".export-preview").textContent(), full)
    await inspectA11y(page, "ranking")
    await click(page,/^切换档案：/)
    await click(details,"示例足迹")
    await details.waitFor({state:"hidden"})
    assert.equal(await year.count(),0)
    await page.locator("#workbench").evaluate(el => el.scrollIntoView())
    await page.locator('.nav-links [href="#workbench"][aria-current="location"]').waitFor()
    await snap("workbench")
    await page.locator(".route-brief-details summary").click()
    await page.locator(".route-brief-details .route-sources").waitFor()
    await checkSize(page, "route summary")
    await page.goto(new URL("?route=uzbekistan-silk-road",base).href)
    await click(details,"按天规划")
    await click(details,"12 天")
    assert.equal(await details.locator(".itinerary-view li").count(), 12)
    await snap("long")
    await click(details,"行程明信片")
    await details.locator(".print-view img").evaluate(img => img.decode())
    assert.ok(await fitsFrame(), "12-day print overflows")
    const long = await download(page, details.getByRole("link", { name:"下载明信片" }))
    if (width === 1440) await long.file.saveAs(out + "/silk-road-postcard.png")
    assert.ok((await sharp(long.bytes).metadata()).height > info.height)
    assert.deepEqual(requests.filter(([method,url]) => method !== "GET" ||
      !url.startsWith(new URL(base).origin + "/") || /2028-02-28|2024-Q2|2023-Q1/.test(url)), [])
    console.log("PASS", engine, width, "coverage, years, filters, privacy, 5/12 days, private calendar, postcard, downloads")
  } catch (error) {
    await page.screenshot({ path: out + "/" + width + "-failure.png" }).catch(() => {})
    throw error
  } finally { await context.close() }
}

try {
  for (const [width,height] of viewports) await exercise(width, height)
  assert.deepEqual(errors, [])
} finally { await browser.close() }
