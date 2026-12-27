import path from "path"
import { createHash } from "node:crypto"
import { readFile, readdir, writeFile } from "node:fs/promises"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"

function offlineAtlas(): Plugin {
  return {
    name: "atlas-public-cache",
    apply: "build",
    async writeBundle({ dir }) {
      if (!dir) return
      const worker = await readFile(new URL("./scripts/atlas-worker.js", import.meta.url), "utf8")
      const include = /^(?:index\.html|china\.json|assets\/[\w-]+\.(?:js|css)|(?:places|terrain)\/[\w-]+\.webp|media\/(?:jeju|jingmai|shanxi|sichuan|silk-road|yulin|terrain)\.webp|media\/travel-footprint-icon\.png)$/
      const files = (await readdir(dir, { recursive: true }))
        .map(file => file.split(path.sep).join("/")).filter(file => include.test(file)).sort()
      for (const file of ["index.html", "china.json", "terrain/asia.webp"]) {
        if (!files.includes(file)) throw new Error("Offline package missing " + file)
      }
      const version = createHash("sha256").update(worker)
      for (const file of files) version.update(file).update(await readFile(path.join(dir, file)))
      const paths = files.map(file => file === "index.html" ? "/" : "/" + file)
      await writeFile(path.join(dir, "atlas-worker.js"), worker
        .replace("__VERSION__", version.digest("hex").slice(0, 16))
        .replace("__PUBLIC_FILES__", JSON.stringify(paths)))
    },
  }
}

export default defineConfig({
  plugins: [react(), offlineAtlas()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5187,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "map-renderer", test: /node_modules[\\/]zrender[\\/]/, priority: 2 },
            { name: "map-engine", test: /node_modules[\\/]echarts[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
})
