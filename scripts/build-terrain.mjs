import { execFile } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { promisify } from "node:util"
import sharp from "sharp"
import { routeMaps } from "../src/data/route-maps.ts"
import { terrainExtent } from "../src/data/terrain-extent.ts"

const run = promisify(execFile)
const cache = new URL("../output/dem/", import.meta.url)
const target = new URL("../public/terrain/", import.meta.url)
await mkdir(cache, { recursive: true })
await mkdir(target, { recursive: true })

// Terrarium PNGs carry numerical elevations. Do not color-correct the channels.
async function elevations(z, x, y) {
  const file = new URL([z,x,y].join("-") + ".png", cache)
  let bytes = await readFile(file).catch(() => null)
  if (!bytes) {
    const url = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + [z,x,y].join("/") + ".png"
    const { stdout } = await run("curl", ["-fsSL", "--max-time", "30", "--retry", "3", url], {
      encoding: "buffer", maxBuffer: 2e6, windowsHide: true,
    })
    bytes = stdout
  }
  const { data, info } = await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true})
  if (info.width !== 256 || info.height !== 256 || info.channels !== 3) throw new Error("Invalid DEM tile")
  await writeFile(file, bytes)
  const heights = new Float32Array(65536)
  for (let i = 0; i < heights.length; i++) heights[i] = data[i*3]*256 + data[i*3+1] + data[i*3+2]/256 - 32768
  return heights
}

const radians = Math.PI / 180
const tileX = lon => (lon + 180) / 360
const tileY = lat => (1 - Math.asinh(Math.tan(lat * radians)) / Math.PI) / 2
const mix = (a,b,w) => a+(b-a)*w
const clamp = (value, min=0, max=1) => Math.max(min,Math.min(max,value))

async function loadGrid(z, [west,south,east,north]) {
  const n = 2**z
  const tiles = new Map()
  const pending = []
  for (let y = Math.floor(tileY(north)*n-.01); y <= Math.floor(tileY(south)*n+.01); y++) {
    for (let x = Math.floor(tileX(west)*n-.01); x <= Math.floor(tileX(east)*n+.01); x++) pending.push([x,y])
  }
  console.log("Sampling", pending.length, "tiles, zoom",z)
  async function worker(){
    while (pending.length) {
      const [x,y] = pending.shift()
      tiles.set(y*n+x, await elevations(z,x,y))
    }
  }
  await Promise.all(Array.from({length:4},worker))
  const point = (x,y) => tiles.get((y>>8)*n+(x>>8))[(y&255)*256+(x&255)]
  return (lon,lat) => {
    const x = tileX(lon)*n*256-.5, y = tileY(lat)*n*256-.5
    const u=Math.floor(x), v=Math.floor(y)
    return mix(mix(point(u,v),point(u+1,v),x-u),mix(point(u,v+1),point(u+1,v+1),x-u),y-v)
  }
}

const colors = [
  [-12000,125,185,213],[-2000,148,203,222],[-180,165,215,228],[-1,194,231,233],
  [0,189,219,178],[180,176,208,162],[760,151,196,154],[1400,198,208,156],
  [2500,224,211,173],[4300,221,204,177],[5200,236,227,211],[6500,252,252,249],[9500,255,255,255],
]

async function build(name,z,bounds,width,height) {
  const [west,south,east,north] = bounds
  const sample = await loadGrid(z,bounds)
  if (name==="asia") {
    const probes = [[91.1,29.65],[104.06,30.65],[121.47,31.23],[127,22]].map(p=>Math.round(sample(...p)))
    console.log("Elevation checks: Lhasa, Chengdu, Shanghai, sea (m)",probes)
    if (!(probes[0]>3200 && probes[1]<920 && probes[2]<120 && probes[3]<0)) throw new Error("Bad DEM registration")
  }
  const dx=(east-west)/width, dy=(north-south)/height
  const grid = new Float32Array(width*height)
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    grid[y*width+x]=sample(west+(x+.5)*dx,north-(y+.5)*dy)
  }
  const pixels=Buffer.alloc(width*height*3)
  for(let y=0;y<height;y++){
    const meters=111320*dx*Math.cos((north-y*dy)*radians)
    for(let x=0;x<width;x++){
      const k=y*width+x
      const v=grid[k]
      let stop=1
      while(v>colors[stop][0])stop++
      const lo=colors[stop-1],hi=colors[stop]
      const t=clamp((v-lo[0])/(hi[0]-lo[0]))
      const slopeX=grid[y*width+Math.min(x+1,width-1)]-grid[y*width+Math.max(x-1,0)]
      const slopeY=grid[Math.min(y+1,height-1)*width+x]-grid[Math.max(y-1,0)*width+x]
      const daylight=clamp((slopeX/meters+slopeY/(111320*dy))*(z===5?1.95:1.1),-1,1)
      const shade=daylight*(v<0?7:54)
      for(let c=0;c<3;c++) pixels[k*3+c]=clamp(Math.round(mix(lo[c+1],hi[c+1],t)+shade),0,255)
    }
  }
  let raster=sharp(pixels,{raw:{width,height,channels:3}})
  if(name==="asia"){
    const geo=JSON.parse(await readFile(new URL("../public/china.json",import.meta.url),"utf8"))
    const ring=points=>"M"+points.map(([x,y])=>((x-west)/dx).toFixed(2)+","+((north-y)/dy).toFixed(2)).join("L")+"Z"
    const outline=geo.features.filter(f=>f.properties.name).flatMap(({geometry:g})=>g.type==="Polygon"?[g.coordinates]:g.coordinates)
      .map(polygon=>'<path fill-rule="evenodd" d="'+polygon.map(ring).join("")+'"/>').join("")
    const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><g fill="#ffffff" stroke="#ffffff" stroke-width="1.2">'+outline+'</g></svg>')
    const inside=await sharp(mask).extractChannel("alpha").raw().toBuffer()
    for(let k=0;k<grid.length;k++){
      if(grid[k]<0)continue
      const fade=.12+.7*(1-inside[k]/255)
      for(let c=0;c<3;c++)pixels[k*3+c]=mix(pixels[k*3+c],[247,247,236][c],fade)
    }
    raster=sharp(pixels,{raw:{width,height,channels:3}})
  }
  const blob=await raster.webp({quality:name==="asia"?83:78,effort:5}).toBuffer()
  await writeFile(new URL(name+".webp",target),blob)
  console.log(name,width,height,blob.length,"bytes")
}

if (!process.argv.includes("--routes")) await build("asia",5,terrainExtent.bounds,terrainExtent.width,terrainExtent.height)
if (!process.argv.includes("--overview")) for(const [id,route] of Object.entries(routeMaps)){
  await build(id,route.zoom,route.bounds,1000,700)
}
