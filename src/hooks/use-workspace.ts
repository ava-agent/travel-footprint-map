import { useEffect, useRef, useState } from "react"

import { getCloud, readCloud, WorkspaceConflict, writeCloud } from "@/lib/cloud-workspace"
import { notebookKey } from "@/lib/notebook"
import { storeNewProfile, type ProfileBackup } from "@/lib/profile-backup"
import { changeVisit, type Visit } from "@/lib/visits"
import { saveWorkbenchSnapshot, WORKBENCH_STORAGE_KEY } from "@/lib/workbench-storage"
import {
  freshWorkspace, localKey, localStorageOrNull, packWorkspace, parseProfiles, profileKey,
  readProfiles, readSelection, readWorkspace, selectionKey, type Workspace,
} from "@/lib/workspace"

type Session = {
  id: string
  workspace: Workspace
  revision: string | null
  error: string
  dirty: boolean
  conflict: boolean
}
const storageError = "浏览器无法保存数据，本次修改仅在当前页面有效。"
const conflictError = "此档案已在其他页面修改。请先下载当前记录，再重新载入。"
const cloudId = (id: string) => id.startsWith("cloud:")
const storageKey = (id: string) => id === "demo" ? WORKBENCH_STORAGE_KEY : localKey(id)

function openLocal(id: string): Session {
  const storage = localStorageOrNull()
  const base = { id, dirty: false, conflict: false, error: storage ? "" : storageError }
  try {
    return { ...base, workspace: readWorkspace(storage, id), revision: storage?.getItem(storageKey(id)) ?? null }
  } catch {
    return { ...base, workspace: freshWorkspace(), revision: null, conflict: true,
      error: "档案格式异常，原记录已保留。请使用其他档案。" }
  }
}

export function useWorkspace() {
  const [session, setSession] = useState(() => openLocal(readSelection()))
  const [profiles, setProfiles] = useState(() => readProfiles(localStorageOrNull()))
  const [busy, setBusy] = useState(false)
  const [accountError, setAccountError] = useState("")
  const latest = useRef(session)
  const apply = (next: Session) => {
    latest.current = next
    setSession(next)
  }
  const cloud = cloudId(session.id)
  const demo = session.id === "demo"
  const activeName = cloud ? "云端足迹" : demo ? "示例足迹" :
    profiles.find(profile => profile.id === session.id)?.name ?? "本机足迹"

  useEffect(() => {
    const update = (event: StorageEvent) => {
      const current = latest.current
      if (event.key === profileKey || event.key === null) {
        const next = readProfiles(localStorageOrNull())
        setProfiles(next)
        if (!cloudId(current.id) && current.id !== "demo" && !next.some(item => item.id === current.id)) {
          if (current.dirty) apply({ ...current, conflict: true, error: "档案已移除，请下载待保存的足迹。" })
          else apply(openLocal("demo"))
          return
        }
      }
      if (cloudId(current.id) || (event.key && event.key !== storageKey(current.id))) return
      if (current.dirty) apply({ ...current, conflict: true, error: conflictError })
      else apply(openLocal(current.id))
    }
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current.dirty) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    window.addEventListener("storage", update)
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("storage", update)
      window.removeEventListener("beforeunload", warn)
    }
  }, [])

  function change(workspace: Workspace) {
    const current = latest.current
    const modified = { ...current, workspace, dirty: true }
    if (current.conflict || cloudId(current.id)) {
      apply(modified)
      return
    }
    const storage = localStorageOrNull()
    const key = storageKey(current.id)
    try {
      if (!storage) throw new Error()
      const removed = current.id !== "demo" && !readProfiles(storage).some(item => item.id === current.id)
      if (removed || storage.getItem(key) !== current.revision) {
        apply({ ...modified, conflict: true, error: conflictError })
        return
      }
      if (current.id === "demo") {
        if (!saveWorkbenchSnapshot(storage, workspace)) throw new Error()
      } else {
        storage.setItem(key, JSON.stringify(packWorkspace(workspace)))
      }
      apply({ ...modified, dirty: false, revision: storage.getItem(key), error: "" })
    } catch {
      apply({ ...modified, error: storageError })
    }
  }

  function mayDiscard() {
    return !latest.current.dirty || window.confirm("更改还未保存，确定放弃这些更改吗？")
  }

  function activateLocal(id: string, next = openLocal(id)) {
    try {
      localStorageOrNull()?.setItem(selectionKey, id)
    } catch {
      next.error = storageError
    }
    apply(next)
    setAccountError("")
    return true
  }

  function selectLocal(id: string) {
    if (cloudId(latest.current.id) || busy || !mayDiscard()) return false
    return activateLocal(id)
  }

  function startPersonalMap(visit: Visit) {
    if (latest.current.id !== "demo" || busy || !mayDiscard()) return false
    // Load and validate only on submit. A dismissed form must not switch profiles.
    const next = openLocal("local")
    if (next.conflict) throw new Error(next.error)
    const visits = changeVisit(next.workspace.visits, null, visit)
    activateLocal("local", next)
    change({ ...next.workspace, visits })
    return true
  }

  function saveProfile(name: string, rename: boolean, backup?: ProfileBackup) {
    if (cloud || (rename && (demo || backup)) || busy) return false
    const storage = localStorageOrNull()
    let revision: string | null
    let existing: typeof profiles
    try {
      if (!storage) throw new Error()
      revision = storage.getItem(profileKey)
      existing = parseProfiles(revision)
      if (rename && !existing.some(item => item.id === session.id)) throw new Error()
    } catch {
      setAccountError("无法读取本机档案列表，原档案未修改。")
      return false
    }
    const label = name.trim()
    if (!label || label.length > 16 || ["示例足迹", "云端足迹"].includes(label) ||
        (label === "我的足迹" && (!rename || session.id !== "local")) ||
        existing.some(profile => profile.name === label && (!rename || profile.id !== session.id))) {
      setAccountError("请使用 1 到 16 个字，且不与已有档案重名。")
      return false
    }
    if (!rename && existing.length >= 12) {
      setAccountError("本机最多保存 12 个档案。")
      return false
    }
    try {
      if (!rename && !mayDiscard()) return false
      const id = rename ? session.id : "local-" + crypto.randomUUID()
      const updated = rename
        ? existing.map(profile => profile.id === id ? { ...profile, name: label } : profile)
        : storeNewProfile(storage, id, label, existing, revision, backup)
      if (rename) storage.setItem(profileKey, JSON.stringify(updated))
      setProfiles(updated)
      return rename || activateLocal(id)
    } catch {
      setAccountError("无法保存，请检查浏览器存储空间和档案列表后重试。")
      return false
    }
  }

  function removeProfile() {
    if (cloud || demo || busy) return false
    try {
      const storage = localStorageOrNull()
      if (!storage) throw new Error()
      if (storage.getItem(localKey(session.id)) !== session.revision) {
        setAccountError("档案已发生变化，请重新载入后再确认。")
        return false
      }
      const existing = parseProfiles(storage.getItem(profileKey))
      const next = session.id === "local"
        ? existing.map(profile => profile.id === "local" ? { id: "local", name: "我的足迹" } : profile)
        : existing.filter(profile => profile.id !== session.id)
      storage.setItem(profileKey, JSON.stringify(next))
      storage.removeItem(localKey(session.id))
      storage.removeItem(notebookKey(session.id))
      setProfiles(next)
      return activateLocal("demo")
    } catch {
      setAccountError("浏览器未允许移除档案。")
      return false
    }
  }

  async function openCloud(id: string) {
    const before = latest.current
    const result = await readCloud(id)
    if (before !== latest.current && latest.current.dirty) {
      apply({ ...latest.current, error: "载入期间有新修改，已保留本页内容。" })
      return
    }
    apply({ ...result, id: "cloud:" + id, dirty: false, error: "", conflict: false })
  }

  async function login(email: string, password: string, register: boolean) {
    if (busy || !mayDiscard()) return false
    setBusy(true)
    setAccountError("")
    try {
      const { auth } = await getCloud()
      const credentials = { email: email.trim(), password }
      const { data, error } = register
        ? await auth.signUp(credentials)
        : await auth.signInWithPassword(credentials)
      if (error) {
        setAccountError(register ? "注册失败，请核对邮箱和密码要求后再试。" : "登录失败，请核对邮箱、密码或邮箱验证状态。")
        return false
      }
      if (!data.session) {
        setAccountError("请前往邮箱完成验证，然后回来登录。")
        return false
      }
      try {
        await openCloud(data.session.user.id)
      } catch (error) {
        await auth.signOut({ scope: "local" }).catch(() => undefined)
        throw error
      }
      return true
    } catch {
      setAccountError("云端暂时无法连接，原数据未修改。请稍后重试。")
      return false
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    if (busy || !mayDiscard()) return false
    setBusy(true)
    try {
      const { auth } = await getCloud()
      const { error } = await auth.signOut({ scope: "local" })
      if (error) throw error
      activateLocal("demo")
      setAccountError("")
      return true
    } catch {
      setAccountError("暂时无法退出，请重试或关闭当前页面。")
      return false
    } finally {
      setBusy(false)
    }
  }

  async function reload() {
    if (busy || !mayDiscard()) return
    if (!cloud) return apply(openLocal(session.id))
    setBusy(true)
    try {
      await openCloud(session.id.slice(6))
    } catch {
      apply({ ...latest.current, error: "无法载入云端版本，当前记录已保留。" })
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (busy || !cloud || !session.dirty || session.conflict) return
    setBusy(true)
    try {
      const revision = await writeCloud(session.id.slice(6), session.revision, session.workspace)
      // Edits made while the request was in flight still need to be saved.
      apply({ ...latest.current, revision, dirty: latest.current.workspace !== session.workspace, error: "" })
    } catch (error) {
      const conflict = error instanceof WorkspaceConflict
      apply({ ...latest.current, conflict, error: conflict ? error.message : "保存失败，更改仍在本页，请重试。" })
    } finally {
      setBusy(false)
    }
  }

  return { ...session, demo, cloud, busy, activeName, profiles, accountError, change,
    selectLocal, startPersonalMap, saveProfile, removeProfile, login, logout, save, reload, clearError: () => setAccountError("") }
}
