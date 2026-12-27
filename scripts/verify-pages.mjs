import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const base = new URL(process.env.VERIFY_URL ?? "http://127.0.0.1:8793/")
const local = ["127.0.0.1", "localhost", "[::1]"].includes(base.hostname)
if (!local && base.protocol !== "https:") throw new Error("Only HTTPS or loopback addresses are supported")
const get = (path, init) => fetch(new URL(path, base), { redirect: "error", signal: AbortSignal.timeout(20000), ...init })

const home = await get("/")
assert.equal(home.status, 200)
assert.match(home.headers.get("permissions-policy") ?? "", /geolocation=\(\)/)
assert.equal(home.headers.get("x-content-type-options"), "nosniff")
const html = await home.text()
const main = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1]
assert.ok(main, "Missing built asset: use a Pages site, not Vite development mode")
const asset = await get(main)
assert.equal(asset.status, 200)
assert.match(asset.headers.get("cache-control") ?? "", /immutable/)
const built = await asset.arrayBuffer()
assert.deepEqual(Buffer.from(built), await readFile((process.env.VERIFY_DIST || "dist") + main), "Different application bundle than the current build")
const route = await get("/workbench")
assert.equal(route.status, 200)
assert.ok((await route.text()).includes(main), "The SPA fallback is not serving the current app")
const map = await get("/china.json")
assert.equal(map.status, 200)
assert.match(map.headers.get("content-type") ?? "", /application\/json/i)
assert.match(map.headers.get("cache-control") ?? "", /max-age=86400/)
assert.deepEqual(Buffer.from(await map.arrayBuffer()), await readFile("public/china.json"), "Unexpected map content")
console.log("PASS: bundle, response headers, SPA fallback and GeoJSON", main)

// All test requests are deliberately invalid. None contains a route or calls a model.
const endpoint = "/api/travel-advice"
async function rejects(init, status, code) {
  const response = await get(endpoint, init)
  assert.equal(response.status, status)
  assert.match(response.headers.get("cache-control") ?? "", /no-store/)
  const data = await response.json()
  assert.equal(data.ok, false)
  assert.equal(data.error.code, code)
  console.log("PASS:", status, code)
}
const post = (headers) => ({ method: "POST", headers, body: "{}" })
const headers = { "Content-Type": "application/json", Origin: base.origin }
await rejects({}, 405, "method_not_allowed")
await rejects(post({ Origin: "https://unrelated.example" }), 403, "origin_not_allowed")
await rejects(post({ Origin: base.origin }), 415, "unsupported_media_type")
await rejects(post(headers), 400, "invalid_client")
const configured = process.env.VERIFY_EXPECT_ARK === "1"
await rejects(post({ ...headers, "X-Travel-Client": "workbench-v1" }),
  configured ? 400 : 503, configured ? "invalid_context" : "ai_not_configured")
