import { mkdir } from "node:fs/promises"
import { chromium } from "playwright"

const baseUrl = process.env.VERIFY_URL ?? "https://travel-footprint-public.pages.dev/"
const outputDir = process.env.VERIFY_OUTPUT ?? "output/verification"

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
]

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function verifyViewport(browser, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
  })
  const page = await context.newPage()
  const errors = []

  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`)
  })
  page.on("pageerror", (error) => errors.push(`page: ${error.message}`))

  const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded" })
  assert(response?.ok(), `页面响应异常：${response?.status() ?? "无响应"}`)
  await page.locator("canvas").first().waitFor({ state: "visible", timeout: 20_000 })

  assert((await page.title()).includes("旅行足迹"), "页面标题缺少产品名")
  assert(await page.locator("html[lang='zh-CN']").count(), "页面语言不是 zh-CN")
  assert(await page.getByRole("heading", { level: 1, name: "旅行足迹" }).count(), "缺少产品主标题")

  const canvasEvidence = await page.locator("canvas").first().evaluate((canvas) => {
    const context2d = canvas.getContext("2d")
    if (!context2d || canvas.width === 0 || canvas.height === 0) return null
    const pixels = context2d.getImageData(0, 0, canvas.width, canvas.height).data
    let visible = 0
    const colors = new Set()
    const stride = Math.max(4, Math.floor(pixels.length / 8000 / 4) * 4)
    for (let index = 0; index < pixels.length; index += stride) {
      if (pixels[index + 3] > 0) visible += 1
      colors.add(`${pixels[index]}:${pixels[index + 1]}:${pixels[index + 2]}:${pixels[index + 3]}`)
    }
    return { visible, colors: colors.size, width: canvas.width, height: canvas.height }
  })
  assert(canvasEvidence && canvasEvidence.visible > 25 && canvasEvidence.colors > 8, "真实地图画布为空")

  await page.getByRole("button", { name: "全部区域" }).click()
  await page.getByText("真实省级底图 · 90 个脱敏代表点").waitFor()
  await page.getByRole("button", { name: /西北\/青藏\/新疆/ }).click()
  await page.getByText("真实省级底图 · 13 个脱敏代表点").waitFor()

  const workbench = page.locator("#workbench")
  assert(await workbench.locator(".ranked-candidate").count() === 6, "候选数量不是 6")
  assert(await workbench.locator("input[type='range']").count() === 3, "偏好滑杆数量不是 3")
  assert((await workbench.locator(".export-preview").textContent())?.includes('"preferences"'), "脱敏导出缺少当前偏好")

  const firstCandidate = workbench.locator(".ranked-candidate").first()
  const firstName = (await firstCandidate.locator("h3").textContent())?.trim()
  assert(firstName, "无法读取首选候选")
  await firstCandidate.getByRole("button", { name: "已去" }).click()
  await page.waitForFunction((name) => {
    const items = [...document.querySelectorAll("#workbench .ranked-candidate")]
    return items.at(-1)?.querySelector("h3")?.textContent?.trim() === name
  }, firstName)
  assert(await workbench.locator(".ranked-candidate").last().evaluate((node) => node.classList.contains("visited")), "已去候选没有沉底")
  await workbench.getByRole("button", { name: "重置工作台" }).click()

  let aiResult = null
  if (process.env.VERIFY_AI === "1" && viewport.name === "desktop") {
    const validationId = new Date().toISOString()
    await page.getByLabel("补充限制").fill(`生产验收 ${validationId}，不自驾，4 天`)
    await page.getByRole("button", { name: "生成简报" }).click()
    const progress = page.locator(".ai-loading-status")
    await progress.waitFor({ state: "visible", timeout: 10_000 })
    const initialProgress = (await progress.textContent())?.trim()
    await page.waitForFunction(() => {
      const value = document.querySelector(".ai-loading-status span")?.textContent ?? ""
      return value.includes("已连接") || value.includes("模型正在")
    }, undefined, { timeout: 30_000 })
    const streamedProgress = (await progress.textContent())?.trim()
    const brief = page.locator(".ai-brief")
    await brief.waitFor({ state: "visible", timeout: 160_000 })
    aiResult = {
      initialProgress,
      streamedProgress,
      title: (await brief.locator("h3").textContent())?.trim(),
      fallback: await brief.locator(".ai-fallback-note").count() > 0,
    }
  }

  const firstTab = page.getByRole("tab", { name: "国内深度" })
  await firstTab.focus()
  await firstTab.press("End")
  assert(await page.getByRole("tab", { name: "短途补给" }).getAttribute("aria-selected") === "true", "证据标签键盘切换失败")

  await page.getByRole("button", { name: "播放 20 秒速览" }).click()
  const video = page.locator("[data-testid='promo-dialog'] video")
  await video.waitFor({ state: "visible" })
  await page.waitForFunction(() => {
    const element = document.querySelector("[data-testid='promo-dialog'] video")
    return element instanceof HTMLVideoElement && element.readyState >= 1
  })
  await page.keyboard.press("Escape")

  assert(await page.locator("[data-testid='data-boundary-diagram']").count(), "缺少数据边界图")
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert(overflow <= 1, `页面存在 ${overflow}px 横向溢出`)
  assert(errors.length === 0, errors.join("\n"))

  await page.screenshot({
    path: `${outputDir}/${viewport.name}.png`,
    fullPage: true,
  })
  await context.close()

  return {
    viewport: `${viewport.width}x${viewport.height}`,
    map: `${canvasEvidence.width}x${canvasEvidence.height}`,
    firstCandidate: firstName,
    ai: aiResult,
  }
}

await mkdir(outputDir, { recursive: true })
const browser = await chromium.launch({ headless: true })

try {
  const results = []
  for (const viewport of viewports) results.push(await verifyViewport(browser, viewport))
  console.log(JSON.stringify({ url: baseUrl, results }, null, 2))
} finally {
  await browser.close()
}
