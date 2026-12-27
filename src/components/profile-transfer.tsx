import { useState, type ChangeEvent } from "react"
import { Download, FileCheck, FileUp } from "lucide-react"
import { useNotebook } from "@/hooks/use-notebook"
import JsonFile from "@/components/ui/json-file"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import { downloadJson } from "@/lib/download-json"
import { parseProfileBackup, profileBackup, type ProfileBackup } from "@/lib/profile-backup"

type Props = { session: TravelWorkbench["session"]; back: () => void; close: () => void }

function Summary({ data }: { data: ProfileBackup }) {
  return <span className="transfer-counts">
    <span><b>{data.workspace.visits.length}</b> 条足迹</span>
    <span><b>{data.notebook.saved.length}</b> 项收藏</span>
    <span><b>{data.notebook.checked.length}</b> 项已勾选</span>
  </span>
}

export default function ProfileTransfer({ session, back, close }: Props) {
  const notebook = useNotebook()
  const [restore, setRestore] = useState<ProfileBackup | null>(null)
  const [error, setError] = useState("")
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)
  const active = profileBackup(session.workspace, notebook)
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    session.clearError()
    setError("")
    setRestore(null)
    if (!file) return
    if (!file.size || file.size > 1024 * 1024) {
      setError("请选择 1 MB 以内的非空备份。")
      return
    }
    setLoading(true)
    try {
      const text = await file.text()
      if (input.files?.[0] === file) setRestore(parseProfileBackup(text))
    } catch (e) {
      setError(e instanceof Error && e.name === "Error" ? e.message : "文件读取失败，请重新选择。")
    } finally { setLoading(false) }
  }

  return <form className="trip-form profile-transfer" onSubmit={event => {
    event.preventDefault()
    if (restore && !loading && session.saveProfile(name, false, restore)) close()
  }}>
    {!session.demo && <div className="transfer-current">
      <strong>当前档案 · {session.activeName}</strong>
      <Summary data={active} />
      <button type="button" className="trip-action" onClick={() =>
        downloadJson("travel-footprint-private.json", JSON.stringify(active, null, 2))}>
        <Download size={16} />下载私用备份
      </button>
    </div>}
    <JsonFile label="恢复私用备份" disabled={loading} onChange={choose} />
    {loading && <span role="status">正在读取备份…</span>}
    {error && <span role="alert">{error}</span>}
    {restore && <>
      <div className="transfer-preview" role="status">
        <strong><FileCheck size={16} />备份内容</strong>
        <Summary data={restore} />
        <span>含排序偏好和 {Object.keys(restore.workspace.statuses).length} 条候选状态。原档案保持不变。</span>
      </div>
      <label>新档案名称<input maxLength={16} required autoComplete="off" placeholder="例如：旅行手记"
        value={name} onChange={e => { setName(e.target.value); session.clearError() }} /></label>
    </>}
    <div className="trip-actions">
      <button className="trip-action" type="button" onClick={back}>返回</button>
      {restore && <button className="trip-action primary" type="submit" disabled={!name.trim() || loading}>
        <FileUp size={16} />恢复为新档案
      </button>}
    </div>
  </form>
}
