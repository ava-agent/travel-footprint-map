import { spawn } from "node:child_process"
import { createReadStream } from "node:fs"
import { stat, realpath } from "node:fs/promises"
import { createServer } from "node:http"
import { extname, join, sep } from "node:path"
import { fileURLToPath } from "node:url"

const host = "127.0.0.1"
const port = Number(process.env.ATLAS_PORT || 8798)
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Invalid ATLAS_PORT")
const root = await realpath(fileURLToPath(new URL("../dist/", import.meta.url))).catch(() => null)
if (!root || !(await stat(join(root, "index.html")).catch(() => null))?.isFile()) {
  console.error("Missing dist/index.html. Extract the complete ZIP or run npm ci and npm run build.")
  process.exit(1)
}

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".webp": "image/webp", ".png": "image/png", ".mp4": "video/mp4",
  ".webm": "video/webm", ".vtt": "text/vtt; charset=utf-8",
}
const allowed = /^\/(?:index\.html|atlas-worker\.js|china\.json|assets\/[\w-]+\.(?:js|css)|(?:media|terrain|places)\/[\w-]+\.(?:webp|png|mp4|webm|vtt))$/
const server = createServer(async (req, res) => {
  const reject = code => res.writeHead(code).end()
  if (req.headers.host !== host + ":" + server.address().port) return reject(403)
  if (!["GET", "HEAD"].includes(req.method)) return reject(405)
  const path = req.url.split("?")[0]
  const file = path === "/" ? "/index.html" : path
  if (!allowed.test(file)) return reject(404)
  try {
    const target = await realpath(join(root, file))
    if (!target.startsWith(root + sep)) return reject(404)
    const info = await stat(target)
    if (!info.isFile()) return reject(404)
    res.setHeader("Content-Type", types[extname(file)])
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("Referrer-Policy", "no-referrer")
    res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
    res.setHeader("Cache-Control", "no-cache")
    res.setHeader("Accept-Ranges", "bytes")
    let start = 0, end = info.size - 1
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "")
    if (range) {
      start = Number(range[1])
      if (range[2]) end = Math.min(end, Number(range[2]))
      if (start > end) {
        res.setHeader("Content-Range", "bytes */" + info.size)
        return reject(416)
      }
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + info.size)
    }
    res.writeHead(range ? 206 : 200, { "Content-Length": end - start + 1 })
    if (req.method === "HEAD") return res.end()
    const stream = createReadStream(target, { start, end })
    res.on("close", () => stream.destroy())
    stream.on("error", () => res.destroy()).pipe(res)
  } catch { reject(404) }
})

server.on("error", error => {
  console.error(error.code === "EADDRINUSE" ? "Port " + port + " is busy. Close the previous Atlas window or set ATLAS_PORT." : error.message)
  process.exitCode = 1
})

server.listen(port, host, () => {
  const url = "http://" + host + ":" + server.address().port + "/"
  console.log("Travel Atlas: " + url + "   Press Ctrl+C to stop.")
  if (process.argv.includes("--open") && process.platform === "win32") {
    const child = spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], { windowsHide: true, stdio: "ignore" })
    child.on("error", () => console.log("Open the address above in your browser."))
    child.unref()
  }
})
