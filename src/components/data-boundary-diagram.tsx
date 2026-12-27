import {
  ArrowRight,
  Bot,
  Cloud,
  Database,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react"
import { cloudEnabled } from "@/lib/cloud-workspace"
import { onlineAdvice } from "@/lib/route-brief"
import { photoCredits } from "@/data/gallery"
import OfflinePack from "@/components/offline-pack"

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
          <h2>数据与隐私</h2>
        </div>
        <p>地图使用城市或区域代表点，不请求设备定位。{onlineAdvice
          ? "生成在线简报时只发送偏好、足迹数量、首选路线和填写的问题。"
          : "路线与清单由本机生成，不发送行程或偏好给模型。"}</p>
      </div>

      {onlineAdvice && <div className="boundary-flow" aria-label="旅行建议脱敏数据流">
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
      </div>}

      <div className="boundary-rails">
        <div className="boundary-denied">
          <LockKeyhole aria-hidden="true" />
          <div>
            <b>脱敏导出可保留城市和到访季度</b>
            <span>取消季度后仅分享合并的地点、偏好与候选，不能恢复记录。省域纪念图不含城市和时间。出发日期仅写入日历，关闭行程即清除。{onlineAdvice ? "勿在简报问题中填写住址、联系方式或证件信息。" : "明信片不含个人足迹。"}</span>
          </div>
        </div>
        <div className="boundary-future">
          <Database aria-hidden="true" />
          <div>
            <b>{cloudEnabled ? "本机档案与云端账号分开保存" : "仅在本机保存"}</b>
            <span>{cloudEnabled
              ? "本机记录不自动上传。登录后主动保存的地点编号、季度、偏好和路线状态由账号权限隔离。"
              : "共用浏览器的人可查看本机档案。私用备份还保留收藏、清单和排序偏好，文件未加密。清除网站数据会移除本机记录。"}</span>
          </div>
        </div>
      </div>
      <OfflinePack />
      <p className="map-provenance" id="map-credits">
        底图与城市代表点来自 <a href="https://datav.aliyun.com/portal/school/atlas/atlas_publish" target="_blank" rel="noreferrer">阿里云 DataV.GeoAtlas</a>（高德开放平台，2021 年 5 月版），仅供学习交流。行政区划可能与当前不同。
        地形：<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">Mapzen Terrain Tiles</a>，NOAA ETOPO1、USGS GMTED2010 与 SRTM。
      </p>
      <details className="credits">
        <summary>实景照片与授权</summary>
        <p>省域纪念图的地形纹理来自 <a href="https://www.naturalearthdata.com/downloads/50m-raster-data/50m-cross-blend-hypso/" target="_blank" rel="noreferrer">Natural Earth</a>。
          首选路线、按天规划与明信片中的风景为 AI 生成的意境插画，不作实景或导航依据。</p>
        <p>照片来自 Wikimedia Commons，已转码和缩放，显示时可能裁切，各自沿用所列许可。</p>
        <ul>{photoCredits.map(photo => <li key={photo.id}>
          <a href={photo.source} target="_blank" rel="noreferrer">{photo.label}</a>
          <span>{photo.author}</span>
          <a href={photo.terms} target="_blank" rel="noreferrer">{photo.license}</a>
        </li>)}</ul>
      </details>
    </section>
  )
}
