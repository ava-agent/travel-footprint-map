import assert from "node:assert/strict"
import { mkdir, readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { chromium, firefox, webkit } from "playwright"

const url = new URL(process.env.VERIFY_URL || "http://127.0.0.1:8798/")
const engine = process.env.VERIFY_BROWSER || "chromium"
const out = process.env.VERIFY_OUTPUT || "output/transfer-" + engine
const failures = []
const click = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" }).click()
const modal = page => page.getByRole("dialog")
async function openTransfer(page) {
  await click(page, /^切换档案：/)
  await click(modal(page), "备份与恢复")
  await modal(page).locator(".profile-transfer").waitFor()
}
async function readBackup(page) {
  const download = page.waitForEvent("download")
  await click(modal(page), "下载私用备份")
  const result = await download
  assert.equal(result.suggestedFilename(), "travel-footprint-private.json")
  return readFile(await result.path())
}
const browser = await ({ chromium, firefox, webkit })[engine].launch()
await mkdir(out, { recursive: true })
async function open(width) {
  const page = await browser.newPage({ viewport: { width, height: width === 320 ? 640 : 900 },
    locale: "zh-CN", reducedMotion: "reduce", hasTouch: width < 800 })
  page.on("pageerror", error => failures.push(error.message))
  page.on("request", req => {
    const target = new URL(req.url())
    if (target.protocol === "blob:" || target.protocol === "data:") return
    if (target.origin !== url.origin || req.method() !== "GET" || target.search || target.pathname.startsWith("/api"))
      failures.push([req.method(), target.origin, target.pathname])
  })
  await page.goto(url.href)
  await page.locator(".real-china-map canvas").first().waitFor()
  return page
}
let page
try {
  page = await open(1200)
  await click(page, /^切换档案：/)
  await click(modal(page), "新建本机档案")
  await modal(page).getByLabel("档案名称").fill("不应出现在文件中的名字")
  await click(modal(page), "创建档案")
  await click(page, "添加足迹")
  await modal(page).getByLabel("查找城市或地区").fill("太原")
  await click(modal(page), /^太原/)
  await modal(page).getByLabel("年份").selectOption("2023")
  await modal(page).getByLabel("季度").selectOption("2023-Q2")
  await click(modal(page), "保存足迹")
  const slider = page.locator("input[type=range]").first()
  await slider.press("Home")
  await click(page.locator(".ranked-candidate").first(), "查看行程")
  await modal(page).locator(".idea-bookmark").click()
  await modal(page).getByRole("checkbox").first().check()
  await page.keyboard.press("Escape")
  await click(page.locator(".ranked-candidate").first(), "已去")
  await openTransfer(page)
  const bytes = await readBackup(page)
  const data = JSON.parse(bytes)
  assert.deepEqual(data.workspace.visits, [{ placeId:"140100", quarter:"2023-Q2" }])
  assert.equal(data.workspace.filters.freshness, 0)
  assert.equal(Object.values(data.workspace.statuses).filter(s => s === "visited").length, 1)
  assert.equal(data.notebook.checked.length, 1)
  assert.equal(data.notebook.saved.length, 1)
  assert.doesNotMatch(String(bytes), /不应出现在文件中的名字|coordinates|local-|user_id|email|password/)
  await page.close()

  page = await open(320)
  await openTransfer(page)
  const form = modal(page)
  const files = form.locator("input[type=file]")
  const upload = buffer => files.setInputFiles({ name: "travel-footprint-private.json", mimeType: "application/json", buffer })
  await upload(Buffer.from('{"footprints":[]}'))
  await form.getByRole("alert").filter({ hasText: "脱敏 JSON" }).waitFor()
  await upload(Buffer.alloc(1024 * 1024 + 1))
  await form.getByRole("alert").filter({ hasText: "1 MB" }).waitFor()
  await upload(bytes)
  await form.locator(".transfer-preview").waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem("travel-footprint-profiles-v1")), null)
  await form.getByLabel("新档案名称").fill("我的足迹")
  await click(form, "恢复为新档案")
  await form.getByRole("alert").filter({ hasText: "重名" }).waitFor()
  await form.getByLabel("新档案名称").fill("周末手记")
  await form.getByRole("alert").waitFor({ state: "hidden" })
  assert.ok(await form.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await page.screenshot({ path: out + "/restore.png" })
  if (engine === "chromium") {
    await page.addScriptTag({ path: createRequire(import.meta.url).resolve("axe-core/axe.min.js") })
    const issues = await form.evaluate(async el => (await window.axe.run(el, {
      runOnly: {type: "tag", values: ["wcag2a","wcag2aa","wcag21aa","wcag22aa"]},
    })).violations.map(v => [v.id, v.nodes.map(n => n.target)]))
    assert.deepEqual(issues, [])
  }
  await click(form, "恢复为新档案")
  await page.locator("#map-title").filter({ hasText: "周末手记" }).waitFor()
  await page.reload()
  await page.locator(".saved-trigger").filter({hasText:"1"}).waitFor()
  assert.equal(await page.locator(".ranked-candidate.visited").count(), 1)
  assert.equal(await page.locator("input[type=range]").first().inputValue(), "0")
  await openTransfer(page)
  assert.deepEqual(await readBackup(page), bytes)
  await click(form, "返回")
  await click(form, "我的足迹")
  await page.locator(".saved-trigger").filter({ hasText:"0" }).waitFor()
  assert.equal(await page.locator(".ranked-candidate.visited").count(), 0)
  await page.locator("input[type=range]").first().press("End")
  await click(page, /^切换档案：/)
  await click(form, "周末手记")
  await openTransfer(page)
  assert.deepEqual(await readBackup(page), bytes)
  assert.deepEqual(failures, [])
  console.log("PASS", engine, "private file round-trip, preview, duplicate, size, profiles, offline privacy")
} catch (error) {
  await page?.screenshot({ path: out + "/failure.png" }).catch(() => {})
  throw error
} finally { await browser.close() }
