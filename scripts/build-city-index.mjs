import { readFile, writeFile } from "node:fs/promises"
import { execFileSync } from "node:child_process"

// GeoAtlas v3. Only refresh explicitly, never while a user is searching.
const base = new URL("../", import.meta.url)
const provinces = JSON.parse(await readFile(new URL("public/china.json", base), "utf8"))
const cities = []
const provincePlaces = new Set([110000, 120000, 310000, 500000, 710000, 810000, 820000])
for (const { properties: province } of provinces.features) {
  if (!province.name) continue
  const features = provincePlaces.has(province.adcode)
    ? [{ properties: province }]
    : JSON.parse(execFileSync("curl", [
      "-fsSL", "--max-time", "24", "--retry", "2",
      `https://geo.datav.aliyun.com/areas_v3/bound/${province.adcode}_full.json`,
    ], { maxBuffer: 16 * 1024 * 1024 })).features
  let count = 0
  for (const { properties: city } of features) {
    if (!city.name || !city.center || !Number.isInteger(city.adcode)) continue
    if (city.adcode !== province.adcode && city.parent.adcode !== province.adcode) {
      throw new Error(`Inconsistent parent: ${city.name}`)
    }
    const [lon, lat] = city.center.map(value => Number(value.toFixed(2)))
    if (!(lon > 73 && lon < 136 && lat > 15 && lat < 54)) throw new Error(city.name)
    cities.push([String(city.adcode), city.name, province.name, lon, lat])
    count++
  }
  if (!count) throw new Error(province.name)
  console.log(province.name, count)
}
cities.sort(([a], [b]) => a.localeCompare(b))
if (cities.length < 335 || new Set(cities.map(([id]) => id)).size !== cities.length) {
  throw new Error("Incomplete or duplicated city index")
}
await writeFile(new URL("src/data/cities.json", base), "[\n" + cities.map(row => "  " + JSON.stringify(row)).join(",\n") + "\n]\n")
console.log("Locations:", cities.length)
