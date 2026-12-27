import { footprintPoints, type FootprintPoint } from "@/data/travel-report"

type Coordinate = [number, number]

export const MAP_ASPECT = 0.86
export const MAX_ZOOM = 24

// The complete bounds include the southern islands, not just the visited points.
export const MAP_BOUNDS: [Coordinate, Coordinate] = [[73, 3], [136, 54]]
const [southwest, northeast] = MAP_BOUNDS
const spanX = northeast[0] - southwest[0]
const spanY = northeast[1] - southwest[1]

export function mapView(width: number, height: number, points: FootprintPoint[], focus?: FootprintPoint) {
  const size = Math.min(width - 24, (height - 20) * spanX * MAP_ASPECT / spanY)
  const nationalCenter: Coordinate = [
    southwest[0] + spanX / 2,
    southwest[1] + spanY / 2,
  ]
  if (!points.length || (points === footprintPoints && !focus)) {
    return { center: nationalCenter, zoom: 1, size }
  }
  const x = points.map((point) => point.coordinates[0])
  const y = points.map((point) => point.coordinates[1])
  const center: Coordinate = [
    (Math.min(...x) + Math.max(...x)) / 2,
    (Math.min(...y) + Math.max(...y)) / 2,
  ]
  // Reserve room for the breadcrumb, zoom buttons and the selected point label.
  const innerWidth = Math.max(140, width - (width < 500 ? 112 : 142))
  const innerHeight = Math.max(180, height - (width < 500 ? 112 : 136))
  const zoom = points.length === 1 ? 5 : Math.min(
    (innerWidth * spanX) / (size * (Math.max(...x) - Math.min(...x))),
    (innerHeight * spanX * MAP_ASPECT) / (size * (Math.max(...y) - Math.min(...y))),
    MAX_ZOOM,
  )
  return focus
    ? { center: focus.coordinates, zoom: Math.min(MAX_ZOOM, Math.max(6, zoom * 1.65)), size }
    : { center, zoom: Math.max(1, zoom), size }
}

export function findFootprints(query: string, region: string | null, source = footprintPoints) {
  const normalized = query.trim().replace(/市$/, "")
  if (query.trim()) {
    if (!normalized) return []
    return source.filter(({ name, region }) =>
      name.includes(normalized) || region.includes(normalized),
    )
  }
  return region ? source.filter((point) => point.region === region) : source
}

export function isChinaBoundary(json: unknown) {
  if (!json || typeof json !== "object") return false
  const { type, features } = json as { type?: unknown; features?: unknown }
  if (type !== "FeatureCollection" || !Array.isArray(features) || features.length < 34) return false
  const names = new Set<string>()
  for (const feature of features) {
    const geometry = feature?.geometry
    if (feature?.type !== "Feature" || typeof feature.properties?.name !== "string" ||
      !["MultiPolygon", "Polygon"].includes(geometry?.type) ||
      !Array.isArray(geometry.coordinates) || !geometry.coordinates.length) return false
    if (feature.properties.name) names.add(feature.properties.name)
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates
    for (const polygon of polygons) {
      if (!Array.isArray(polygon) || !polygon.length) return false
      for (const ring of polygon) {
        if (!Array.isArray(ring) || ring.length < 4 || ring.some((point) =>
          !Array.isArray(point) || !Number.isFinite(point[0]) || !Number.isFinite(point[1]),
        )) return false
      }
    }
  }
  return names.size >= 34
}
