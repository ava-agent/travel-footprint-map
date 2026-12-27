import assert from "node:assert/strict"
import { mkdir, readFile } from "node:fs/promises"
import { chromium } from "playwright"

const base = process.env.VERIFY_URL ?? "http://127.0.0.1:5187/"
const out = process.env.VERIFY_OUTPUT ?? "output/verified-workspace"
const browser = await chromium.launch()
await mkdir(out, { recursive: true })
const errors = []
const button = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" })
const dialog = page => page.getByRole("dialog")
const click = async (root, name) => button(root, name).click()
const expectText = async (locator, text) => locator.filter({ hasText: text }).first().waitFor()
const snap = (page, name) => page.screenshot({ path: out + "/" + name + ".png", animations: "disabled" })

async function openPage(context) {
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()) })
  await page.goto(base, { waitUntil: "domcontentloaded" })
  await page.locator("canvas").first().waitFor()
  return page
}

async function checkFit(page) {
  const overflow = await page.evaluate(() => {
    const html = document.documentElement
    const bad = Array.from(document.querySelectorAll(".trip-actions button, .trip-title h2, .trip-dialog, .map-panel, .next-stop, .candidate-status-control, .trip-sync, .quarter-select"))
      .filter(el => el.getBoundingClientRect().right > html.clientWidth + 1 || el.scrollWidth > el.clientWidth + 1)
      .map(el => el.className)
    return { width: html.scrollWidth - html.clientWidth, bad }
  })
  assert.deepEqual(overflow, { width: 0, bad: [] })
}

async function mapPixels(page) {
  return page.locator("canvas").first().evaluate(canvas => {
    const ctx = canvas.getContext("2d")
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    const colors = new Set()
    let marks = 0
    for (let i = 0; i < pixels.length; i += 16) {
      if (!pixels[i + 3]) continue
      colors.add(pixels[i] * 256 * 256 + pixels[i + 1] * 256 + pixels[i + 2])
      if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) - Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 70) marks++
    }
    return { width: canvas.width, height: canvas.height, colors: colors.size, marks }
  })
}

async function choose(page, city, quarter = "2024-Q2") {
  const form = dialog(page)
  await form.getByLabel("查找城市或地区").fill(city)
  await click(form, new RegExp("^" + city))
  await form.getByLabel("年份").selectOption(quarter.slice(0, 4))
  await form.getByLabel("季度", { exact: false }).selectOption(quarter)
}
async function changeProfile(page, name) {
  await click(page, /^切换档案：/)
  await click(dialog(page), name)
  await dialog(page).waitFor({ state: "hidden" })
}

async function runViewport(width, height) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", locale: "zh-CN" })
  const page = await openPage(context)
  try {
    await expectText(page.locator(".trip-title"), "90 个城市")
    await checkFit(page)
    const original = await mapPixels(page)
    assert(original.colors > 80 && original.marks > 100, "insufficient map marks: " + JSON.stringify(original))
    await snap(page, width + "-atlas")
    await click(page, "添加足迹")
    await choose(page, "太原市")
    await checkFit(page)
    if (width === 390 || width === 1440) await snap(page, width + "-editor")
    await click(dialog(page), "保存足迹")
    await expectText(page.locator(".trip-title"), "1 个城市")
    await expectText(page.locator(".region-panel"), "山西省")
    await expectText(page.locator(".next-stop"), "榆林")
    const personal = await mapPixels(page)
    assert(personal.marks > 1 && personal.marks < original.marks)
    await checkFit(page)
    if (width === 390 || width === 1440) await snap(page, width + "-personal")
    await page.reload()
    await expectText(page.locator(".trip-title"), "1 个城市")
    await click(page, "添加足迹")
    await choose(page, "太原市")
    await click(dialog(page), "保存足迹")
    await expectText(dialog(page), "已经记录")
    await choose(page, "太原市", "2023-Q1")
    await click(dialog(page), "保存足迹")
    await expectText(page.locator(".trip-title"), "1 个城市")
    await page.getByRole("searchbox", { name: "搜索足迹" }).fill("太原")
    await page.getByRole("searchbox", { name: "搜索足迹" }).press("Enter")
    await expectText(page.locator(".map-caption-grid"), "太原市 · 2 个季度")
    await click(page, "导出足迹图")
    await dialog(page).getByRole("img").waitFor()
    await snap(page, width + "-personal-preview")
    await page.keyboard.press("Escape")
    await click(page, "全部区域")
    await click(page, "足迹记录")
    await expectText(dialog(page), "2 条记录")
    await click(dialog(page), /^编辑太原市 2023/)
    await choose(page, "杭州市", "2023-Q1")
    await click(dialog(page), "保存足迹")
    await expectText(dialog(page), "杭州市")
    await page.keyboard.press("Escape")
    await expectText(page.locator(".trip-title"), "2 个城市")
    await checkFit(page)
    const downloading = page.waitForEvent("download")
    await click(page, "下载脱敏 JSON")
    const file = await downloading
    const raw = await readFile(await file.path(), "utf8")
    const exported = JSON.parse(raw)
    assert(!/"(coordinates|placeId|user_id|rawAddress|longitude|sourceAccount|privateNote)"\s*:|2024-0[1-9]-/.test(raw))
    for (const entry of exported.footprints) {
      assert.deepEqual(Object.keys(entry).sort(), ["id", "label", "province", "source", "status", "visitedAt"])
      assert.match(entry.visitedAt, /^\d{4}-Q[1-4]$/)
    }
    assert.deepEqual(exported.footprints.map(f => [f.label, f.visitedAt]), [["太原市", "2024-Q2"], ["杭州市", "2023-Q1"]])
    await click(page, "足迹记录")
    await click(dialog(page), /^删除太原市/)
    await click(dialog(page), "确认删除")
    await expectText(dialog(page), "1 条记录")
    await click(dialog(page), "导入足迹")
    await dialog(page).locator("input[type=file]").setInputFiles({ name: "test.json", mimeType: "application/json", buffer: Buffer.from(raw) })
    await expectText(dialog(page), "新增 1 条 · 重复 1 条 · 跳过 0 条")
    await click(dialog(page), "确认合并")
    await expectText(dialog(page), "2 条记录")
    await page.keyboard.press("Escape")
    await page.locator("input[type=range]").first().press("Home")
    await click(page.locator(".ranked-candidate").first(), "已去")
    await click(page, /^切换档案：/)
    await click(dialog(page), "新建本机档案")
    await dialog(page).getByLabel("档案名称").fill("第二份测试档案")
    await click(dialog(page), "创建档案")
    await expectText(page.locator(".trip-title"), "0 个城市")
    assert.equal(await page.locator("input[type=range]").first().inputValue(), "75")
    assert.equal(await page.locator(".ranked-candidate.visited").count(), 0)
    await checkFit(page)
    if (width === 1440) {
      await click(page, /^切换档案：/)
      await click(dialog(page), "重命名当前档案")
      await dialog(page).getByLabel("档案名称").fill("我的足迹")
      await click(dialog(page), "保存名称")
      await expectText(dialog(page), "重名")
      await dialog(page).getByLabel("档案名称").fill("周末")
      await click(dialog(page), "保存名称")
      await expectText(page.locator("#map-title"), "周末")
      await click(page, "添加足迹")
      await choose(page, "上海市")
      await click(dialog(page), "保存足迹")
      const secondary = await openPage(context)
      await expectText(secondary.locator("#map-title"), "周末")
      await click(page, /^切换档案：/)
      await click(dialog(page), "删除档案")
      await expectText(dialog(page), "1 条足迹")
      await click(dialog(page), "取消")
      await click(dialog(page), "删除档案")
      await click(dialog(page), "确认删除档案")
      await expectText(secondary.locator(".trip-title"), "90 个城市")
      await secondary.close()
      assert(!(await page.evaluate(() => JSON.stringify(localStorage))).includes("310000"))
    }
    await changeProfile(page, "我的足迹")
    await expectText(page.locator(".trip-title"), "2 个城市")
    assert.equal(await page.locator("input[type=range]").first().inputValue(), "0")
    assert.equal(await page.locator(".ranked-candidate.visited").count(), 1)
    await click(page, "重置工作台")
    await expectText(page.locator(".trip-title"), "2 个城市")
    assert.equal(await page.locator(".ranked-candidate.visited").count(), 0)
    if (width === 1440) {
      const other = await openPage(context)
      await click(page, "添加足迹")
      await choose(page, "北京市")
      await click(dialog(page), "保存足迹")
      await expectText(other.locator(".trip-title"), "3 个城市")
      await other.close()
      for (let i = 0; i < 6; i++) await click(page.locator(".ranked-candidate").first(), "已去")
      await expectText(page.locator(".next-stop"), "所有候选均已去过")
      assert.equal(await button(page, "生成简报").count(), 0)
    }
    await changeProfile(page, "示例足迹")
    await expectText(page.locator(".trip-title"), "90 个城市")
    assert.equal(await page.locator(".ranked-candidate.visited").count(), 0)
    if (width === 1440) {
      await changeProfile(page, "我的足迹")
      await click(page, /^切换档案：/)
      await click(dialog(page), "清空档案")
      await click(dialog(page), "确认清空档案")
      await changeProfile(page, "我的足迹")
      await expectText(page.locator(".trip-title"), "0 个城市")
    }
    console.log("PASS", width, height, { original, personal })
  } catch (error) {
    await snap(page, width + "-failure")
    throw error
  } finally {
    await context.close()
  }
}

async function capacity() {
  const places = JSON.parse(await readFile(new URL("../src/data/cities.json", import.meta.url), "utf8"))
  const context = await browser.newContext({ viewport: { width: 320, height: 720 }, reducedMotion: "reduce" })
  try {
    await context.addInitScript((places) => {
      const visits = Array.from({ length: 1000 }, (_, i) => ({
        placeId: places[i % places.length][0],
        quarter: "2024-Q" + (3 - Math.floor(i / places.length)),
      }))
      localStorage.setItem("travel-footprint-profiles-v1", JSON.stringify([{ id: "local", name: "测试档案".repeat(4) }]))
      localStorage.setItem("travel-footprint-view-v1", "local")
      localStorage.setItem("travel-footprint-local-v1:local", JSON.stringify({
        version: 1, visits, filters: {}, statuses: {},
      }))
    }, places)
    const page = await openPage(context)
    await expectText(page.locator(".trip-title"), places.length + " 个城市")
    await expectText(page.locator(".trip-title"), "34 个省级行政区")
    await checkFit(page)
    const search = page.getByRole("searchbox", { name: "搜索足迹" })
    const name = "黔西南布依族苗族自治州"
    await search.fill(name)
    await search.press("Enter")
    await expectText(page.locator(".map-caption-grid"), name)
    await checkFit(page)
    await snap(page, "capacity")
    const downloading = page.waitForEvent("download")
    await click(page, "下载脱敏 JSON")
    const raw = await readFile(await (await downloading).path(), "utf8")
    assert.equal(JSON.parse(raw).footprints.length, 1000)
    assert.doesNotMatch(raw, /测试档案|"(coordinates|placeId|quarter|user_id)"\s*:/)
    await click(page, "足迹记录")
    await expectText(dialog(page), "1000 条记录")
    await checkFit(page)
    console.log("PASS: 1000 visits, 34 provinces, long labels and export at 320px")
  } finally {
    await context.close()
  }
}

async function blockedStorage() {
  const context = await browser.newContext()
  await context.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("disabled", "SecurityError") },
  }))
  const page = await openPage(context)
  await expectText(page.locator(".trip-sync"), "仅在当前页面")
  await click(page, "添加足迹")
  await choose(page, "广州市")
  await click(dialog(page), "保存足迹")
  await expectText(page.locator(".trip-title"), "1 个城市")
  await expectText(page.locator(".trip-sync"), "仅在当前页面")
  await context.close()
  console.log("PASS: restricted storage with in-memory fallback")
}

try {
  for (const [width, height] of [[1440, 900], [390, 844], [768, 1024], [320, 720]]) {
    await runViewport(width, height)
  }
  await blockedStorage()
  await capacity()
  assert.deepEqual(errors, [])
  console.log("Browser checks passed:", base)
} finally {
  await browser.close()
}
