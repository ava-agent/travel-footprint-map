import type { SupabaseClient } from "@supabase/supabase-js"
import { freshWorkspace, packWorkspace, unpackWorkspace, type Workspace } from "@/lib/workspace"

const url = import.meta.env.VITE_SUPABASE_URL ?? ""
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ""
export const cloudEnabled = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) &&
  /^sb_publishable_[\w-]+$/.test(key)

let client: Promise<SupabaseClient> | undefined
export function getCloud() {
  if (!cloudEnabled) throw new Error("尚未启用云端账号。")
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(url, key, { auth: { detectSessionInUrl: false, persistSession: false } }),
  ).catch(error => {
    client = undefined
    throw error
  })
  return client
}

export async function readCloud(id: string) {
  const supabase = await getCloud()
  const { data, error } = await supabase.from("travel_workspaces")
    .select("data,revision").eq("user_id", id).abortSignal(AbortSignal.timeout(15000)).maybeSingle()
  if (error) throw new Error("云端读取失败，尚未写入任何数据。")
  if (data && typeof data.revision !== "string") throw new Error("云端版本号异常。")
  return {
    workspace: data ? unpackWorkspace(data.data) : freshWorkspace(),
    revision: (data?.revision ?? null) as string | null,
  }
}

export class WorkspaceConflict extends Error {}

export async function writeCloud(id: string, revision: string | null, workspace: Workspace) {
  const supabase = await getCloud()
  const data = packWorkspace(workspace)
  const table = supabase.from("travel_workspaces")
  const query = revision
    ? table.update({ data }).eq("user_id", id).eq("revision", revision)
    : table.insert({ user_id: id, data })
  const result = await query.select("revision").abortSignal(AbortSignal.timeout(15000)).maybeSingle()
  if (result.error?.code === "23505" || (!result.error && !result.data)) {
    throw new WorkspaceConflict("其他设备已修改此档案。当前更改未覆盖云端，可先下载再重新载入。")
  }
  if (result.error || typeof result.data?.revision !== "string") {
    throw new Error("云端保存失败，更改仅留在此页面。")
  }
  return result.data.revision as string
}
