import { createContext, useContext, useMemo, useSyncExternalStore } from "react"
import { createNotebook } from "@/lib/notebook"

export function useProfileNotebook(id: string) {
  const store = useMemo(() => createNotebook(id), [id])
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
  return { ...snapshot, toggleSaved: store.toggleSaved, toggleTask: store.toggleTask }
}

export const NotebookContext = createContext<(ReturnType<typeof useProfileNotebook> & {
  openRoute: (id: string, days?: number) => void
}) | null>(null)

export function useNotebook() {
  const notebook = useContext(NotebookContext)
  if (!notebook) throw new Error("NotebookContext is missing")
  return notebook
}
