import { CalendarDays, SlidersHorizontal } from "lucide-react"

import type {
  WeekendFit,
  WorkbenchFilters,
} from "@/lib/travel-workbench"

const weekendOptions: Array<{ value: WeekendFit; label: string }> = [
  { value: "any", label: "不限" },
  { value: "good", label: "可拼假" },
  { value: "great", label: "短假优先" },
]

interface PreferenceControlsProps {
  filters: WorkbenchFilters
  onChange: <Key extends keyof WorkbenchFilters>(
    key: Key,
    value: WorkbenchFilters[Key],
  ) => void
}

function RangeControl({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="workbench-range">
      <span>
        <b>{label}</b>
        <output>{value}</output>
      </span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <small>{hint}</small>
    </label>
  )
}

export default function PreferenceControls({
  filters,
  onChange,
}: PreferenceControlsProps) {
  return (
    <section className="workbench-controls" aria-labelledby="preference-title">
      <div className="workbench-panel-title">
        <SlidersHorizontal size={18} aria-hidden="true" />
        <div>
          <h3 id="preference-title">排序偏好</h3>
          <p>数值变化会立即影响推荐分。</p>
        </div>
      </div>
      <div className="workbench-range-grid">
        <RangeControl
          label="体验新鲜度"
          hint="越高越偏向未覆盖的地貌与文化"
          value={filters.freshness}
          onChange={(value) => onChange("freshness", value)}
        />
        <RangeControl
          label="预算收紧程度"
          hint="越高越看重路线性价比"
          value={filters.budgetPressure}
          onChange={(value) => onChange("budgetPressure", value)}
        />
        <RangeControl
          label="可接受交通摩擦"
          hint="越低越偏向容易抵达的目的地"
          value={filters.transportDifficulty}
          onChange={(value) => onChange("transportDifficulty", value)}
        />
      </div>
      <div className="weekend-control">
        <span>
          <CalendarDays size={16} aria-hidden="true" />
          假期适配
        </span>
        <div role="group" aria-label="假期适配偏好">
          {weekendOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={filters.weekendFit === option.value ? "active" : undefined}
              aria-pressed={filters.weekendFit === option.value}
              onClick={() => onChange("weekendFit", option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
