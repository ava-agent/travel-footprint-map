import { useEffect, useMemo, useRef, useState } from "react"
import {
  EffectScatterChart,
  type EffectScatterSeriesOption,
} from "echarts/charts"
import {
  GeoComponent,
  TooltipComponent,
  type GeoComponentOption,
  type TooltipComponentOption,
} from "echarts/components"
import * as echarts from "echarts/core"
import type { ComposeOption } from "echarts/core"
import { CanvasRenderer } from "echarts/renderers"

import { footprintPoints } from "@/data/travel-report"

echarts.use([GeoComponent, TooltipComponent, EffectScatterChart, CanvasRenderer])

const CHINA_MAP_NAME = "travel-footprint-china"

type ChinaMapOption = ComposeOption<
  GeoComponentOption | TooltipComponentOption | EffectScatterSeriesOption
>

type RegisterMapPayload = Parameters<typeof echarts.registerMap>[1]

type FootprintSeriesDatum = {
  name: string
  region: string
  value: [number, number, number]
  itemStyle: {
    color: string
  }
}

type ChinaFootprintMapProps = {
  selectedRegion: string | null
}

let chinaMapRegistered = false

const getRegionCenter = (regionName: string | null): [number, number] | undefined => {
  if (!regionName) {
    return undefined
  }

  const regionPoints = footprintPoints.filter((point) => point.region === regionName)
  if (!regionPoints.length) {
    return undefined
  }

  const [longitudeTotal, latitudeTotal] = regionPoints.reduce(
    ([longitude, latitude], point) => [
      longitude + point.coordinates[0],
      latitude + point.coordinates[1],
    ],
    [0, 0],
  )

  return [longitudeTotal / regionPoints.length, latitudeTotal / regionPoints.length]
}

const mapTooltipFormatter: TooltipComponentOption["formatter"] = (params) => {
  const point = Array.isArray(params) ? params[0] : params
  const data = point.data as FootprintSeriesDatum | undefined

  if (!data) {
    return ""
  }

  const [longitude, latitude] = data.value

  return [
    `<strong>${data.name}</strong>`,
    `${data.region}`,
    `代表坐标 ${longitude.toFixed(2)}, ${latitude.toFixed(2)}`,
    "公开脱敏粒度，不含具体行程证据",
  ].join("<br />")
}

export default function ChinaFootprintMap({ selectedRegion }: ChinaFootprintMapProps) {
  const chartRef = useRef<HTMLDivElement>(null)
  const chartInstanceRef = useRef<echarts.EChartsType | null>(null)
  const [mapState, setMapState] = useState<"loading" | "ready" | "error">(
    chinaMapRegistered ? "ready" : "loading",
  )

  useEffect(() => {
    let cancelled = false

    if (chinaMapRegistered) {
      setMapState("ready")
      return undefined
    }

    fetch("/china.json")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`china.json ${response.status}`)
        }

        return response.json() as Promise<RegisterMapPayload>
      })
      .then((geoJson) => {
        if (!chinaMapRegistered) {
          echarts.registerMap(CHINA_MAP_NAME, geoJson)
          chinaMapRegistered = true
        }

        if (!cancelled) {
          setMapState("ready")
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMapState("error")
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const activePoints = useMemo(
    () =>
      selectedRegion
        ? footprintPoints.filter((point) => point.region === selectedRegion)
        : footprintPoints,
    [selectedRegion],
  )

  const seriesData = useMemo<FootprintSeriesDatum[]>(
    () =>
      activePoints.map((point) => ({
        name: point.name,
        region: point.region,
        value: point.value,
        itemStyle: {
          color: point.color,
        },
      })),
    [activePoints],
  )

  const selectedCenter = useMemo(() => getRegionCenter(selectedRegion), [selectedRegion])

  const mapOption = useMemo<ChinaMapOption>(
    () => ({
      tooltip: {
        trigger: "item",
        borderWidth: 0,
        backgroundColor: "rgba(12, 18, 24, 0.94)",
        borderRadius: 8,
        padding: [9, 11],
        textStyle: {
          color: "#eef4f6",
          fontSize: 13,
          lineHeight: 21,
        },
        formatter: mapTooltipFormatter,
      },
      geo: {
        map: CHINA_MAP_NAME,
        roam: false,
        top: 12,
        right: 8,
        bottom: 18,
        left: 8,
        aspectScale: 0.82,
        center: selectedCenter,
        zoom: selectedRegion ? 1.42 : 1,
        itemStyle: {
          areaColor: "#15212b",
          borderColor: "rgba(132, 164, 178, 0.46)",
          borderWidth: 0.8,
        },
        emphasis: {
          label: {
            show: false,
          },
          itemStyle: {
            areaColor: "#1f3440",
          },
        },
        select: {
          disabled: true,
        },
      },
      series: [
        {
          name: selectedRegion ?? "已去足迹",
          type: "effectScatter",
          coordinateSystem: "geo",
          data: seriesData,
          symbolSize: selectedRegion ? 9 : 7,
          rippleEffect: {
            brushType: "stroke",
            scale: selectedRegion ? 3.5 : 3.1,
            period: 4.2,
          },
          label: {
            show: false,
          },
          zlevel: 2,
        },
      ],
    }),
    [selectedCenter, selectedRegion, seriesData],
  )

  useEffect(() => {
    if (mapState !== "ready" || !chartRef.current) {
      return undefined
    }

    const chart = chartInstanceRef.current ?? echarts.init(chartRef.current)
    chartInstanceRef.current = chart
    chart.setOption(mapOption, true)

    const handleResize = () => {
      chart.resize()
    }

    window.addEventListener("resize", handleResize)
    const resizeObserver =
      "ResizeObserver" in window ? new ResizeObserver(handleResize) : null
    resizeObserver?.observe(chartRef.current)
    window.setTimeout(handleResize, 0)

    return () => {
      window.removeEventListener("resize", handleResize)
      resizeObserver?.disconnect()
    }
  }, [mapOption, mapState])

  useEffect(() => {
    return () => {
      chartInstanceRef.current?.dispose()
      chartInstanceRef.current = null
    }
  }, [])

  if (mapState !== "ready") {
    return (
      <div className="map-loading" aria-busy={mapState === "loading"}>
        <div>
          <b>{mapState === "loading" ? "正在加载真实中国底图" : "真实地图加载失败"}</b>
          <span>
            {mapState === "loading"
              ? "从本地 china.json 读取省级边界后绘制足迹点。"
              : "请确认 public/china.json 可被当前站点访问。"}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={chartRef}
      className="real-china-map"
      role="img"
      aria-label={
        selectedRegion
          ? `${selectedRegion}真实地图足迹点`
          : "真实中国地图足迹点"
      }
    />
  )
}
