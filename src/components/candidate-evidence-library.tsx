import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react"

import {
  deltaActivities,
  domesticCandidates,
  domesticRouteSummaries,
  globalTypes,
  neighborCountries,
  neighborRouteSummaries,
  type RouteSummary,
  type TravelCard,
} from "@/data/travel-report"

type EvidenceView = "domestic" | "neighbors" | "gaps" | "local"

type AccentStyle = CSSProperties & { "--type-accent": string }

const views: Array<{ id: EvidenceView; label: string }> = [
  { id: "domestic", label: "国内深度" },
  { id: "neighbors", label: "周边启动" },
  { id: "gaps", label: "体验缺口" },
  { id: "local", label: "短途补给" },
]

function RouteList({ routes }: { routes: RouteSummary[] }) {
  return (
    <ul className="route-list">
      {routes.map((route) => (
        <li key={route.title}>
          <b>{route.title}</b>
          <span>{route.detail}</span>
        </li>
      ))}
    </ul>
  )
}

function ScoreDots({ value }: { value: number }) {
  return (
    <span className="score" aria-label={`${value} / 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={index < value ? "active" : undefined} />
      ))}
    </span>
  )
}

function TravelCardGrid({ cards }: { cards: TravelCard[] }) {
  return (
    <div className="card-grid compact">
      {cards.map((card) => (
        <article className="report-card" key={card.title}>
          <div className="card-meta">
            <span>{card.meta}</span>
            <b>{card.tag}</b>
          </div>
          <h3>{card.title}</h3>
          <p>{card.description}</p>
        </article>
      ))}
    </div>
  )
}

function EvidencePanel({ view }: { view: EvidenceView }) {
  if (view === "domestic") {
    return (
      <>
        <RouteList routes={domesticRouteSummaries} />
        <div className="candidate-grid">
          {domesticCandidates.map((candidate) => (
            <article className="candidate-card" key={candidate.title}>
              <div className="candidate-top">
                <span>{candidate.duration}</span>
                <b>{candidate.tag}</b>
              </div>
              <h3>{candidate.title}</h3>
              <p>{candidate.places}</p>
              <div className="candidate-scores">
                <span>难度 <ScoreDots value={candidate.difficulty} /></span>
                <span>新鲜 <ScoreDots value={candidate.freshness} /></span>
              </div>
            </article>
          ))}
        </div>
      </>
    )
  }

  if (view === "neighbors") {
    return (
      <>
        <RouteList routes={neighborRouteSummaries} />
        <TravelCardGrid cards={neighborCountries} />
      </>
    )
  }

  if (view === "gaps") {
    return (
      <div className="type-grid">
        {globalTypes.map((type) => (
          <article
            className="type-block"
            key={type.title}
            style={{ "--type-accent": type.accent } as AccentStyle}
          >
            <div>
              <small>{type.count} 个方向</small>
              <h3>{type.title}</h3>
              <p>{type.description}</p>
            </div>
            <ul>
              {type.items.map((item) => (
                <li key={item.title}>
                  <b>{item.title}</b>
                  <span>{item.detail}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    )
  }

  return <TravelCardGrid cards={deltaActivities} />
}

export default function CandidateEvidenceLibrary() {
  const [view, setView] = useState<EvidenceView>("domestic")
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) => {
    let nextIndex = currentIndex

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % views.length
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + views.length) % views.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = views.length - 1
    } else {
      return
    }

    event.preventDefault()
    setView(views[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section className="content-section evidence-section" id="evidence">
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Evidence library</p>
          <h2>候选证据库</h2>
        </div>
        <p>
          工作台只保留六个可比较候选；更广的路线、体验缺口和短途方向收进这里，作为补充证据而不是主流程。
        </p>
      </div>

      <div className="evidence-tabs" role="tablist" aria-label="候选证据视图">
        {views.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[index] = node
            }}
            id={`evidence-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={view === item.id}
            aria-controls="evidence-panel"
            tabIndex={view === item.id ? 0 : -1}
            onClick={() => setView(item.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        id="evidence-panel"
        className="evidence-panel"
        role="tabpanel"
        aria-labelledby={`evidence-tab-${view}`}
      >
        <EvidencePanel view={view} />
      </div>
    </section>
  )
}
