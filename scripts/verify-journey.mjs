import assert from "node:assert/strict"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import axe from "axe-core"
import { chromium, firefox, webkit } from "playwright"

const base = process.env.VERIFY_URL || "http://127.0.0.1:8793/"
const engine = process.env.VERIFY_BROWSER || "chromium"
const out = process.env.VERIFY_OUTPUT || "output/playwright/journey-" + engine
const widths = process.env.VERIFY_WIDTH ? process.env.VERIFY_WIDTH.split(",").map(Number) : [1440, 390, 320]
const button = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" })
const click = (root, name) => button(root, name).click()
const snap = (page, label) => page.screenshot({ path: out + "/" + page.viewportSize().width + "-" + label + ".png", animations: "disabled" })
const close = async page => {
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "hidden" })
}
const errors = []
const results = []
const audits = []
await mkdir(out, { recursive: true })
const browser = await ({ chromium, webkit, firefox })[engine].launch()
async function audit(page, label) {
  if (engine !== "chromium" || page.viewportSize().width === 320) return
  if (!(await page.evaluate(() => !!window.axe))) await page.evaluate(axe.source)
  const scan = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"] } })
    return { passes: r.passes.length, violations: r.violations.map(row => ({
      id: row.id, nodes: row.nodes.slice(0,3).map(node => [node.target, node.failureSummary]),
    })) }
  })
  audits.push({ width: page.viewportSize().width, label, ...scan })
  if (scan.violations.length) errors.push([label, scan.violations])
}
async function checkSize(page, label) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement
    const targets = document.querySelectorAll(".dialog-content, .plan-body, .planner-wrap, .notebook-actions, .next-stop, .ranked-candidate, .saved-list, .route-directory, .region-photo")
    return [doc.scrollWidth - doc.clientWidth, ...Array.from(targets).filter(el =>
      el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > doc.clientWidth + 1
    ).map(el => el.className)]
  })
  assert.deepEqual(overflow, [0], label + " overflow: " + JSON.stringify(overflow))
}
async function readDownload(page, el) {
  const [download] = await Promise.all([page.waitForEvent("download"), el.click()])
  return readFile(await download.path(), "utf8")
}
async function mapStats(page) {
  return page.locator(".real-china-map canvas").first().evaluate(async canvas => {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    const data = canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data
    let light = 0, solid = 0, mark
    for (let i=0; i<data.length; i+=4) {
      if (data[i+3] > 10 && data[i+3] < 100) light++
      if (data[i+3] === 255) solid++
      if (!mark && Math.abs(data[i]-178)<8 && Math.abs(data[i+1]-60)<8 && Math.abs(data[i+2]-33)<8 && data[i+3]===255) {
        mark = { x: (i / 4 % canvas.width + 0.5) * canvas.clientWidth / canvas.width,
          y: (Math.floor(i / 4 / canvas.width) + 1.5) * canvas.clientHeight / canvas.height }
      }
    }
    return { light, solid, mark }
  })
}
async function checkProjection(page) {
  const cover = await page.locator(".atlas-relief").evaluate(async image => {
    await image.decode()
    const box = image.getBoundingClientRect()
    const parent = image.closest(".map-panel").getBoundingClientRect()
    return { width: image.naturalWidth, height: image.naturalHeight, covered: box.top <= parent.top + 1 &&
      box.bottom >= parent.bottom - 1 && box.left <= parent.left + 1 && box.right >= parent.right - 1 }
  })
  assert.deepEqual(cover, { width: 3220, height: 2080, covered: true })
}
async function checkRoute(page, i) {
  const item = page.locator(".ranked-candidate").nth(i)
  const title = await item.locator("h3").innerText()
  await click(item, "查看行程")
  const dialog = page.getByRole("dialog")
  assert.equal(await dialog.locator(".dialog-title").textContent(), title)
  await dialog.locator(".dialog-header img").evaluate(image => image.decode())
  await dialog.locator(".stop-map img").evaluate(image => image.decode())
  const markers = dialog.locator(".stop-map button")
  assert.equal(await markers.count(), 3)
  assert.equal(await dialog.locator(".plan-day li").count(), 4)
  for (let j = 0; j < 3; j++) {
    const stop = markers.nth(j)
    const name = (await stop.getAttribute("aria-label")).split("：")[1]
    await stop.click()
    assert.equal(await stop.getAttribute("aria-pressed"), "true")
    assert.equal(await dialog.locator(".stop-info b").textContent(), name)
    assert.equal(await dialog.locator(".plan-day button[aria-pressed=true]").count(), 1)
  }
  await dialog.locator(".plan-day button").first().click()
  assert.equal(await markers.first().getAttribute("aria-pressed"), "true")
  assert.equal(await dialog.getByRole("checkbox", { checked: true }).count(), 0)
  await dialog.getByRole("checkbox").nth(i % 4).check()
  assert.match(await dialog.locator(".plan-check h3").innerText(), /1 \/ 4/)
  await checkSize(page, title)
  if (i === 0) {
    const content = await readDownload(page, button(dialog, "下载出行清单"))
    assert.equal(content.match(/\[x\]/g).length, 1)
    assert.equal(content.match(/\[ \]/g).length, 3)
    assert.doesNotMatch(content, /user_id|private|location|档案|季度/)
    await dialog.locator(".idea-bookmark").click()
    await click(dialog, "复制路线链接")
    const url = await dialog.getByLabel("公开路线链接").inputValue()
    assert.equal(url, new URL("?route=shanxi-architecture", base).href)
    await audit(page, "route")
  }
  await close(page)
  return title
}
async function run(width) {
  const height = ({1440:900, 1024:768, 768:1024, 390:844, 320:700})[width] || 800
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", locale: "zh-CN" })
  // Exercise the fallback when clipboard permission is unavailable, including a private query that must not leak.
  await context.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }))
  const page = await context.newPage()
  page.setDefaultTimeout(13000)
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()) })
  const foreign = []
  page.on("request", r => {
    if (/^https?:/.test(r.url()) && (r.method() !== "GET" || new URL(r.url()).origin !== new URL(base).origin)) foreign.push(r.url())
  })
  const modal = page.getByRole("dialog")
  const top = () => page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  try {
    const started = performance.now()
    await page.goto(new URL("?secret=private", base).href, { waitUntil: "domcontentloaded", timeout: 30000 })
    await page.locator(".real-china-map canvas").first().waitFor({ timeout: 30000 })
    await page.locator(".atlas-relief").waitFor({ timeout: 30000 })
    const mapReadyMs = Math.round(performance.now() - started)
    await checkProjection(page)
    const initial = await mapStats(page)
    assert.ok(initial.light > 10000)
    await click(page, "简图")
    assert.ok(await page.locator(".atlas-relief").isHidden())
    const plain = await mapStats(page)
    assert.ok(plain.solid > initial.solid * 2)
    await click(page, "地形")
    await page.setViewportSize({ width: width + 10, height: height + 10 })
    await mapStats(page)
    await page.setViewportSize({ width, height })
    assert.ok((await mapStats(page)).light > 10000)
    await checkProjection(page)
    await checkSize(page, "home")
    await page.locator(".region-photo img").evaluateAll(images => Promise.all(images.map(i => i.decode())))
    await snap(page, "atlas")
    await audit(page, "home")
    await click(page, "点亮")
    await click(page, "导出足迹图")
    await modal.locator("img").evaluate(image => image.decode())
    const areas = await modal.locator("img").evaluate(img => {
      const canvas = document.createElement("canvas")
      canvas.width = canvas.height = 1120
      const ctx = canvas.getContext("2d")
      ctx.drawImage(img, 0, 0)
      const bytes = ctx.getImageData(0, 104, 1120, 940).data
      let dark = 0
      for (let i=0;i<bytes.length;i+=4) if (bytes[i] === 18 && bytes[i+1] === 86 && bytes[i+2] === 80) dark++
      return dark
    })
    assert.ok(areas > 5000)
    await snap(page, "coverage-export")
    await close(page)
    await click(page, "地形")
    await click(page, "候选路线")
    await page.locator(".atlas-relief").waitFor()
    await checkProjection(page)
    assert.equal(await page.locator(".route-directory button").count(), 6)
    assert.equal(await button(page, "导出足迹图").count(), 0)
    await page.locator(".route-directory img").evaluateAll(images => Promise.all(images.map(i => i.decode())))
    await top()
    await checkSize(page, "route atlas")
    await snap(page, "route-atlas")
    await audit(page, "route atlas")
    const query = page.getByRole("searchbox", { name:"搜索候选路线" })
    await query.fill("布哈拉")
    assert.equal(await page.locator(".route-directory button").count(), 1)
    const point = (await mapStats(page)).mark
    assert.ok(point, "Missing route pin outside China")
    await page.locator(".real-china-map canvas").first().click({ position: point })
    await modal.locator(".dialog-title").filter({ hasText: "乌兹别克斯坦" }).waitFor()
    await close(page)
    await query.fill("无匹配")
    await page.getByText(/没有匹配的路线/).waitFor()
    await click(page, "返回足迹")
    const titles = []
    for (let i=0;i<6;i++) titles.push(await checkRoute(page,i))
    assert.equal(new Set(titles).size,6)
    assert.equal(await page.locator(".saved-trigger b").innerText(), "1")
    await page.reload()
    await click(page.locator(".next-actions"),"查看行程")
    assert.equal(await modal.getByRole("checkbox", { checked:true }).count(), 1)
    await modal.locator(".stop-map img").evaluate(image => image.decode())
    await snap(page, "route-detail")
    await close(page)
    for (const tab of ["国内深度", "周边国家", "全球体验", "长三角玩法"]) {
      await page.getByRole("tab", { name: new RegExp(tab) }).click()
      await page.locator("#evidence-panel .idea-bookmark").first().click()
    }
    const delta = page.locator(".delta-filter")
    assert.equal(await page.locator(".delta-grid a[href^='https://']").count(),12)
    for (const slot of ["晚间","半日","一日以上"]) {
      await click(delta,slot)
      assert.equal(await page.locator(".delta-grid article").count(),4)
    }
    await delta.getByRole("checkbox").check()
    await click(page,"重置筛选")
    await delta.getByRole("checkbox").check()
    assert.equal(await page.locator(".delta-grid article").count(),4)
    await page.locator("#evidence").evaluate(node => node.scrollIntoView())
    await snap(page,"delta-filter")
    await checkSize(page,"delta-filter")
    await audit(page,"delta-filter")
    await delta.getByRole("checkbox").uncheck()
    await page.locator(".library-filter").click()
    await page.getByRole("searchbox", { name:"搜索目的地与玩法" }).fill("杨浦")
    assert.equal(await page.locator(".report-card").count(),1)
    await page.locator(".saved-trigger").click()
    assert.equal(await modal.locator(".saved-list li").count(),5)
    const text = await readDownload(page,button(modal,"下载收藏"))
    assert.match(text, /杨浦/)
    assert.match(text, /shyp\.gov\.cn/)
    assert.doesNotMatch(text,/private|季度|身份证|账号/)
    await snap(page, "saved")
    await audit(page,"saved")
    await click(modal, "查看行程")
    await page.locator(".route-dialog .dialog-title:focus").waitFor()
    await close(page)
    await page.locator(".saved-trigger:focus").waitFor()
    await click(page,/^切换档案：/)
    await click(modal,"新建本机档案")
    await modal.getByLabel("档案名称").fill("测试档案")
    await click(modal,"创建档案")
    await modal.waitFor({state:"hidden"})
    assert.equal(await page.locator(".saved-trigger b").innerText(), "0")
    await page.locator(".ranked-candidate .idea-bookmark").first().click()
    await click(page,/^切换档案：/)
    await click(modal,"删除档案")
    await click(modal,"确认删除档案")
    await modal.waitFor({state:"hidden"})
    assert.equal(await page.locator(".saved-trigger b").innerText(), "5")
    const keys = await page.evaluate(() => Object.keys(localStorage).filter(key => key.includes("notebook")))
    assert.deepEqual(keys, ["travel:notebook:v1:demo"])
    await page.goto(new URL("?route=__proto__",base).href)
    await page.locator(".saved-trigger").waitFor()
    // The map module fetches GeoJSON after load. Complete this navigation before starting another.
    await page.locator(".real-china-map canvas").first().waitFor()
    assert.equal(await modal.count(),0)
    await page.goto(new URL("?route=jeju-olle",base).href)
    await modal.locator(".dialog-title").filter({hasText:"济州岛"}).waitFor()
    await close(page)
    await page.locator(".real-china-map canvas").first().waitFor()
    assert.equal(new URL(page.url()).search, "")
    assert.deepEqual(foreign,[])
    results.push({width,height,mapReadyMs,routes:titles.length,stops:18,coveragePixels:areas,terrain:initial.light,plain:plain.solid})
    console.log("PASS",engine,width,"terrain, coverage, six routes, pins, notebook, downloads, public links")
  } catch(error) {
    await snap(page,"failure").catch(()=>{})
    throw error
  } finally {
    await context.close()
  }
}
try {
  for (const width of widths) await run(width)
  const missing = await browser.newPage()
  await missing.route("**/terrain/asia.webp", route => route.abort())
  await missing.route("**/media/terrain.webp", route => route.abort())
  await missing.goto(base)
  await missing.waitForFunction(() => document.querySelector(".map-layer-switch") && ![...document.querySelectorAll(".map-layer-switch button")].some(b => b.textContent.includes("地形")))
  assert.equal(await button(missing, "简图").getAttribute("aria-pressed"), "true")
  assert.ok((await mapStats(missing)).solid > 10000)
  await click(missing,"导出足迹图")
  await missing.getByRole("dialog").locator("img").evaluate(img => img.decode())
  await click(missing, "省域纪念图")
  await missing.getByRole("img", {name: /点亮纪念图/}).evaluate(img => img.decode())
  assert.ok(await missing.getByRole("link", {name:"下载 PNG"}).isVisible())
  console.log("PASS", engine, "terrain failure fallback")
  assert.deepEqual(errors,[])
} finally {
  await writeFile(out + "/results.json", JSON.stringify({results, audits, errors},null,2))
  await browser.close()
}
