import { useState } from "react"
import { Columns2 } from "lucide-react"
import type { TravelWorkbench } from "@/hooks/use-travel-workbench"
import { scoreWeights } from "@/lib/travel-workbench"

const dimensions = [
  ["freshness", "新鲜度"],
  ["access", "交通便利"],
  ["weekendFit", "假期适配"],
  ["budget", "预算友好"],
  ["value", "体验价值"],
] as const

export default function DestinationComparison({ workbench }: { workbench: TravelWorkbench }) {
  const { ranked, candidateById, filters } = workbench
  const [choice, setChoice] = useState(["", ""])
  const pool = ranked.filter((item) => item.status !== "visited")
  if (pool.length < 2) return null
  const left = pool.find(({ id }) => id === choice[0]) ?? pool[0]
  const right = pool.find(({ id }) => id === choice[1] && id !== left.id) ?? pool.find(({ id }) => id !== left.id)!
  const pair = [left, right]
  const weights = scoreWeights(filters)
  const lead = pair.map((item, index) => {
    const other = pair[1 - index]
    const advantages = dimensions.map(([key, label]) => ({
      label, gain: (item.scores[key] - other.scores[key]) * weights[key],
    })).sort((a, b) => b.gain - a.gain)
    return advantages[0].gain > 0 ? item.label.split(" · ")[0] + "胜在" + advantages[0].label : ""
  }).filter(Boolean)
  const update = (index: number, value: string) => {
    const other = pair[1 - index].id === value ? pair[index].id : pair[1 - index].id
    setChoice(index === 0 ? [value, other] : [other, value])
  }
  return (
    <details className="comparison">
      <summary><Columns2 size={17} aria-hidden="true" />路线对比<span>{left.label.split(" · ")[0]} / {right.label.split(" · ")[0]}</span></summary>
      <div className="compare-choices">
        {pair.map((item, index) => (
          <label key={index}>
            {index === 0 ? "路线 A" : "路线 B"}
            <select value={item.id} onChange={(event) => update(index, event.target.value)}>
              {pool.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
        ))}
        {(choice[0] || choice[1]) && <button type="button" onClick={() => setChoice(["", ""])}>跟随前两名</button>}
      </div>
      {!!lead.length && <p className="comparison-lead">{lead.join("，")}。</p>}
      <table aria-label="路线分项对比">
        <thead>
          <tr>
            <th scope="col">比较项</th>
            {pair.map((item) => <th key={item.id} scope="col">{item.label}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row">参考天数</th>{pair.map((item) => <td key={item.id}>{candidateById.get(item.id)?.duration}</td>)}</tr>
          {pair.some(item => item.revisitAdjustment) && (
            <tr><th scope="row">同省重访调整</th>{pair.map(item => <td key={item.id}>{item.revisitAdjustment ? "-" + item.revisitAdjustment : 0} 分</td>)}</tr>
          )}
          {dimensions.map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{label} <small>权重 {(weights[key] * 100).toFixed(1)}%</small></th>
              {pair.map((item, index) => (
                <td key={item.id}>
                  <meter value={item.scores[key]} max={100} aria-label={label} />
                  {item.scores[key] > pair[1 - index].scores[key] ? <b>{item.scores[key]}</b> : item.scores[key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row">匹配度</th>{pair.map((item) => <td key={item.id}>{item.totalScore} 分</td>)}</tr>
        </tfoot>
      </table>
    </details>
  )
}
