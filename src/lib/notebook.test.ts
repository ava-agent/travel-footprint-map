import { afterEach, describe, expect, it, vi } from "vitest"
import { photoCredits, regionalPictures } from "@/data/gallery"
import { routeMaps } from "@/data/route-maps"
import { defaultWorkbenchFilters, workbenchCandidates } from "@/data/travel-workbench-demo"
import { createNotebook, ideas, notebookKey, readNotebook, routeIdea } from "./notebook"
import { routeBrief } from "./route-brief"
import { rankRecommendations } from "./travel-workbench"

afterEach(() => vi.unstubAllGlobals())

function browserStorage() {
  const memory = new Map<string, string>()
  const localStorage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => memory.set(key, value),
  }
  vi.stubGlobal("window", { localStorage })
  vi.stubGlobal("localStorage", localStorage)
  return memory
}

describe("route and gallery consistency", () => {
  it("maps each ranked candidate to one idea, terrain and credited photograph", () => {
    expect(ideas).toHaveLength(80)
    expect(new Set(ideas.map(item => item.title)).size).toBe(ideas.length)
    const routes = workbenchCandidates.map(item => item.id).sort()
    expect(Object.keys(routeMaps).sort()).toEqual(routes)
    expect(ideas.flatMap(item => item.routeId ? [item.routeId] : []).sort()).toEqual(routes)
    expect(photoCredits.map(item => item.id).sort()).toEqual([...routes, ...Object.values(regionalPictures)].sort())
    for (const photo of photoCredits) {
      expect(photo.author).toBeTruthy()
      expect(new URL(photo.source).hostname).toBe("commons.wikimedia.org")
      expect(new URL(photo.terms).hostname).toBe("creativecommons.org")
    }
  })

  for (const route of workbenchCandidates) {
    it("locates every stop, day and route-specific checklist for " + route.label, () => {
      const map = routeMaps[route.id]
      const [west, south, east, north] = map.bounds
      const [choice] = rankRecommendations([route], defaultWorkbenchFilters, [])
      const { advice, text } = routeBrief(route, choice, defaultWorkbenchFilters, new Set([route.id + ":2", "private:0"]))
      expect(routeIdea.get(route.id)).toBeDefined()
      expect(map.dayStops).toHaveLength(advice.routeOutline.length)
      expect(new Set(map.dayStops)).toEqual(new Set(map.stops.map((_, index) => index)))
      expect(text.match(/\[x\]/g)).toHaveLength(1)
      expect(text.match(/\[ \]/g)).toHaveLength(3)
      expect(text).not.toContain("private")
      for (const { coords: [lon, lat] } of map.stops) {
        expect(lon).toBeGreaterThan(west)
        expect(lon).toBeLessThan(east)
        expect(lat).toBeGreaterThan(south)
        expect(lat).toBeLessThan(north)
      }
    })
  }
})

describe("trip notebook", () => {
  it("ignores unknown titles, keys, duplicate IDs and arbitrary strings", () => {
    const title = ideas[0].title
    const key = "jeju-olle:0"
    const notebook = readNotebook(JSON.stringify({
      saved: [title, "private", title, { title }], checked: [key, "invalid:0", "jeju-olle:4", 1],
    }))
    expect([...notebook.saved]).toEqual([title])
    expect([...notebook.checked]).toEqual([key])
    expect(() => readNotebook("{}")).toThrow()
    expect(() => readNotebook("bad")).toThrow()
  })
  it("preserves another tab's updates when saving a new item", () => {
    const memory = browserStorage()
    const first = createNotebook("demo")
    const second = createNotebook("demo")
    first.toggleSaved(ideas[0].title)
    second.toggleSaved(ideas[1].title)
    second.toggleTask("jeju-olle:0")
    first.toggleSaved("private")
    first.toggleTask("invalid")
    const stored = readNotebook(memory.get(notebookKey("demo"))!)
    expect([...stored.saved]).toEqual(ideas.slice(0, 2).map(item => item.title))
    expect([...stored.checked]).toEqual(["jeju-olle:0"])
    expect(createNotebook("local").getSnapshot().saved.size).toBe(0)
    expect(memory.size).toBe(1)
  })
  it("retains corrupt data and makes any changes session-only", () => {
    const memory = browserStorage()
    memory.set(notebookKey("demo"), "not-json")
    const book = createNotebook("demo")
    book.toggleSaved(ideas[2].title)
    expect(book.getSnapshot().warning).toMatch(/未保存/)
    expect(book.getSnapshot().saved.size).toBe(1)
    expect(memory.get(notebookKey("demo"))).toBe("not-json")
  })
  it("never writes the cloud user's ID or saves to local storage", () => {
    const memory = browserStorage()
    const book = createNotebook("cloud:private")
    book.toggleTask("jeju-olle:2")
    book.toggleSaved(ideas[0].title)
    expect(book.getSnapshot().warning).toMatch(/不会同步/)
    expect(book.getSnapshot().checked.size).toBe(1)
    expect(createNotebook("cloud:private").getSnapshot().saved.size).toBe(0)
    expect(memory.size).toBe(0)
  })
})
