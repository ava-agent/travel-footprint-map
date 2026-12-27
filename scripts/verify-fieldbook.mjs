import { spawnSync } from "node:child_process"
import { readFile, writeFile, mkdir } from "node:fs/promises"
import { resolve, join } from "node:path"
import { createHash } from "node:crypto"
import { parseArgs } from "node:util"

const { values, positionals: requested } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: "string" }, dist: { type: "string" }, output: { type: "string" },
    browser: { type: "string" }, widths: { type: "string" },
  },
})
const target = new URL(values.url ?? process.env.VERIFY_URL ?? "http://127.0.0.1:8798/")
const out = resolve(values.output ?? process.env.VERIFY_OUTPUT ?? "output/fieldbook-verification")
const dir = resolve(values.dist ?? process.env.VERIFY_DIST ?? "dist")
const browser = values.browser ?? process.env.VERIFY_BROWSER
const widths = values.widths ?? process.env.VERIFY_WIDTH
if (browser && !["chromium", "firefox", "webkit"].includes(browser)) throw new Error("Unsupported browser")
if (widths && !/^\d+(,\d+)*$/.test(widths)) throw new Error("Invalid widths")
const suites = {
  quality: ["typecheck", "lint", "check:deadcode", "test", "test:isolation", "test:accounts"],
  editions: ["chromium", "firefox", "webkit"],
  library: ["chromium", "firefox", "webkit"],
  transfer: ["chromium", "firefox", "webkit"],
  offline: ["chromium", "firefox", "webkit"],
  atlas: ["chromium", "firefox", "webkit"],
  journey: ["chromium", "firefox", "webkit"],
  workspace: ["chromium"],
  "slow-map": ["node"],
  artifacts: ["node"],
  production: ["chromium"],
  tour: ["chromium", "firefox", "webkit"],
  start: ["node"],
  pages: ["node"],
}
const run = requested.length ? requested : Object.keys(suites).filter(key => key !== "pages")
if (target.search || target.username || target.password || target.hash ||
    !(target.protocol === "https:" || ["localhost","127.0.0.1","[::1]"].includes(target.hostname))) {
  throw new Error("Provide a clean preview URL (HTTPS or localhost)")
}
if (!process.env.npm_execpath) throw new Error("Use npm run verify:fieldbook")
await mkdir(out, { recursive: true })
const signature = async () => createHash("sha256").update(await readFile(join(dir, "index.html"))).digest("hex")
const initial = await signature()
const results = []
for (const suite of run) {
  if (!Object.hasOwn(suites, suite)) throw new Error("Unknown suite: " + suite)
  for (const variant of suites[suite]) {
    if (suite !== "quality" && variant !== "node" && browser && variant !== browser) continue
    const test = suite === "quality" ? variant : "verify:" + suite
    const label = suite + "-" + variant.replace(":", "-")
    const start = Date.now()
    console.log("RUN", label)
    const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", test], {
      encoding: "utf8", timeout: 900000, maxBuffer: 8 * 1024 * 1024,
      env: { ...process.env, VERIFY_URL: target.href, VERIFY_BROWSER: variant, VERIFY_OUTPUT: join(out, label),
        VERIFY_DIST: dir, ...(widths ? { VERIFY_WIDTH: widths } : {}) },
    })
    const log = [result.stdout, result.stderr, result.error?.message].filter(Boolean).join("\n")
    await writeFile(join(out, label + ".log"), log)
    const ok = result.status === 0
    results.push({ label, ok, seconds: Math.round((Date.now() - start) / 1000) })
    console.log(ok ? "PASS" : "FAIL", label, results.at(-1).seconds + "s")
    if (!ok) console.error(log.slice(-1400))
    const unchanged = (await signature()) === initial
    await writeFile(join(out, "results.json"), JSON.stringify({
      target: target.href, indexSha256: initial, unchanged,
      widths: widths || "suite defaults", results,
    }, null, 2))
    if (!unchanged) throw new Error("Build changed during verification. Restart with a stable build.")
  }
}
if (!results.length || results.some(result => !result.ok)) process.exitCode = 1
