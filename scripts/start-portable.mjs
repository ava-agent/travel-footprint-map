import { spawn } from "node:child_process"
import { readFile } from "node:fs/promises"
import { get } from "node:http"

const port = Number(process.env.ATLAS_PORT || 8798)
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  console.error("端口无效，请将 ATLAS_PORT 设为 1 至 65535 之间的数字。")
  process.exit(1)
}
const base = "http://127.0.0.1:" + port + "/"
const open = process.argv.includes("--open") && process.env.ATLAS_NO_OPEN !== "1"
if (!open) process.argv = process.argv.filter(value => value !== "--open")

// Only reuse an existing loopback server when this exact app and its offline manifest match.
async function matches(path, local) {
  const expected = await readFile(new URL("../dist/" + local, import.meta.url))
  return new Promise(resolve => {
    const request = get(base + path, { agent: false, signal: AbortSignal.timeout(1800) }, res => {
      const chunks = []
      let size = 0
      res.on("error", () => resolve(false))
      if (res.statusCode !== 200) {
        res.destroy()
        resolve(false)
        return
      }
      res.on("data", chunk => {
        size += chunk.length
        if (size > expected.length) {
          res.destroy()
          resolve(false)
        } else chunks.push(chunk)
      })
      res.on("end", () => resolve(Buffer.concat(chunks).equals(expected)))
      res.on("close", () => { if (!res.complete) resolve(false) })
    })
    request.on("error", error => resolve(error.code === "ECONNREFUSED" ? null : false))
  })
}

try {
  const found = port ? await matches("", "index.html") : null
  if (found === null) {
    console.log("旅行足迹已准备好。请保留本窗口，退出时按 Ctrl+C。")
    await import("./open-atlas.mjs")
  } else if (found && await matches("atlas-worker.js", "atlas-worker.js")) {
    console.log("旅行足迹已在本机运行，使用已有窗口：" + base)
    if (open && process.platform === "win32") {
      const child = spawn(process.env.SystemRoot + "\\System32\\rundll32.exe",
        ["url.dll,FileProtocolHandler", base], { windowsHide: true, stdio: "ignore" })
      child.on("error", () => console.log("请在浏览器打开上面的地址。"))
      child.unref()
    }
  } else {
    console.error("端口 " + port + " 被其他服务或不同版本占用，未打开该页面。请参考 START-HERE.txt 更换端口。")
    process.exitCode = 1
  }
} catch {
  console.error("无法打开旅行足迹，请完整解压后再试。")
  process.exitCode = 1
}
