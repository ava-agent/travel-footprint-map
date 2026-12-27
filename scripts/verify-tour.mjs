import assert from "node:assert/strict"
import { chromium, firefox, webkit } from "playwright"

const url = new URL(process.env.VERIFY_URL ?? "http://127.0.0.1:8798/")
const engine = process.env.VERIFY_BROWSER || "chromium"
const browser = await ({ chromium, firefox, webkit })[engine].launch()
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 }, locale: "zh-CN", hasTouch: true, reducedMotion: "reduce",
  })
  page.setDefaultTimeout(45000)
  const requests = []
  const errors = []
  let blocked = true
  page.on("pageerror", error => errors.push(error.message))
  await page.route(/\/media\/fieldbook-tour\.(mp4|webm)$/, async route => {
    requests.push(route.request().url())
    return blocked ? route.abort() : route.continue()
  })
  await page.goto(url.href)
  await page.locator(".real-china-map canvas").first().waitFor()
  assert.equal(requests.length, 0)
  const open = page.getByRole("button", { name: "播放 20 秒速览" })
  const dialog = page.getByRole("dialog")
  const video = dialog.locator("video")
  await open.click()
  await dialog.getByRole("alert").waitFor()
  assert.ok(requests.length > 0 && requests.length <= 2)
  blocked = false
  await dialog.getByRole("button", { name: "重新加载" }).click()
  const play = dialog.getByRole("button", { name: "播放", exact: true })
  const subtitle = dialog.getByRole("button", { name: "中文字幕" })
  const timeline = dialog.getByRole("slider", { name: "视频进度" })
  await play.click()
  await page.waitForFunction(() => document.querySelector("video").currentTime > .1)
  await dialog.getByRole("button", { name: "暂停", exact: true }).click()
  await subtitle.click()
  await dialog.locator("#tour-caption").waitFor({ state: "detached" })
  await subtitle.click()
  await dialog.locator("#tour-caption").waitFor()
  await timeline.fill("18")
  await dialog.locator("#tour-caption").filter({ hasText: "把五天日程，装进一张明信片" }).waitFor()
  await page.waitForFunction(() => {
    const el = document.querySelector("video")
    return el.paused && !el.seeking && Math.abs(el.currentTime - 18) < .1
  })
  const value = await video.evaluate(el => ({ duration: el.duration, end: el.currentTime, url: el.currentSrc }))
  await timeline.press("ArrowLeft")
  await page.waitForFunction(() => Math.abs(document.querySelector("video").currentTime - 17.8) < .1)
  const blob = value.url.startsWith("blob:")
  if (!blob) assert.equal(value.url, new URL("/media/fieldbook-tour.mp4", url).href)
  assert.ok(Math.abs(value.end - 18) < 1 && Math.abs(value.duration - 20) < .1)
  await dialog.getByRole("button", { name: "关闭" }).click()
  await dialog.waitFor({ state: "hidden" })
  // Do not leak a blob on each reopening.
  if (blob) await page.waitForFunction(async url => {
    try { await fetch(url); return false } catch { return true }
  }, value.url)
  await open.click()
  await play.waitFor()
  if (blob) assert.notEqual(await video.evaluate(el => el.currentSrc), value.url)
  else assert.equal(await video.evaluate(el => el.currentTime), 0)
  const frame = await dialog.boundingBox()
  assert.ok(frame.x >= 0 && frame.x + frame.width <= 375 && frame.y >= 0 && frame.y + frame.height <= 812)
  assert.deepEqual(errors, [])
  console.log("PASS", engine, "tour on demand, network fault, retry, playback, seek, reopen", blob ? "blob cleanup" : "native MP4")
} finally { await browser.close() }
