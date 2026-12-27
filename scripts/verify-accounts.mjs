import assert from "node:assert/strict"
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { chromium } from "playwright"
import { build } from "vite"
import { alice, bob, workspaceDatabase, insert, read, update } from "./workspace-postgres.mjs"

// This build receives only fake public configuration and never leaves localhost.
const host = "https://travel-client-test.supabase.co"
const publishable = "sb_publishable_test_public_only"
const outDir = "output/test-accounts-build"
await build({
  logLevel: "error",
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(host),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(publishable),
  },
  build: { outDir },
})
const types = { html: "text/html", js: "application/javascript", css: "text/css", json: "application/json", png: "image/png", webp: "image/webp" }
const server = createServer(async (req, res) => {
  const path = req.url === "/" ? "/index.html" : req.url
  if (!/^\/(?:assets\/|media\/|places\/|terrain\/)?[\w-]+\.\w+$/.test(path)) return res.writeHead(404).end()
  try {
    const data = await readFile(outDir + path)
    res.writeHead(200, { "Content-Type": types[path.split(".").at(-1)] ?? "application/octet-stream" })
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
const base = "http://127.0.0.1:" + server.address().port
const { pg, request } = await workspaceDatabase()
const browser = await chromium.launch()
const context = await browser.newContext({ reducedMotion: "reduce", locale: "zh-CN" })
const errors = []
const writes = []
const accounts = { "one@example.invalid": alice, "two@example.invalid": bob }
let failRead = false
let failWrite = false

async function handle(route) {
  const req = route.request()
  const url = new URL(req.url())
  if (url.origin === base) return route.continue()
  assert.equal(url.origin, host)
  const respond = (json, status = 200) => route.fulfill({ status, json })
  const method = req.method()
  if (method === "OPTIONS") return respond({})
  assert.equal(req.headers().apikey, publishable)
  if (url.pathname === "/auth/v1/signup" || url.pathname === "/auth/v1/token") {
    const email = req.postDataJSON().email
    const id = accounts[email]
    assert(id)
    const user = { id, email, role: "authenticated", aud: "authenticated", app_metadata: {}, user_metadata: {} }
    if (url.pathname.endsWith("signup")) return respond(user)
    return respond({ access_token: "fixture-" + id, refresh_token: "test-only",
      token_type: "bearer", expires_in: 3600, user })
  }
  if (url.pathname === "/auth/v1/logout") return respond({})
  assert.equal(url.pathname, "/rest/v1/travel_workspaces")
  const id = req.headers().authorization.replace("Bearer fixture-", "")
  assert([alice, bob].includes(id))
  const filters = url.searchParams
  if (method !== "POST") assert.equal(filters.get("user_id"), "eq." + id)
  if (method === "GET") {
    if (failRead) return respond({ code: "42501", message: "test rejection" }, 403)
    return respond(await request(id, read + " where user_id=$1", [id]))
  }
  const body = req.postDataJSON()
  assert(!/email|@|name|coordinates|question|privateNote|account|城市/.test(JSON.stringify(body)))
  writes.push(id)
  if (failWrite) return respond({ code: "42501", message: "test rejection" }, 403)
  if (method === "POST") {
    assert.equal(body.user_id, id)
    assert.deepEqual(Object.keys(body).sort(), ["data", "user_id"])
    return respond(await request(id, insert, [body.user_id, body.data]), 201)
  }
  assert.equal(method, "PATCH")
  assert.deepEqual(Object.keys(body), ["data"])
  assert.match(filters.get("revision"), /^eq\.[a-f0-9-]{36}$/)
  return respond(await request(id, update, [body.data, id, filters.get("revision").slice(3)]))
}

await context.route("**/*", route => handle(route).catch(error => {
  errors.push(error.message)
  return route.abort()
}))
const button = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" })
const click = (root, name) => button(root, name).click()
const modal = page => page.getByRole("dialog")
const expectText = (page, selector, text) => page.locator(selector).filter({ hasText: text }).first().waitFor()
async function open() {
  const page = await context.newPage()
  page.setDefaultTimeout(8500)
  page.on("pageerror", error => errors.push(error.message))
  await page.goto(base)
  await page.locator("canvas").first().waitFor()
  return page
}

async function enter(page, email, signup = false) {
  await click(page, /^切换档案：/)
  await click(modal(page), "云端登录")
  if (signup) await click(modal(page), "注册云端账号")
  await modal(page).getByLabel("邮箱", { exact: true }).fill(email)
  await modal(page).getByLabel("密码", { exact: true }).fill("example-only")
  await click(modal(page), signup ? "注册" : "登录")
  if (signup || failRead) return
  await expectText(page, "#map-title", "云端足迹")
}

async function leave(page) {
  await click(page, /^切换档案：/)
  await click(modal(page), "退出云端账号")
  await expectText(page, ".trip-title", "90 个城市")
}
async function add(page, city) {
  await click(page, "添加足迹")
  await modal(page).getByLabel("查找城市或地区").fill(city)
  await click(modal(page), new RegExp("^" + city))
  await click(modal(page), "保存足迹")
}
async function save(page) {
  await click(page, "保存到云端")
  await expectText(page, ".trip-sync", "仅当前页面登录")
}

try {
  const a = await open()
  await add(a, "北京市")
  await enter(a, "one@example.invalid", true)
  await expectText(a, '[role="alert"]', "邮箱完成验证")
  await a.keyboard.press("Escape")
  failRead = true
  await enter(a, "one@example.invalid")
  await expectText(a, '[role="alert"]', "原数据未修改")
  assert.deepEqual(writes, [])
  await a.keyboard.press("Escape")
  failRead = false
  await enter(a, "one@example.invalid")
  await expectText(a, ".trip-title", "0 个城市")
  await add(a, "杭州市")
  await a.locator("input[type=range]").first().press("Home")
  await click(a.locator(".ranked-candidate").first(), "已去")
  assert.deepEqual(writes, [])
  failWrite = true
  await click(a, "保存到云端")
  await expectText(a, ".trip-sync", "保存失败")
  failWrite = false
  await save(a)
  const first = (await request(alice, read))[0].data
  assert.equal(first.visits[0].placeId, "330100")
  assert.equal(first.filters.freshness, 0)
  assert.equal(Object.values(first.statuses).filter(status => status === "visited").length, 1)
  await leave(a)
  await enter(a, "two@example.invalid")
  await expectText(a, ".trip-title", "0 个城市")
  assert.equal(await a.locator(".ranked-candidate.visited").count(), 0)
  await add(a, "南京市")
  await save(a)
  await leave(a)
  await enter(a, "one@example.invalid")
  await expectText(a, ".region-panel", "浙江省")
  assert.equal(await a.locator(".ranked-candidate.visited").count(), 1)
  const b = await open()
  await enter(b, "one@example.invalid")
  await add(a, "广州市")
  await add(b, "成都市")
  await save(a)
  await click(b, "保存到云端")
  await expectText(b, ".trip-sync", "其他设备已修改")
  assert.equal(await button(b, "保存到云端").count(), 0)
  assert.deepEqual((await request(alice, read))[0].data.visits.map(v => v.placeId).sort(), ["330100", "440100"])
  assert.deepEqual((await request(bob, read))[0].data.visits.map(v => v.placeId), ["320100"])
  b.once("dialog", d => d.accept())
  await click(b, "重新载入")
  await expectText(b, ".region-panel", "广东省")
  // Public suggestions can still contain 四川省 after discarding the unsaved visit.
  assert.equal(await b.locator(".region-panel").getByText("四川省").count(), 0)
  const recovered = JSON.parse(await b.locator(".export-preview").textContent())
  assert.deepEqual(recovered.footprints.map(item => item.label).sort(), ["广州市", "杭州市"].sort())
  assert.deepEqual(recovered.footprints.map(item => item.province).sort(), ["广东省", "浙江省"].sort())
  assert.ok(recovered.recommendations.some(item => item.region === "四川省"))
  const local = await b.evaluate(() => JSON.stringify(localStorage))
  assert(!/fixture-|example.invalid|330100|440100|510100|320100/.test(local))
  assert(local.includes("110000"))
  await leave(b)
  await leave(a)
  assert.deepEqual(errors, [])
  console.log("PASS: real Supabase JS + mocked HTTP + PostgreSQL. Registration, failed reads, retry, login, two accounts, two tabs, conflict recovery, logout, no automatic upload.")
} catch (error) {
  console.error(errors)
  for (const [i, page] of context.pages().entries()) await page.screenshot({ path: "output/accounts-failure-" + i + ".png" })
  throw error
} finally {
  await browser.close()
  await pg.close()
  server.close()
}
