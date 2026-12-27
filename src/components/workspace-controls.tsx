import { useState, type FormEvent } from "react"
import { Archive, Check, ChevronDown, CircleUserRound, Cloud, CloudUpload, List, LogOut, PencilLine, Plus, RefreshCw, Trash2, UserPlus } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import VisitManager from "@/components/visit-manager"
import ProfileTransfer from "@/components/profile-transfer"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import { cloudEnabled } from "@/lib/cloud-workspace"
import "@/workspace.css"

type View = "profiles" | "create" | "rename" | "delete" | "signin" | "register" | "transfer"

function AccountDialog({ session, close }: { session: TravelWorkbench["session"]; close: () => void }) {
  const [view, setView] = useState<View>("profiles")
  const [name, setName] = useState("")
  const signUp = view === "register"
  const localForm = view === "create" || view === "rename"
  const removeLabel = session.id === "local" ? "清空档案" : "删除档案"
  const titles = { profiles: "切换档案", create: "新建本机档案", rename: "修改档案名称", delete: removeLabel, signin: "登录云端账号", register: "注册云端账号", transfer: "备份与恢复" }
  const switchView = (next: View) => {
    session.clearError()
    setName(next === "rename" ? session.activeName : "")
    setView(next)
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (localForm) {
      if (session.saveProfile(name, view === "rename")) close()
      return
    }
    const form = new FormData(e.currentTarget)
    if (await session.login(String(form.get("email")), String(form.get("password")), signUp)) close()
  }
  return (
    <Dialog open onOpenChange={open => { if (!open && !session.busy) close() }}>
      <DialogContent className="trip-dialog">
        <DialogHeader>
          <DialogTitle>{titles[view]}</DialogTitle>
          <DialogDescription>{view === "transfer"
            ? "私用备份含城市编号、季度、偏好、候选状态、收藏和清单。文件未加密，请勿公开分享。"
            : session.cloud || view === "signin" || signUp
            ? "登录仅对当前页面有效。本机足迹不会自动上传，离开前请保存到云端。"
            : "本机档案保存在此浏览器，共用设备的人也能查看。清除网站数据会移除档案。"}
          </DialogDescription>
        </DialogHeader>
        {view === "transfer" ? (
          <ProfileTransfer session={session} back={() => switchView("profiles")} close={close} />
        ) : view === "delete" ? (
          <>
            <p>将永久移除「{session.activeName}」的 {session.workspace.visits.length} 条足迹、偏好、候选状态、收藏和清单进度。其他档案不受影响。</p>
            <div className="trip-actions">
              <button type="button" className="trip-action" onClick={() => switchView("profiles")}>取消</button>
              <button type="button" className="trip-action danger" onClick={() => { if (session.removeProfile()) close() }}>确认{removeLabel}</button>
            </div>
          </>
        ) : view === "profiles" ? (
          session.cloud ? (
            <button className="trip-action" type="button" disabled={session.busy} onClick={async () => { if (await session.logout()) close() }}>
              <LogOut size={16} />退出云端账号
            </button>
          ) : (
            <>
              <div className="profile-list">
                {[{ id: "demo", name: "示例足迹" }, ...session.profiles].map(({ id, name }) => (
                  <button type="button" key={id} aria-pressed={id === session.id} onClick={() => {
                    if (id === session.id || session.selectLocal(id)) close()
                  }}>
                    <CircleUserRound size={18} />{name}{id === session.id && <Check size={16} />}
                  </button>
                ))}
              </div>
              <div className="trip-actions">
                {!session.demo && <>
                  <button type="button" className="trip-action" title="重命名当前档案" aria-label="重命名当前档案" onClick={() => switchView("rename")}><PencilLine size={17} /></button>
                  <button type="button" className="trip-action" title={removeLabel} aria-label={removeLabel} onClick={() => switchView("delete")}><Trash2 size={17} /></button>
                </>}
                <button type="button" className="trip-action" onClick={() => switchView("transfer")}><Archive size={17} />备份与恢复</button>
                <button type="button" className="trip-action" onClick={() => switchView("create")}><UserPlus size={17} />新建本机档案</button>
                {cloudEnabled && <button type="button" className="trip-action primary" onClick={() => switchView("signin")}><Cloud size={17} />云端登录</button>}
              </div>
            </>
          )
        ) : (
          <form className="trip-form" onSubmit={submit}>
            {localForm ? (
              <label>档案名称<input value={name} required maxLength={16} placeholder="例如：我的周末" onChange={e => setName(e.target.value)} /></label>
            ) : (
              <>
                <label>邮箱<input type="email" name="email" autoComplete="email" required /></label>
                <label>密码<input type="password" name="password" minLength={signUp ? 8 : 1} autoComplete={signUp ? "new-password" : "current-password"} required /></label>
                <button type="button" disabled={session.busy} className="trip-link" onClick={() => switchView(signUp ? "signin" : "register")}>{signUp ? "已有账号，登录" : "注册云端账号"}</button>
              </>
            )}
            <div className="trip-actions">
              <button type="button" disabled={session.busy} className="trip-action" onClick={() => switchView("profiles")}>返回</button>
              <button type="submit" disabled={session.busy} className="trip-action primary">
                {session.busy ? "请稍候…" : view === "create" ? "创建档案" : view === "rename" ? "保存名称" : signUp ? "注册" : "登录"}
              </button>
            </div>
          </form>
        )}
        {session.accountError && <p role="alert">{session.accountError}</p>}
      </DialogContent>
    </Dialog>
  )
}

export default function WorkspaceControls({ workbench }: { workbench: TravelWorkbench }) {
  const { session } = workbench
  const [panel, setPanel] = useState<"profiles" | "edit" | "records" | null>(null)
  function close() { setPanel(null) }
  return (
    <>
      <div className="map-title-row trip-title">
        <div>
          <h2 id="map-title">{session.demo ? "足迹地图" : session.activeName}</h2>
          <p aria-live="polite">
            {!session.demo && "累计 "}
            <b>{workbench.summary.visitedCities}</b> 个城市与区域<span>·</span>
            <b>{workbench.summary.visitedRegions}</b> {session.demo ? "个区域组" : "个省级行政区"}
          </p>
        </div>
        <div className="trip-actions">
          <button className="trip-action" type="button" onClick={() => { session.clearError(); setPanel("profiles") }} title="切换档案">
            <span className="sr-only">切换档案：</span>
            <CircleUserRound size={17} />{session.demo ? "示例足迹" : session.cloud ? "云端账号" : "本机档案"}<ChevronDown size={14} />
          </button>
          {!session.demo && <button className="trip-action" type="button" onClick={() => setPanel("records")}><List size={17} />足迹记录</button>}
          <button type="button" className="trip-action primary" onClick={() => setPanel("edit")}><Plus size={17} />添加足迹</button>
        </div>
      </div>
      {(session.cloud || session.error) && <div className="trip-sync" role="status">
        <span>{session.error || (session.dirty ? "更改尚未保存到云端" : "云端档案 · 仅当前页面登录")}</span>
        {session.cloud && session.dirty && !session.conflict && <button type="button" className="trip-action primary" onClick={session.save} disabled={session.busy}><CloudUpload size={17} />保存到云端</button>}
        {(session.conflict || session.cloud) && <button className="trip-action" type="button" onClick={session.reload} disabled={session.busy}><RefreshCw size={15} />重新载入</button>}
      </div>}
      {panel === "profiles" && <AccountDialog session={session} close={close} />}
      {panel && panel !== "profiles" && (!session.demo || panel === "edit") &&
        <VisitManager key={session.id} workbench={workbench} start={panel} close={close} />}
    </>
  )
}
