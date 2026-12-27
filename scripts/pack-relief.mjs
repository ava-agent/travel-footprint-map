import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import sharp from "sharp"

// These public-domain rasters are in geographic coordinates, not Web Mercator.
// https://naturalearth.s3.amazonaws.com/50m_raster/HYP_50M_SR.zip
const files = {
  HYP_50M_SR: "18320396c1ec7d9dc6096fcd288543e9b5e02811be87459761eb6a069e57714f",
  SR_50M: "aff6ec6905554ed489087edf46e61cbf68c810fe99f2a1d2cddda7e986a540a2",
}
const source = process.argv[2] || "output/terrain-hyp/HYP_50M_SR"
const dest = process.argv[3] || "public/media/terrain.webp"
const file = await readFile(source + ".tif")
const world = (await readFile(source + ".tfw", "utf8")).trim().split(/\s+/).map(Number)
const expected = [1/30, 0, 0, -1/30, -180 + 1/60, 90 - 1/60]
assert.ok(expected.every((value, i) => Math.abs(value - world[i]) < 1e-8))
assert.equal(createHash("sha256").update(file).digest("hex"), files[source.split(/[\\/]/).at(-1)])
const raster = sharp(file)
const { width, height } = await raster.metadata()
assert.deepEqual([width, height], [10800, 5400])
if (process.argv.includes("--library")) {
  const world = await sharp(file).resize(4320, 2160).webp({ quality: 80, effort: 5 })
    .toFile("public/terrain/earth.webp")
  console.log("World", world.width, world.height, world.size)
  const delta = await readFile("output/terrain-hyp/ESA_WorldCover_10m_2021_v200_N30E120_Map.tif")
  assert.equal(createHash("sha256").update(delta).digest("hex"), "f3859c80b7bd8d61a82f0adafee02378d418a2f1bafe32d8229b84301329c814")
  // Recolour the categorical 1:8 GeoTIFF overview before downsampling.
  const pixelColors = new Map([
    [0x000000, 0x9bd5e5], [0x0064c8, 0x91cce0], [0x0096a0, 0x87c8bd],
    [0x006400, 0x89ba91], [0xfa0000, 0xe5dac9], [0xffbb22, 0xbbd6a6],
    [0xffff4c, 0xc6e1b1], [0xf096ff, 0xd4e6bc], [0xb4b4b4, 0xefe6d7],
  ])
  const { data, info } = await sharp(delta, { page: 3 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  assert.deepEqual([info.width, info.height, info.channels], [4500, 4500, 3])
  for (let i = 0; i < data.length; i += 3) {
    const color = pixelColors.get(data.readUIntBE(i, 3))
    data.writeUIntBE(color ?? 0xd6e4c8, i, 3)
  }
  const local = await sharp(data, { raw: { width: 4500, height: 4500, channels: 3 } })
    .resize(2250, 2250).webp({ quality: 83, effort: 5 }).toFile("public/terrain/delta.webp")
  console.log("Yangtze delta", local.width, local.height, local.size)
  process.exit(0)
}
// Full map bounds: 73-136 E, 3-54 N. Edges, not pixel centers.
const result = await raster.extract({
  left: (180 + 73) * 30, top: (90 - 54) * 30,
  width: (136 - 73) * 30, height: (54 - 3) * 30,
}).webp({ quality: 87, effort: 6 }).toFile(dest)
console.log(dest, result.width, result.height, result.size)
