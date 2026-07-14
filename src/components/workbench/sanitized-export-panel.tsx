import {
  Check,
  Download,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react"

import type { SanitizedExport } from "@/lib/travel-workbench"

interface SanitizedExportPanelProps {
  value: SanitizedExport
}

function downloadJson(value: SanitizedExport) {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = "travel-footprint-sanitized.json"
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export default function SanitizedExportPanel({ value }: SanitizedExportPanelProps) {
  return (
    <aside className="export-panel">
      <div className="workbench-panel-title">
        <ShieldCheck size={18} aria-hidden="true" />
        <div>
          <h3>脱敏导出预览</h3>
          <p>{value.footprints.length} 条足迹 · {value.recommendations.length} 个候选</p>
        </div>
      </div>

      <div className="privacy-field-grid">
        <div>
          <span className="field-state kept"><Check size={14} />保留</span>
          <p>城市/区域、季度、当前偏好、候选状态和推荐分</p>
        </div>
        <div>
          <span className="field-state removed"><LockKeyhole size={14} />移除</span>
          <p>精确坐标、原始地址、账号标识、私人备注和原始轨迹</p>
        </div>
      </div>

      <pre className="export-preview" aria-label="脱敏 JSON 示例">{JSON.stringify(
        {
          privacyBoundary: "已移除可识别个人行程的字段",
          preferences: value.preferences,
          footprint: value.footprints[0],
          recommendation: value.recommendations[0],
        },
        null,
        2,
      )}</pre>

      <button
        className="download-export"
        type="button"
        onClick={() => downloadJson(value)}
      >
        <Download size={17} aria-hidden="true" />
        下载脱敏 JSON
      </button>
    </aside>
  )
}
