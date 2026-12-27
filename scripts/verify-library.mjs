import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import { chromium, firefox, webkit } from "playwright"
import { createRequire } from "node:module"

const base = process.env.VERIFY_URL ?? "http://127.0.0.1:8798/"
const engine = process.env.VERIFY_BROWSER || "chromium"
const out = process.env.VERIFY_OUTPUT || "output/library-" + engine
const widths = process.env.VERIFY_WIDTH ? process.env.VERIFY_WIDTH.split(",").map(Number) : [1440, 768, 390, 320]
const browser = await ({ chromium, firefox, webkit })[engine].launch()
const require = createRequire(import.meta.url)
const checks = []
const errors = []
await mkdir(out, { recursive: true })

async function run(width) {
  const height = width === 1440 ? 900 : width === 768 ? 1024 : width === 390 ? 844 : 720
  const page = await browser.newPage({
    reducedMotion: "reduce", viewport: { width, height }, hasTouch: width < 900,
  })
  page.setDefaultTimeout(25000)
  page.on("pageerror", error => errors.push(error.message))
  page.on("console", event => { if (event.type() === "error") errors.push(event.text()) })
  const requests = []
  page.on("request", req => requests.push(req.url()))
  const root = page.locator("#evidence")
  const button = (name, el = root) => el.getByRole("button", { name, exact: true })
  const tab = name => root.getByRole("tab", { name: new RegExp(name) }).click()
  const photo = name => page.screenshot({ path: out + "/" + width + "-" + name + ".png", animations: "disabled" })
  const entries = root.locator(".places-list button")
  const raster = root.locator(".library-raster img")
  const pins = root.locator(".places-pin")
  const chosen = root.locator(".places-choice h3")
  const position = () => raster.evaluate(img => {
    const box = img.getBoundingClientRect()
    return {left: box.left, top: box.top, width: box.width}
  })
  const align = () => root.evaluate(async el => {
    el.scrollIntoView({block:"start"})
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  try {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })
    })
    await page.goto(new URL("?unused=excluded", base).href)
    await page.locator(".real-china-map canvas").first().waitFor()
    await align()
    assert.equal(requests.filter(url => /\/terrain\/(?:earth|delta)\.webp/.test(url)).length, 0)
    await button("地图", root.locator(".library-mode")).click()
    const counts = []
    for (const [id,label,total,name] of [
      ["domestic","国内深度",22,"asia"], ["neighbors","周边国家",22,"earth"],
      ["gaps","全球体验",24,"earth"], ["local","长三角玩法",12,"delta"],
    ]) {
      await tab(label)
      await entries.first().waitFor()
      await raster.evaluate(img => img.decode())
      await align()
      assert.equal(await entries.count(), total)
      assert.equal(await raster.getAttribute("src"), "/terrain/" + name + ".webp")
      const visible = await pins.count()
      const tools = await root.locator(".places-tools").boundingBox()
      const bounds = await root.locator(".places-map").boundingBox()
      assert.ok(tools.y >= bounds.y + bounds.height, "Controls overlap destination markers")
      await root.locator(".place-credits summary").click()
      assert.ok(await root.locator(".place-credits a").first().isVisible())
      await root.locator(".place-credits summary").click()
      await align()
      assert.ok(visible >= (width > 900 ? 5 : 3), "Missing pins: " + label + "/" + visible)
      assert.equal(await root.locator('.places-pin[aria-pressed="true"]').count(), 1)
      const dimensions = await root.evaluate(el => ({
        screen: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth,
        clipped: [...el.querySelectorAll("button")].filter(b => b.scrollWidth > b.clientWidth + 1 &&
          !b.classList.contains("places-pin")).map(b => b.textContent),
      }))
      assert.equal(dimensions.screen, dimensions.scroll, label + " viewport overflow")
      assert.deepEqual(dimensions.clipped, [], label + " clipped controls")
      const pixels = await raster.evaluate(img => {
        const canvas = document.createElement("canvas")
        canvas.width = 80
        canvas.height = 40
        const context = canvas.getContext("2d")
        context.drawImage(img, 0, 0, 80, 40)
        return new Set(new Uint32Array(context.getImageData(0, 0, 80, 40).data.buffer)).size
      })
      assert.ok(pixels > 150)
      await photo(id)
      await button("复制公开分类链接").click()
      const shared = new URL(await root.getByLabel("公开分类链接", { exact: true }).inputValue())
      assert.equal(shared.href, new URL("/?explore=" + id + "#evidence", base).href)
      counts.push({ id, total, visible, pixels })
      const before = await chosen.textContent()
      await button("下一处").click()
      assert.notEqual(await chosen.textContent(), before)
      await button("上一处").click()
      assert.equal(await chosen.textContent(), before)
      await entries.last().click()
      assert.match(await entries.last().textContent(), new RegExp((await chosen.textContent()).slice(0,2)))
      await entries.first().click()
      await align()
      const old = await position()
      await button("放大目的地").click()
      const bigger = await position()
      assert.ok(bigger.width > old.width * 1.35, "Zoom did not change image geometry")
      await root.locator(".places-map").press("ArrowRight")
      assert.notEqual((await position()).left, bigger.left)
      await button("显示全部目的地").click()
      assert.ok(Math.abs((await position()).width - old.width) < 2)
      if (id === "domestic") {
        await button("查看行程", root.locator(".places-choice")).click()
        await page.getByRole("dialog").locator(".stop-map img").evaluate(img => img.decode())
        await page.keyboard.press("Escape")
        await page.getByRole("dialog").waitFor({ state: "hidden" })
      }
    }
    const group = pins.filter({ hasText: /4|5|6|7|8|9|10|11|12/ }).first()
    const groupSize = Number(await group.locator("span").textContent())
    await group.click()
    assert.equal(await entries.count(), groupSize)
    await button("全部 12 项").click()
    await root.getByLabel("雨天备选").check()
    assert.equal(await entries.count(), 4)
    await button("半日").click()
    assert.equal(await entries.count(), 2)
    await root.locator(".places-choice .idea-bookmark").click()
    const saved = await chosen.textContent()
    await root.locator(".library-filter").click()
    assert.equal(await entries.count(), 1)
    assert.equal(await chosen.textContent(), saved)
    assert.ok((await root.locator(".places-choice a").getAttribute("href")).startsWith("https:"))
    await button("列表", root.locator(".library-mode")).click()
    assert.equal(await root.locator(".delta-grid article").count(), 1)
    await button("地图", root.locator(".library-mode")).click()
    await entries.first().waitFor()
    await root.locator(".library-filter").click()
    assert.equal(await entries.count(), 2)
    const search = root.getByRole("searchbox")
    await search.fill("撒马尔罕")
    await chosen.filter({ hasText: "撒马尔罕" }).waitFor()
    assert.equal(await entries.count(), 1)
    assert.equal(await root.getByRole("tab", { selected: true }).textContent().then(s => s.trim()), "周边国家 1")
    await root.locator(".library-filter").click()
    await root.locator(".map-empty").waitFor()
    await button("查看全部").click()
    await entries.first().waitFor()
    let audit
    if ([1440,390].includes(width)) {
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") })
      audit = await page.evaluate(async () => {
        const result = await window.axe.run(document.querySelector("#evidence"), {
          runOnly: {type:"tag",values:["wcag2a","wcag2aa","wcag21aa","wcag22aa"]},
        })
        return { passed: result.passes.length, violations: result.violations.map(v => [v.id, v.nodes.map(node => node.target)]) }
      })
      assert.deepEqual(audit.violations, [])
    }
    assert.deepEqual(requests.filter(url => !url.startsWith(new URL(base).origin + "/") && !url.startsWith("data:")), [])
    await page.goto(new URL("?explore=local#evidence", base).href)
    await root.locator('.library-raster img[src="/terrain/delta.webp"]').evaluate(img => img.decode())
    assert.equal(await entries.count(), 12)
    await page.waitForFunction(() => Math.abs(document.querySelector("#evidence").getBoundingClientRect().top - 100) < 70)
    checks.push({ width, counts, audit })
    console.log("PASS", engine, width, "80 items, four views, map layers, zoom, clusters, saved, filters and keyboard")
  } catch (error) {
    console.log("Console", errors, "page", (await root.textContent({ timeout: 800 }).catch(() => "no content")).slice(0,240))
    await photo("failure").catch(() => {})
    throw error
  } finally { await page.close() }
}

async function unavailable(asset) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })
  page.on("pageerror", error => errors.push(error.message))
  const root = page.locator("#evidence")
  let failures = 0
  const pattern = asset === "module" ? /\/assets\/library-map-[\w-]+\.js$/ : /\/terrain\/earth\.webp$/
  await page.route(pattern, route => {
    failures++
    return route.abort()
  })
  try {
    await page.goto(base)
    const search = root.getByRole("searchbox")
    await search.fill("撒马尔罕")
    await root.locator(".library-mode").getByRole("button", { name: "地图" }).click()
    if (asset === "module") {
      await root.getByText(/目的地地图暂不可用/).waitFor()
      assert.equal(await root.locator(".library-mode [aria-pressed=true]").textContent(), "列表")
    } else {
      await root.locator(".places-error").waitFor()
      assert.equal(await root.locator(".places-list button").count(), 1)
      await root.locator(".places-choice .idea-bookmark").click()
      await root.locator(".library-mode").getByRole("button", { name: "列表" }).click()
      await root.locator(".library-filter").click()
    }
    assert.ok(failures > 0)
    assert.equal(await search.inputValue(), "撒马尔罕")
    assert.match(await root.locator("#evidence-panel").textContent(), /撒马尔罕/)
    await page.locator(".real-china-map canvas").first().waitFor()
    console.log("PASS", engine, "library", asset, "failure, filtered list preserved")
  } finally { await page.close() }
}

try {
  for (const width of widths) await run(width)
  await unavailable("module")
  await unavailable("terrain")
  assert.deepEqual(errors, [])
  await writeFile(out + "/results.json", JSON.stringify({ checks, errors }, null, 2))
} finally { await browser.close() }
