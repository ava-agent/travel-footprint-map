import { mkdir } from "node:fs/promises"
import { chromium } from "playwright"

const url = process.env.CAPTURE_URL ?? "http://127.0.0.1:5178/"
const output = "output/playwright"

await mkdir(output, { recursive: true })
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

async function alignSection(id) {
  await page.evaluate((sectionId) => {
    const section = document.querySelector(sectionId)
    if (!section) throw new Error(`Missing section: ${sectionId}`)
    const top = section.getBoundingClientRect().top + window.scrollY - 72
    window.scrollTo({ top, behavior: "instant" })
  }, id)
}

try {
  await page.goto(url, { waitUntil: "domcontentloaded" })
  await page.locator("canvas").first().waitFor({ state: "visible", timeout: 20_000 })
  await page.screenshot({ path: `${output}/product-top.png` })

  await alignSection("#footprint")
  await page.screenshot({ path: `${output}/product-map.png` })

  await alignSection("#workbench")
  await page.screenshot({ path: `${output}/product-workbench.png` })

  await page.locator("#boundary").screenshot({
    path: `${output}/product-boundary-element.png`,
  })
} finally {
  await context.close()
  await browser.close()
}
