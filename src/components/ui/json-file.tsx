import { useState, type ChangeEventHandler } from "react"
import { FileUp } from "lucide-react"

export default function JsonFile({ label, disabled, onChange }: {
  label: string
  disabled?: boolean
  onChange: ChangeEventHandler<HTMLInputElement>
}) {
  const [name, setName] = useState("")
  return <label>{label}
    <span className="json-file">
      <input type="file" aria-label={label} accept=".json,application/json" disabled={disabled}
        onChange={event => {
          setName(event.currentTarget.files?.[0]?.name ?? "")
          onChange(event)
        }} />
      <span aria-hidden="true"><FileUp size={16} />选择文件</span>
      <span aria-hidden="true" title={name}>{name || "未选择文件"}</span>
    </span>
  </label>
}
