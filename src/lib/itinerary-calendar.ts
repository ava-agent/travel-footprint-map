import ICAL from "ical.js"
import { tripEditions } from "@/data/trip-editions"
import { planDays, tripDate } from "@/lib/itinerary"

// No account data, coordinates, alarms, attendees, or remote URLs in the calendar.
export function itineraryCalendar(id: string, days: number, start: string, now = new Date()) {
  if (!tripDate(start)) throw new RangeError("请选择有效的出发日期。")
  const rows = planDays(id, days)
  const calendar = new ICAL.Component("vcalendar")
  calendar.addPropertyWithValue("version", "2.0")
  calendar.addPropertyWithValue("prodid", "-//Travel Footprint//Trip Calendar 1.0//ZH")
  calendar.addPropertyWithValue("calscale", "GREGORIAN")
  rows.forEach(({ title, plan }, index) => {
    const event = new ICAL.Event()
    event.uid = `${id}-${start}-${index + 1}@travel-footprint.local`
    event.startDate = ICAL.Time.fromDateString(tripDate(start, index))
    event.endDate = ICAL.Time.fromDateString(tripDate(start, index + 1))
    event.summary = "第 " + (index + 1) + " 天 · " + title
    event.description = tripEditions[id].title + "\n" + plan
    event.component.addPropertyWithValue("dtstamp", ICAL.Time.fromJSDate(now, true))
    event.component.addPropertyWithValue("class", "PRIVATE")
    event.component.addPropertyWithValue("transp", "TRANSPARENT")
    calendar.addSubcomponent(event.component)
  })
  return calendar.toString() + "\r\n"
}
