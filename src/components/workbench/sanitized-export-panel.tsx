import { useState } from "react"
import {
  Check,
  Download,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react"

import { undatedExport, type SanitizedExport } from "@/lib/travel-workbench"
import { downloadJson } from "@/lib/download-json"

interface SanitizedExportPanelProps {
  value: SanitizedExport
}

export default function SanitizedExportPanel({ value }: SanitizedExportPanelProps) {
  const [keepDates, setKeepDates] = useState(true)
  const [receipt, setReceipt] = useState<{ value: SanitizedExport; keepDates: boolean; exportedAt: string }>()
  const dated = value.footprints.some(item => item.visitedAt)
  const output = dated && !keepDates ? undatedExport(value) : value
  const exportedAt = receipt?.value === value && receipt.keepDates === keepDates ? receipt.exportedAt : value.exportedAt
  const content = JSON.stringify({ ...output, exportedAt }, null, 2)
  function download() {
    const timestamp = new Date().toISOString()
    setReceipt({ value, keepDates, exportedAt: timestamp })
    downloadJson("travel-footprint-sanitized.json", JSON.stringify({ ...output, exportedAt: timestamp }, null, 2))
  }
  return (
    <aside className="export-panel">
      <div className="workbench-panel-title">
        <ShieldCheck size={18} aria-hidden="true" />
        <div>
          <h3>脱敏导出</h3>
          <p role="status">{output.footprints.length} 条足迹 · {output.recommendations.length} 个候选</p>
        </div>
      </div>

      <div className="privacy-field-grid">
        <div>
          <span className="field-state kept"><Check size={14} />保留</span>
          <p>城市或区域、{dated && keepDates && "到访季度、"}当前偏好、候选状态和推荐分</p>
        </div>
        <div>
          <span className="field-state removed"><LockKeyhole size={14} />移除</span>
          <p>精确坐标、原始地址、账号标识、私人备注和原始轨迹</p>
        </div>
      </div>

      {dated && <div className="export-quarters">
        <label><input type="checkbox" checked={keepDates} onChange={event => setKeepDates(event.target.checked)} />
          包含到访季度
        </label>
        <p>{keepDates ? "可导回个人足迹。城市与季度的组合可能暴露行程。" : "已合并同城足迹，改按地区排列。此版本不能导回个人足迹。"}</p>
      </div>}
      <details className="export-details">
        <summary>查看完整 JSON</summary>
        <pre className="export-preview" role="region" tabIndex={0} aria-label="脱敏 JSON 内容">{content}</pre>
      </details>

      <button
        className="download-export"
        type="button"
        onClick={download}
      >
        <Download size={17} aria-hidden="true" />
        下载脱敏 JSON
      </button>
    </aside>
  )
}
