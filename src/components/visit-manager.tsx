import { useMemo, useState, type FormEvent } from "react"
import { Check, ChevronLeft, FileUp, MapPin, PencilLine, Plus, Search, Trash2 } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import JsonFile from "@/components/ui/json-file"
import { currentQuarter, findLocations, locationById, previewImport, quarterLabel, visitKey, type Visit } from "@/lib/visits"

type Page = "records" | "edit" | "remove" | "import"

export default function VisitManager({ workbench, start, close, initialQuery = "" }: {
  workbench: TravelWorkbench; start: Page; close: (saved?: boolean) => void; initialQuery?: string
}) {
  const [page, setPage] = useState(start)
  const [original, setOriginal] = useState<Visit | null>(null)
  const [placeId, setPlaceId] = useState("")
  const [query, setQuery] = useState(initialQuery)
  const [quarter, setQuarter] = useState(currentQuarter)
  const [error, setError] = useState("")
  const [fileText, setFileText] = useState("")
  const preview = useMemo(() => {
    if (!fileText) return null
    try {
      return previewImport(fileText, workbench.visits)
    } catch (e) {
      return { error: e instanceof Error ? e.message : "文件无法识别。" }
    }
  }, [fileText, workbench.visits])
  const { visits, session, editVisit } = workbench
  const places = useMemo(() => findLocations(query), [query])
  const place = locationById.get(placeId)
  const year = Number(quarter.slice(0, 4))
  const lastYear = new Date().getFullYear()
  const editing = page === "edit"

  function navigate(target: Page, record: Visit | null = null) {
    setError("")
    setFileText("")
    setOriginal(record)
    setQuery("")
    setQuarter(record?.quarter ?? currentQuarter())
    setPlaceId(record?.placeId ?? "")
    setPage(target)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    try {
      if (editing && !place) {
        if (query && places.length) setPlaceId(places[0].id)
        else setError("请先选择地点。")
        return
      }
      if (!editVisit(original, editing ? { placeId, quarter } : null)) return
      if (start === "edit" && !original) close(true)
      else navigate("records")
    } catch (e) {
      setError(e instanceof Error ? e.message : "暂时无法保存。")
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) close() }}>
      <DialogContent className="trip-dialog">
        <DialogHeader>
          <DialogTitle>{page === "records" ? "足迹记录" : page === "import" ? "导入足迹" : page === "remove" ? "删除足迹" : original ? "编辑足迹" : "添加足迹"}</DialogTitle>
          <DialogDescription>
            {session.demo
              ? <>保存到本机档案「{session.profiles.find(profile => profile.id === "local")?.name ?? "我的足迹"}」，不含示例足迹。</>
              : <>{session.activeName} · {session.cloud ? "云端账号" : "本机档案"} · {visits.length} 条记录</>}
          </DialogDescription>
        </DialogHeader>
        {page === "records" ? (
          <>
            <div className="trip-actions">
              <button type="button" className="trip-action" onClick={() => navigate("import")}><FileUp size={17} />导入足迹</button>
              <button type="button" className="trip-action primary" onClick={() => navigate("edit")}><Plus size={17} />添加足迹</button>
            </div>
            {!visits.length ? <p className="trip-tip">尚无足迹。</p> :
              <div className="visit-records">
                {visits.map(record => {
                  const city = locationById.get(record.placeId)!
                  const title = city.name + " " + quarterLabel(record.quarter)
                  return (
                    <div className="visit-record" key={visitKey(record)}>
                      <MapPin size={17} />
                      <div><b>{city.name}</b><small>{quarterLabel(record.quarter)}</small></div>
                      <button type="button" aria-label={"编辑" + title} title="编辑足迹" onClick={() => navigate("edit", record)}><PencilLine size={17} /></button>
                      <button type="button" aria-label={"删除" + title} title="删除足迹" onClick={() => navigate("remove", record)}><Trash2 size={17} /></button>
                    </div>
                  )
                })}
              </div>}
          </>
        ) : page === "import" ? (
          <div className="trip-form">
            <JsonFile label="脱敏 JSON 文件" onChange={async e => {
              const input = e.currentTarget
              const file = input.files?.[0]
              setError("")
              setFileText("")
              if (!file) return
              if (file.size > 1024 * 1024 || !file.size) return setError("请选择 1 MB 以内的非空 JSON 文件。")
              try {
                const value = await file.text()
                if (input.files?.[0] === file) setFileText(value)
              } catch {
                if (input.files?.[0] === file) setError("无法读取此文件。")
              }
            }} />
            <p className="trip-tip">仅合并个人档案的地点与季度。无日期的示例、未知地点及未来季度会被跳过。</p>
            {error && <p role="alert">{error}</p>}
            {preview && ("error" in preview ? <p role="alert">{preview.error}</p> :
              <p role="status">新增 {preview.next.length} 条 · 重复 {preview.duplicates} 条 · 跳过 {preview.skipped} 条</p>)}
            <div className="trip-actions">
              <button type="button" className="trip-action" onClick={() => navigate("records")}>取消</button>
              <button type="button" className="trip-action primary" disabled={!preview || "error" in preview || !preview.next.length}
                onClick={() => {
                  if (!preview || "error" in preview || !preview.next.length) return
                  session.change({ ...session.workspace, visits: [...visits, ...preview.next].sort((a, b) => b.quarter.localeCompare(a.quarter)) })
                  navigate("records")
                }}>确认合并</button>
            </div>
          </div>
        ) : (
          <form className="trip-form" onSubmit={submit}>
            {editing ? (
              <>
                <label className="trip-search">
                  <Search size={17} aria-hidden="true" />
                  <input autoComplete="off" aria-label="查找城市或地区" placeholder="搜索城市或省份" type="search"
                    value={query} onChange={e => { setQuery(e.target.value); setPlaceId(""); setError("") }} />
                </label>
                <div className="visit-locations" role="group" aria-label="地点列表">
                  {places.map(city => (
                    <button type="button" key={city.id} aria-pressed={placeId === city.id} onClick={() => { setPlaceId(city.id); setError("") }}>
                      {city.name}{city.province !== city.name && <small>{city.province}</small>}
                      {placeId === city.id && <Check size={16} />}
                    </button>
                  ))}
                  {!places.length && <p className="trip-tip">没有找到地点，请尝试所在城市或省份。</p>}
                </div>
                <div className="visit-selection" aria-live="polite"><MapPin size={16} />{place?.name ?? "尚未选择地点"}</div>
                <div className="quarter-select">
                  <label>年份
                    <select value={year} onChange={e => {
                      const next = e.target.value + quarter.slice(4)
                      setQuarter(next > currentQuarter() ? currentQuarter() : next)
                    }}>
                      {Array.from({ length: lastYear - 1899 }, (_, i) => <option key={i} value={lastYear - i}>{lastYear - i} 年</option>)}
                    </select>
                  </label>
                  <label>季度
                    <select value={quarter} onChange={e => setQuarter(e.target.value)}>
                      {["1 至 3 月", "4 至 6 月", "7 至 9 月", "10 至 12 月"].map((label, i) => {
                        const key = year + "-Q" + (i + 1)
                        return <option value={key} key={key} disabled={key > currentQuarter()}>第 {i + 1} 季度 · {label}</option>
                      })}
                    </select>
                  </label>
                </div>
              </>
            ) : <p>确认删除 {place?.name}（{quarterLabel(quarter)}）的足迹吗？</p>}
            {error && <p role="alert">{error}</p>}
            <div className="trip-actions">
              <button type="button" className="trip-action" onClick={() => start === "edit" ? close() : navigate("records")}>
                <ChevronLeft size={15} />取消
              </button>
              <button className={"trip-action " + (editing ? "primary" : "danger")} type="submit">
                {editing ? <Check size={17} /> : <Trash2 size={16} />}{editing ? "保存足迹" : "确认删除"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
