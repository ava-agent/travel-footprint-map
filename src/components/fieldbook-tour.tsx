import { useEffect, useRef, useState } from "react"
import { Captions, Download, Pause, Play, RefreshCw, RotateCcw } from "lucide-react"
import { captionAt } from "@/data/tour-cues"

const timestamp = (seconds: number) => "0:" + String(Math.floor(seconds)).padStart(2, "0")

export default function FieldbookTour() {
  const player = useRef<HTMLVideoElement>(null)
  const [revision, setRevision] = useState(0)
  const [status, setStatus] = useState<"loading" | "failed" | "ready">("loading")
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(20)
  const [playing, setPlaying] = useState(false)
  const [captions, setCaptions] = useState(true)
  const [nativeMedia] = useState(() => {
    const video = document.createElement("video")
    return "webkitSupportsFullscreen" in video && Boolean(video.canPlayType("video/mp4"))
  })

  function toggle() {
    const video = player.current
    if (!video || status !== "ready") return
    if (!video.paused) return video.pause()
    if (video.ended) video.currentTime = 0
    void video.play().catch(error => {
      if (error.name !== "AbortError") setStatus("failed")
    })
  }

  useEffect(() => {
    const video = player.current
    if (!video) return
    const controller = new AbortController()
    const { signal } = controller
    let objectUrl = ""
    let native = false
    const timeout = window.setTimeout(() => {
      controller.abort()
      setStatus("failed")
    }, 35000)
    const loaded = () => {
      if (signal.aborted || !Number.isFinite(video.duration)) return
      window.clearTimeout(timeout)
      setDuration(video.duration)
      setPosition(0)
      setStatus("ready")
    }
    // Pages may return 200 to a range request. A blob keeps this small, opt-in video seekable.
    const formats = [
      { file: "webm", mime: 'video/webm; codecs="vp9"' },
      { file: "mp4", mime: 'video/mp4; codecs="avc1.640028"' },
    ].filter(type => video.canPlayType(type.mime))
    async function load() {
      if (signal.aborted || !video) return
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
        objectUrl = ""
        // Some media engines advertise MP4/VP9 but reject blob URLs.
        if (video.canPlayType("video/mp4") && !native) {
          native = true
          video.src = "/media/fieldbook-tour.mp4"
          return
        }
      }
      const choice = formats.shift()
      if (!choice || native) {
        window.clearTimeout(timeout)
        setStatus("failed")
        return
      }
      try {
        // WebKit's native media loader supports MP4 even on ports without blob decoding.
        if (nativeMedia) {
          native = true
          const path = "/media/fieldbook-tour.mp4"
          const info = await fetch(path, { method: "HEAD", signal, credentials: "omit" })
          if (!info.ok || !info.headers.get("content-type")?.startsWith("video/")) throw new Error()
          if (!signal.aborted) video.src = path
          return
        }
        const response = await fetch("/media/fieldbook-tour." + choice.file, { signal, credentials: "omit" })
        if (!response.ok || !response.headers.get("content-type")?.startsWith("video/")) throw new Error()
        const data = await response.blob()
        if (signal.aborted) return
        objectUrl = URL.createObjectURL(data)
        video.src = objectUrl
      } catch {
        if (!signal.aborted) void load()
      }
    }
    video.addEventListener("loadedmetadata", loaded)
    video.addEventListener("error", load)
    void load()
    return () => {
      controller.abort()
      window.clearTimeout(timeout)
      video.removeEventListener("loadedmetadata", loaded)
      video.removeEventListener("error", load)
      video.pause()
      video.removeAttribute("src")
      video.load()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [nativeMedia, revision])

  const playLabel = playing ? "暂停" : position >= duration ? "重播" : "播放"
  return (
    <>
      <div className="tour-screen">
        <video className="promo-video" ref={player} playsInline muted aria-describedby={captions ? "tour-caption" : undefined}
          preload="metadata" aria-label="从足迹地图到行程明信片"
          onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
          onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}>
          {!nativeMedia && <track kind="captions" label="简体中文" srcLang="zh-CN" src="/media/fieldbook-tour.vtt" />}
        </video>
        {position === 0 && !playing && <img className="tour-cover" src="/media/fieldbook-cover.webp" alt="" />}
        {status === "ready" && <button className="tour-hit" type="button" tabIndex={-1}
          onClick={toggle} aria-label={playLabel + "画面"}>
          {!playing && (position === 0 || position >= duration) && <span><Play size={24} fill="currentColor" /></span>}
        </button>}
      </div>
      {status === "ready" && captions && <div className="tour-caption" id="tour-caption" aria-live="polite">
        {captionAt(position)}
      </div>}
      {status === "ready" && <div className="tour-controls" role="group" aria-label="速览播放控制">
        <button type="button" title={playLabel} aria-label={playLabel} onClick={toggle}>
          {playing ? <Pause /> : position >= duration ? <RotateCcw /> : <Play />}
        </button>
        <time>{timestamp(position)}</time>
        <input type="range" min="0" max={duration} step=".2" aria-label="视频进度"
          value={position} aria-valuetext={timestamp(position) + " / " + timestamp(duration)}
          onChange={event => {
            const time = event.currentTarget.valueAsNumber
            if (player.current) player.current.currentTime = time
            setPosition(time)
          }} />
        <time>{timestamp(duration)}</time>
        <button type="button" title="中文字幕" aria-label="中文字幕" aria-pressed={captions}
          onClick={() => setCaptions(value => !value)}><Captions /></button>
        <a href="/media/fieldbook-tour.mp4" download title="下载 MP4" aria-label="下载 MP4"><Download /></a>
      </div>}
      {status === "failed" ? <div className="tour-status">
        <span role="alert">视频暂时无法播放。</span>
        <a className="trip-action" href="/media/fieldbook-tour.mp4" download><Download size={15} />下载 MP4</a>
        <button className="trip-action" type="button" onClick={() => {
          setStatus("loading")
          setRevision(revision + 1)
        }}><RefreshCw size={15} />重新加载</button>
      </div> : <p className="tour-note" role="status">
        {status === "loading" ? "正在加载视频…" : <>实景图片与地形署名见「隐私说明」。<a href="/media/fieldbook-tour.vtt" download>下载中文字幕</a></>}
      </p>}
    </>
  )
}
