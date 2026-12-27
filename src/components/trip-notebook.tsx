import { useRef, useState } from "react"
import { ArrowRight, Bookmark, Download, ExternalLink, MapPinned } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { useNotebook } from "@/hooks/use-notebook"
import { ideas } from "@/lib/notebook"
import { downloadText } from "@/lib/route-brief"

export function SaveIdea({ title }: { title: string }) {
  const { saved, toggleSaved } = useNotebook()
  const active = saved.has(title)
  const label = active ? "取消收藏" : "收藏"
  return (
    <button className="idea-bookmark" type="button" aria-pressed={active} aria-label={label + "：" + title}
      title={label + "：" + title} onClick={() => toggleSaved(title)}>
      <Bookmark size={18} aria-hidden="true" fill={active ? "currentColor" : "none"} />
    </button>
  )
}

export function RouteLink({ id, days }: { id: string; days?: number }) {
  const { openRoute } = useNotebook()
  return <button className="journey-link" type="button" onClick={() => openRoute(id, days)}>
    <MapPinned size={16} aria-hidden="true" />{days ? days + " 天行程" : "查看行程"}<ArrowRight size={15} aria-hidden="true" />
  </button>
}

export function SavedTrips() {
  const { saved, openRoute, warning } = useNotebook()
  const [open, setOpen] = useState(false)
  const pending = useRef<string>()
  const list = ideas.filter(item => saved.has(item.title))
  const download = () => downloadText("旅行足迹 · 我的收藏", list.map(item =>
    item.section + " | " + item.title + "\r\n" + item.detail + (item.source ? "\r\n" + item.source : "")).join("\r\n\r\n"))
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="promo-trigger saved-trigger" type="button">
          <Bookmark size={16} fill={saved.size ? "currentColor" : "none"} aria-hidden="true" />
          我的收藏 <b>{saved.size}</b>
        </button>
      </DialogTrigger>
      <DialogContent className="notebook-dialog" onCloseAutoFocus={event => {
        // Let the old focus trap unmount before handing keyboard control to a second dialog.
        if (!pending.current) return
        event.preventDefault()
        document.querySelector<HTMLButtonElement>(".saved-trigger")?.focus({ preventScroll: true })
        openRoute(pending.current)
        pending.current = undefined
      }}>
        <DialogHeader>
          <DialogTitle>我的收藏 · {list.length}</DialogTitle>
          <DialogDescription>{warning || "收藏与清单仅保存在此浏览器的当前档案中。"}</DialogDescription>
        </DialogHeader>
        {list.length ? <ul className="saved-list">
          {list.map(item => <li key={item.title}>
            <SaveIdea title={item.title} />
            <small>{item.section}</small>
            <h3>{item.title}</h3>
            <p>{item.detail}</p>
            {item.source && <a href={item.source} className="journey-link" target="_blank" rel="noreferrer">
              参考资料<ExternalLink size={13} />
            </a>}
            {item.routeId && <button className="journey-link" type="button" onClick={() => {
              pending.current = item.routeId
              setOpen(false)
            }}>查看行程<ArrowRight size={16} /></button>}
          </li>)}
        </ul> : <p>还没有收藏，去看看有哪些值得出发的地方。</p>}
        <div className="notebook-actions">
          <a href="#evidence" className="trip-action" onClick={() => setOpen(false)}>探索目的地<ArrowRight size={16} /></a>
          {list.length > 0 && <button className="trip-action primary" type="button" onClick={download}>
            <Download size={16} />下载收藏
          </button>}
        </div>
      </DialogContent>
    </Dialog>
  )
}
