import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { request } from "node:http"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { resolve } from "node:path"
import { chromium } from "playwright"

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL("../", import.meta.url))
const file = resolve(root, "scripts/open-atlas.mjs")
const launch = port => spawn(process.execPath, [file], {
  windowsHide: true, env: { ...process.env, ATLAS_PORT: String(port) },
})
const server = launch(0)
try {
  const [line] = await once(server.stdout, "data", { signal: AbortSignal.timeout(8000) })
  const url = new URL(String(line).match(/http:\/\/127\.0\.0\.1:\d+\//)[0])
  const get = (path, options = {}) => fetch(new URL(path, url), { signal: AbortSignal.timeout(6000), ...options })
  const duplicate = launch(url.port)
  try {
    const [code] = await once(duplicate, "exit", { signal: AbortSignal.timeout(8000) })
    assert.equal(code, 1)
  } finally { if (duplicate.exitCode === null) duplicate.kill() }
  for (const path of ["/", "/china.json", "/atlas-worker.js", "/terrain/asia.webp"]) {
    const response = await get(path)
    assert.equal(response.status, 200)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),
      await readFile(resolve(root, "dist", path === "/" ? "index.html" : path.slice(1))))
  }
  for (const path of ["/.env", "/_headers", "/api/travel-advice", "/package.json", "/src/main.tsx", "/%2Fetc", "/scripts/open-atlas.mjs"]) {
    assert.equal((await get(path)).status, 404, path)
  }
  assert.equal((await get("/", { method: "POST" })).status, 405)
  const wrongHost = await new Promise((resolve, reject) => {
    const req = request(url, { headers: { Host: "other.invalid" } }, res => {
      res.resume()
      resolve(res.statusCode)
    })
    req.on("error", reject).end()
  })
  assert.equal(wrongHost, 403)
  assert.match((await get("/media/fieldbook-tour.vtt")).headers.get("content-type"), /text\/vtt/)
  assert.match((await get("/media/fieldbook-tour.webm")).headers.get("content-type"), /video\/webm/)
  const video = "/media/fieldbook-tour.mp4"
  const head = await get(video, { method: "HEAD" })
  const clip = await get(video, { headers: { range: "bytes=0-31" } })
  assert.equal(clip.status, 206)
  assert.equal(clip.headers.get("content-range"), "bytes 0-31/" + head.headers.get("content-length"))
  assert.equal((await clip.arrayBuffer()).byteLength, 32)
  assert.equal((await get(video, { headers: { range: "bytes=999999999-" } })).status, 416)
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })
    const failed = []
    page.on("response", res => { if (!res.ok()) failed.push(res.status()) })
    await page.goto(new URL("?route=jeju-olle", url).href)
    await page.locator(".stop-map img").evaluate(img => img.decode())
    await page.keyboard.press("Escape")
    await page.locator(".real-china-map canvas").first().waitFor()
    await page.getByRole("button", { name: "下载离线包" }).click()
    await page.getByRole("button", { name: "移除离线包" }).waitFor()
    assert.deepEqual(failed, [])
  } finally { await browser.close() }
  console.log("PASS loopback launcher, busy port, HTTP restrictions, public files, video ranges, route, map and offline bundle")
} finally {
  server.kill()
}
