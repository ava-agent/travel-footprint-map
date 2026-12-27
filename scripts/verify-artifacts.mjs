import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises"
import { join, relative, sep } from "node:path"

const base = new URL(process.env.VERIFY_URL ?? "http://127.0.0.1:8793/")
const local = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)
if (base.href !== base.origin + "/" || !local && base.protocol !== "https:") {
  throw new Error("Expected HTTPS or loopback site root")
}
const dist = process.env.VERIFY_DIST || "dist"
const out = process.env.VERIFY_OUTPUT || "output/artifact-verification"
const digest = body => createHash("sha256").update(body).digest("hex")
const artifacts = []
for (const path of (await readdir(dist, {recursive: true, withFileTypes: true}))) {
  if (!path.isFile() || path.name === "_headers") continue
  const rel = relative(dist, join(path.parentPath, path.name)).split(sep).join("/")
  assert.match(rel, /^(?:index\.html|atlas-worker\.js|china\.json|(?:assets|terrain|places|media)\/[\w-]+\.(?:js|css|webp|png|mp4|webm|vtt))$/)
  const body = await readFile(join(dist, rel))
  const route = rel === "index.html" ? "/" : "/" + rel
  const response = await fetch(new URL(route, base), { redirect: "error", signal: AbortSignal.timeout(30000) })
  assert.equal(response.status, 200, route)
  const bytes = Buffer.from(await response.arrayBuffer())
  const sha256 = digest(body)
  assert.equal(digest(bytes), sha256, "Content differs: " + route)
  artifacts.push({ route, bytes: bytes.length, sha256 })
}
artifacts.sort((a, b) => a.route.localeCompare(b.route))
assert.ok(artifacts.some(file => file.route === "/atlas-worker.js"))
assert.ok(artifacts.some(file => file.route === "/china.json"))
assert.ok(artifacts.some(file => file.route === "/"))
const bytes = artifacts.reduce((total, file) => total + file.bytes, 0)
await mkdir(out, { recursive: true })
await writeFile(join(out, "artifacts.json"), JSON.stringify({ base: base.href, bytes, artifacts }, null, 2))
console.log("PASS", base.href, artifacts.length, "public assets,", bytes, "bytes match the static build")
