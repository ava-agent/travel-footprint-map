import { lazy, Suspense, useMemo, useState, type CSSProperties } from "react"
import { Play } from "lucide-react"

import CandidateEvidenceLibrary from "@/components/candidate-evidence-library"
import DataBoundaryDiagram from "@/components/data-boundary-diagram"
import TravelDecisionWorkbench from "@/components/travel-decision-workbench"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  footprintPoints,
  privacyNotes,
  regions,
} from "@/data/travel-report"

const ChinaFootprintMap = lazy(() => import("@/components/china-footprint-map"))

type RegionStyle = CSSProperties & { "--region-color": string }

function SectionHead({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="section-head">
      <div>
        <p className="section-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      <p>{description}</p>
    </div>
  )
}

export default function PublicTravelReport() {
  const [selectedRegion, setSelectedRegion] = useState<string | null>("长三角生活圈")
  const selectedRegionData = useMemo(
    () => regions.find((region) => region.name === selectedRegion) ?? null,
    [selectedRegion],
  )
  const selectedPointCount = selectedRegionData?.count ?? footprintPoints.length

  return (
    <main className="report-page">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="旅行足迹首页">
          <span className="brand-mark" aria-hidden="true" />
          <span>旅行足迹</span>
        </a>
        <nav className="nav-links" aria-label="产品导航">
          <a href="#footprint">足迹地图</a>
          <a href="#workbench">决策工作台</a>
          <a href="#evidence">候选证据</a>
          <a href="#boundary">数据边界</a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div>
          <p className="hero-date">Private footprint, public decision</p>
          <h1>旅行足迹</h1>
          <p className="hero-value">把去过的地方，变成下一站的答案。</p>
          <p className="lead">
            先用真实地图看见体验覆盖，再按新鲜度、预算和交通摩擦重排候选；只有城市/区域级摘要会进入 AI，精确坐标与私人记录始终留在边界之外。
          </p>
          <div className="privacy-row" aria-label="脱敏说明">
            {privacyNotes.map((note) => <span key={note}>{note}</span>)}
          </div>
        </div>

        <aside className="hero-aside" aria-label="当前决策摘要">
          <p>当前首选</p>
          <b>山西古建 · 黑神话线</b>
          <dl className="hero-signal-list">
            <div><dt>公开足迹</dt><dd>90</dd></div>
            <div><dt>可比较候选</dt><dd>6</dd></div>
            <div><dt>数据粒度</dt><dd>城市 / 区域</dd></div>
          </dl>
          <div className="hero-actions">
            <a href="#workbench">开始决策</a>
            <Dialog>
              <DialogTrigger asChild>
                <button className="promo-trigger" type="button">
                  <Play aria-hidden="true" />
                  播放 20 秒速览
                </button>
              </DialogTrigger>
              <DialogContent className="promo-dialog" data-testid="promo-dialog">
                <DialogHeader>
                  <DialogTitle>Travel Footprint</DialogTitle>
                  <DialogDescription className="sr-only">
                    真实地图、动态推荐与脱敏数据边界产品速览。
                  </DialogDescription>
                </DialogHeader>
                <video
                  className="promo-video"
                  controls
                  playsInline
                  preload="metadata"
                  poster="/media/travel-footprint-poster.webp"
                >
                  <source src="/media/travel-footprint-promo.mp4" type="video/mp4" />
                </video>
              </DialogContent>
            </Dialog>
          </div>
        </aside>
      </section>

      <section className="content-section" id="footprint">
        <SectionHead
          eyebrow="Footprint coverage"
          title="真实足迹地图"
          description="本地中国省级 GeoJSON 承载 90 个城市/区域代表点。它表达体验覆盖，不复原精确轨迹。"
        />
        <div className="footprint-layout">
          <div className="map-panel real-map-panel">
            <div className="map-panel-head">
              <div>
                <h3>真实中国足迹图</h3>
                <p>
                  {selectedRegionData
                    ? `${selectedRegionData.name} · ${selectedRegionData.count} 个代表点`
                    : `全国公开足迹 · ${footprintPoints.length} 个代表点`}
                </p>
              </div>
              <button
                className="map-reset-button"
                type="button"
                aria-pressed={selectedRegion === null}
                onClick={() => setSelectedRegion(null)}
              >
                全部区域
              </button>
            </div>
            <Suspense
              fallback={
                <div className="map-loading" aria-busy="true">
                  <div>
                    <b>正在准备真实地图引擎</b>
                    <span>ECharts 地图模块按需加载，主页面会先呈现。</span>
                  </div>
                </div>
              }
            >
              <ChinaFootprintMap selectedRegion={selectedRegion} />
            </Suspense>
            <div className="map-caption-grid">
              <p>真实省级底图 · {selectedPointCount} 个脱敏代表点</p>
              <p>点击区域组聚焦；点位不代表住址或原始轨迹。</p>
            </div>
          </div>

          <aside className="region-panel">
            <div className="region-panel-head">
              <div>
                <h3>区域组</h3>
                <p>选择一个区域查看覆盖密度。</p>
              </div>
              <b>{selectedPointCount}</b>
            </div>
            <div className="region-list">
              {regions.map((region) => (
                <div
                  key={region.name}
                  style={{ "--region-color": region.color } as RegionStyle}
                >
                  <button
                    className={`region-pill${selectedRegion === region.name ? " active" : ""}`}
                    type="button"
                    aria-pressed={selectedRegion === region.name}
                    onClick={() => setSelectedRegion((current) =>
                      current === region.name ? null : region.name)}
                  >
                    <span>{region.name}</span>
                    <b>{region.count}</b>
                  </button>
                  {selectedRegion === region.name && (
                    <p className="region-cities">{region.cities.join(" · ")}</p>
                  )}
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <TravelDecisionWorkbench />
      <CandidateEvidenceLibrary />
      <DataBoundaryDiagram />

      <footer className="report-footer">
        <b>公开脱敏边界：</b>
        只展示城市/区域级足迹、偏好与候选方向；不包含原始证据、精确时间线、账号、密钥、私人备注或可反推出个人行程的字段。
      </footer>
    </main>
  )
}
