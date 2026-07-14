import {
  ArrowRight,
  Bot,
  Cloud,
  Database,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react"

const boundarySteps = [
  {
    title: "浏览器工作台",
    detail: "偏好、候选状态、足迹聚合",
    icon: UserRound,
  },
  {
    title: "Cloudflare Pages",
    detail: "来源校验、限流、敏感字段拦截",
    icon: Cloud,
  },
  {
    title: "受保护的 Ark Relay",
    detail: "服务端密钥与流式转发",
    icon: ShieldCheck,
  },
  {
    title: "Ark Agent Plan",
    detail: "只接收摘要，返回结构化建议",
    icon: Bot,
  },
] as const

export default function DataBoundaryDiagram() {
  return (
    <section
      className="content-section boundary-section"
      data-testid="data-boundary-diagram"
      id="boundary"
    >
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Data boundary</p>
          <h2>从个人足迹到公开建议</h2>
        </div>
        <p>精确坐标、地址、账号和私人备注止步于浏览器边界。</p>
      </div>

      <div className="boundary-flow" aria-label="旅行建议脱敏数据流">
        {boundarySteps.map((step, index) => {
          const Icon = step.icon

          return (
            <div className="boundary-flow-item" key={step.title}>
              <article className="boundary-node">
                <Icon aria-hidden="true" />
                <div>
                  <b>{step.title}</b>
                  <span>{step.detail}</span>
                </div>
              </article>
              {index < boundarySteps.length - 1 ? (
                <ArrowRight className="boundary-arrow" aria-hidden="true" />
              ) : null}
            </div>
          )
        })}
      </div>

      <div className="boundary-rails">
        <div className="boundary-denied">
          <LockKeyhole aria-hidden="true" />
          <div>
            <b>不离开设备</b>
            <span>精确坐标 · 原始地址 · 账号标识 · 私人备注 · 原始轨迹</span>
          </div>
        </div>
        <div className="boundary-future">
          <Database aria-hidden="true" />
          <div>
            <small>多用户阶段</small>
            <b>Supabase Auth + Postgres + RLS</b>
            <span>每位用户只读取和修改自己的足迹与候选状态。</span>
          </div>
        </div>
      </div>
    </section>
  )
}
