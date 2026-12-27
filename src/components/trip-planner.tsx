import { useEffect, useRef, useState } from "react"
import { ArrowLeft, CalendarPlus, CalendarDays, Check, Copy, Download, FileText, ImageDown, ZoomIn, ZoomOut } from "lucide-react"
import { tripEditions } from "@/data/trip-editions"
import { dayList, planDays, tripDate } from "@/lib/itinerary"
import { itineraryPostcard } from "@/lib/itinerary-postcard"
import { downloadText } from "@/lib/route-brief"

function CalendarFile({ id, days, start }: { id: string; days: number; start: string }) {
  const [href, setHref] = useState("")
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!tripDate(start)) return
    let active = true
    let url: string | undefined
    import("@/lib/itinerary-calendar").then(({ itineraryCalendar }) => {
      if (!active) return
      const text = itineraryCalendar(id, days, start)
      url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }))
      setHref(url)
    }).catch(() => { if (active) setFailed(true) })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, days, start])
  return (
    <>
      {href ? (
        <a className="trip-action primary" href={href} download={tripEditions[id].title + ".ics"}>
          <CalendarPlus size={16} />下载日历
        </a>
      ) : (
        <button type="button" className="trip-action" disabled title="选择出发日期后可下载日历">
          <CalendarPlus size={16} />下载日历
        </button>
      )}
      {failed && <p role="alert">日历生成失败，请重新选择日期或下载文本。</p>}
    </>
  )
}

function Postcard({ id, days, back }: { id: string; days: number; back: () => void }) {
  const [print, setPrint] = useState("")
  const [error, setError] = useState(false)
  const [zoom, setZoom] = useState(false)
  const download = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const button = download.current
    if (button?.getClientRects().length) button.focus({ preventScroll: true })
  }, [print])
  useEffect(() => {
    let active = true
    itineraryPostcard(id, days).then(
      result => { if (active) setPrint(result) },
      () => { if (active) setError(true) },
    )
    return () => { active = false }
  }, [id, days])
  const title = tripEditions[id].title
  return (
    <div className="print-view">
      <div className="postcard-actions">
        <div>
          <small>行程明信片 · {days} 天</small>
          <h3>{title}</h3>
          <p>包含每日安排，不含出发日期和个人足迹。</p>
        </div>
        <button type="button" onClick={back} className="trip-action"><ArrowLeft size={16} />返回日程</button>
        {print && <>
          <button className="trip-action zoom-print" type="button" aria-pressed={zoom}
            aria-label={zoom ? "查看全图" : "放大明信片"} title={zoom ? "查看全图" : "放大明信片"} onClick={() => setZoom(!zoom)}>
            {zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
          </button>
          <a ref={download} href={print} className="trip-action primary" download={title + " · " + days + "天.png"}>
            <Download size={16} />下载明信片
          </a>
        </>}
      </div>
      <div className={"postcard-frame" + (zoom ? " zoomed" : "")} tabIndex={zoom ? 0 : undefined}
        role="region" aria-label="明信片预览">
        {error ? <p role="alert">无法生成明信片，请返回日程重试或下载文本。</p> :
          print ? <img src={print} alt={title + "行程明信片，不含出发日期"} /> :
            <p role="status">正在制作明信片…</p>}
      </div>
    </div>
  )
}

function CopyDays({ id, days }: { id: string; days: number }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle")
  return (
    <>
      <button type="button" className="trip-action" onClick={async () => {
        try {
          await navigator.clipboard.writeText(dayList(id, days))
          setState("done")
        } catch {
          setState("failed")
        }
      }}>
        {state === "done" ? <><Check size={16} />已复制</> : <><Copy size={16} />复制日程</>}
      </button>
      {state === "failed" && <p role="status">未获得剪贴板权限，可下载文本。</p>}
    </>
  )
}

export default function TripPlanner({ id, initialDays }: { id: string; initialDays?: number }) {
  const edition = tripEditions[id]
  const [days, setDays] = useState(initialDays ?? edition.min)
  const [start, setStart] = useState("")
  const [preview, setPreview] = useState(false)
  const printButton = useRef<HTMLButtonElement>(null)
  const [missingArt, setMissingArt] = useState(false)
  const dates = tripDate(start)
  const rows = planDays(id, days)
  const range = Array.from({ length: edition.max - edition.min + 1 }, (_, index) => edition.min + index)
  const exportKey = id + ":" + days
  if (preview) return <Postcard id={id} days={days} back={() => {
    setPreview(false)
    requestAnimationFrame(() => printButton.current?.focus())
  }} />
  return (
    <div className="plan-body trip-planner">
      <section className="planner-settings" aria-label="定制行程">
        {!missingArt && <figure>
          <img src={"/media/" + edition.print + ".webp"} width={1080} height={540} alt={edition.title + "意境插画"}
            onError={() => setMissingArt(true)} />
          <figcaption>意境插画</figcaption>
        </figure>}
        <h3>{edition.title}</h3>
        <div className="plan-length" role="group" aria-label="出行天数">
          {range.map(length => <button key={length} type="button" aria-pressed={days === length}
            onClick={() => setDays(length)}>{length} 天</button>)}
        </div>
        <div className="plan-date">
          <label><CalendarDays size={16} />出发日期
            <input type="date" autoComplete="off" min="1900-01-01" max="2099-12-31"
              value={start} onChange={event => setStart(event.target.value)} />
          </label>
          {start && !dates && <p role="alert">请选择 1900 至 2099 年间的有效日期。</p>}
        </div>
        <div className="planner-tools">
          <CalendarFile key={"calendar:" + exportKey + start} id={id} days={days} start={start} />
          <button className="trip-action" type="button" ref={printButton} onClick={() => setPreview(true)}>
            <ImageDown size={16} />行程明信片
          </button>
          <CopyDays key={"copy:" + exportKey} id={id} days={days} />
          <button className="trip-action" type="button" onClick={() => downloadText(edition.title + " · " + days + "天", dayList(id, days))}>
            <FileText size={16} />下载文本
          </button>
        </div>
        <p className="planner-note">日期选填，仅写入下载的日历。明信片和文本不含日期与个人足迹。</p>
      </section>
      <section className="itinerary-view" aria-label="每日安排">
        <h3 aria-live="polite">{days} 天行程
          {dates && <span>{dates.replace(/-/g, ".")} 至 {tripDate(start, days - 1).replace(/-/g, ".")}</span>}
        </h3>
        <ol>
            {rows.map(({ title, plan }, index) => {
              const date = tripDate(start, index)
              return <li key={index}>
                <b>第 {index + 1} 天{date && <time dateTime={date}>{date.slice(5).replace("-", "/")}</time>}</b>
                <div><strong>{title}</strong><p>{plan}</p></div>
              </li>
            })}
        </ol>
      </section>
    </div>
  )
}
