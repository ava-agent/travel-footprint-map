import { useEffect, useState } from "react"
import { CloudDownload, HardDrive, Trash2 } from "lucide-react"

const script = "/atlas-worker.js"
const prefix = "travel-atlas-public-"
type Status = "checking" | "absent" | "loading" | "ready" | "updating" | "removing" | "unsupported" | "failed"
const statusText: Record<Status, string> = {
  checking: "正在检查本机缓存…",
  absent: "离线包包含地图、照片和行程资料，不含账号数据与视频。",
  loading: "正在下载离线包…",
  ready: "本机已就绪。清除网站数据或浏览器释放空间后需要重新下载。",
  updating: "新版已下载，关闭本站所有标签页后生效。",
  removing: "正在移除离线包…",
  unsupported: "当前环境不支持离线保存。",
  failed: "离线包未就绪。请检查网络、存储空间或浏览器权限后重试。",
}

async function registration() {
  const current = await navigator.serviceWorker.getRegistration("/")
  const worker = current?.active ?? current?.waiting ?? current?.installing
  if (worker && new URL(worker.scriptURL).pathname !== script) throw new Error("Other worker")
  return current
}

function installed(worker: ServiceWorker, repair = false): Promise<boolean> {
  return new Promise(resolve => {
    const channel = new MessageChannel()
    const done = (ready: boolean) => {
      window.clearTimeout(timer)
      channel.port1.close()
      resolve(ready)
    }
    const timer = window.setTimeout(() => done(false), repair ? 90000 : 6000)
    channel.port1.onmessage = event => done(event.data === true)
    worker.postMessage(repair ? "atlas:repair" : "atlas:check", [channel.port2])
  })
}

async function activate(worker: ServiceWorker) {
  if (worker.state === "activated") return
  await new Promise<void>((resolve, reject) => {
    const settle = () => {
      if (!["activated", "redundant"].includes(worker.state)) return
      worker.removeEventListener("statechange", settle)
      clearTimeout(timer)
      if (worker.state === "activated") resolve()
      else reject(new Error("Install failed"))
    }
    const timer = window.setTimeout(() => {
      worker.removeEventListener("statechange", settle)
      reject(new Error("Installation timed out"))
    }, 90000)
    worker.addEventListener("statechange", settle)
    settle()
  })
}

export default function OfflinePack() {
  const [status, setStatus] = useState<Status>("checking")
  useEffect(() => {
    let alive = true
    const check = async () => {
      if (!import.meta.env.PROD || !("serviceWorker" in navigator) || !("caches" in window)) return "unsupported"
      const current = await registration()
      if (current?.installing && !current.active) await activate(current.installing)
      if (current?.active && await installed(current.active)) return current.waiting ? "updating" : "ready"
      return "absent"
    }
    check().then(value => { if (alive) setStatus(value) }, () => { if (alive) setStatus("unsupported") })
    return () => { alive = false }
  }, [])
  if (status === "unsupported" || status === "checking") return null
  const ready = status === "ready" || status === "updating"
  async function change() {
    setStatus(ready ? "removing" : "loading")
    try {
      const previous = await registration()
      if (previous) await previous.unregister()
      const keys = (await caches.keys()).filter(key => key.startsWith(prefix))
      await Promise.all(keys.map(key => caches.delete(key)))
      if (ready) {
        setStatus("absent")
        return
      }
      const current = await navigator.serviceWorker.register(script, { scope: "/", updateViaCache: "none" })
      const worker = current.installing ?? current.active ?? current.waiting
      if (!worker) throw new Error()
      await activate(worker)
      if (!await installed(worker, true)) throw new Error()
      setStatus("ready")
    } catch {
      setStatus("failed")
    }
  }

  return (
    <div className="offline-pack">
      <div>
        <strong><HardDrive size={16} />离线地图与行程</strong>
        <p role="status">{statusText[status]}</p>
      </div>
      <button type="button" className="trip-action" onClick={change} disabled={status === "loading" || status === "removing"}>
        {status === "removing" ? "正在移除…" : status === "loading" ? "正在下载…" :
          ready ? <><Trash2 size={16} />移除离线包</> : <><CloudDownload size={16} />下载离线包</>}
      </button>
    </div>
  )
}
