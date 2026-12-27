import { readFileSync } from "node:fs"
import ICAL from "ical.js"
import { describe, expect, it } from "vitest"

import { workbenchCandidates } from "@/data/destinations"
import { tripEditions } from "@/data/trip-editions"
import { dayList, planDays, tripDate } from "./itinerary"
import { itineraryCalendar } from "./itinerary-calendar"

describe("day-by-day trip editions", () => {
  it("matches the public duration limits and has one local illustration per route", () => {
    expect(Object.keys(tripEditions).sort()).toEqual(workbenchCandidates.map(({ id }) => id).sort())
    for (const { id, duration } of workbenchCandidates) {
      const { min, max, print } = tripEditions[id]
      expect(duration).toBe(`${min}-${max} 天`)
      expect(readFileSync("public/media/" + print + ".webp").toString("ascii", 8, 12)).toBe("WEBP")
    }
  })

  for (const [id, edition] of Object.entries(tripEditions)) {
    for (let days = edition.min; days <= edition.max; days++) {
      it(`exports ${id} as a private, date-only, ${days}-day schedule`, () => {
        const first = days % 2 ? "2028-02-28" : "2027-12-30"
        const expected = new Date(first + "T00:00:00Z")
        const stamped = new Date("2026-09-02T09:08:07Z")
        const rows = planDays(id, days)
        expect(rows).toHaveLength(days)
        expect(rows[days - 1].title).toContain("返程")
        expect(new Set(rows.map(row => row.title)).size).toBe(days)
        const notes = dayList(id, days)
        expect(notes).not.toContain(first)
        const raw = itineraryCalendar(id, days, first, stamped)
        expect(raw).toMatch(/DTSTAMP:20260902T090807Z\r\n/)
        expect(raw).not.toMatch(/https?:|ATTENDEE|VALARM|ORGANIZER|GEO:|@example|visitedAt|placeId|profile|季度|档案/i)
        expect(raw.endsWith("END:VCALENDAR\r\n")).toBe(true)
        const cal = new ICAL.Component(ICAL.parse(raw))
        const events = cal.getAllSubcomponents("vevent").map(event => new ICAL.Event(event))
        expect(events).toHaveLength(days)
        expect(new Set(events.map(event => event.uid)).size).toBe(days)
        for (const [index, event] of events.entries()) {
          expect(event.startDate.isDate && event.endDate.isDate).toBe(true)
          expect(event.startDate.toString()).toBe(expected.toISOString().slice(0, 10))
          expected.setUTCDate(expected.getUTCDate() + 1)
          expect(event.endDate.toString()).toBe(expected.toISOString().slice(0, 10))
          expect(event.component.getFirstPropertyValue("class")).toBe("PRIVATE")
          expect(event.component.getFirstPropertyValue("transp")).toBe("TRANSPARENT")
          expect(event.summary).toContain(rows[index].title)
          expect(event.description).toContain(rows[index].plan)
          expect(notes).toContain(rows[index].plan)
        }
      })
    }
  }

  it("keeps optional sections out of short breaks", () => {
    const has = (id: string, n: number, title: string) => planDays(id, n).some(item => item.title.includes(title))
    expect(has("uzbekistan-silk-road", 8, "希瓦")).toBe(false)
    expect(has("uzbekistan-silk-road", 10, "希瓦")).toBe(true)
    expect(has("jingmai-wengding", 6, "翁丁")).toBe(false)
    expect(has("western-sichuan", 7, "措普沟")).toBe(false)
    expect(has("western-sichuan", 8, "措普沟")).toBe(true)
  })

  it("does not normalize invalid dates or unknown trip inputs", () => {
    for (const date of ["", "2027-02-29", "2026-04-31", "2026-13-02", "1900-02-29", "2027-04-25\r\nURL:"]) {
      expect(() => itineraryCalendar("jeju-olle", 5, date)).toThrow(RangeError)
    }
    expect(tripDate("2099-12-31", 1)).toBe("2100-01-01")
    expect(tripDate("2028-02-28", 1)).toBe("2028-02-29")
    expect(tripDate("2028-02-28", 2)).toBe("2028-03-01")
    expect(() => planDays("toString", 5)).toThrow(RangeError)
    expect(() => planDays("jeju-olle", 4.5)).toThrow(RangeError)
    expect(() => planDays("jeju-olle", 7)).toThrow(RangeError)
  })
})
