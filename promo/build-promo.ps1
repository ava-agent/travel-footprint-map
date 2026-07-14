$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$mediaDir = Join-Path $root "public\media"
New-Item -ItemType Directory -Force -Path $mediaDir | Out-Null

ffmpeg -y `
  -loop 1 -framerate 24 -t 4 -i "output\playwright\product-top.png" `
  -i "output\playwright\map-interaction.mp4" `
  -i "promo\source\travel-transition.mp4" `
  -loop 1 -framerate 24 -t 4 -i "output\playwright\product-workbench.png" `
  -loop 1 -framerate 24 -t 4 -i "output\playwright\product-boundary-element.png" `
  -/filter_complex "promo\promo-filter.txt" `
  -map "[outv]" `
  -an `
  -c:v libx264 `
  -preset medium `
  -crf 21 `
  -pix_fmt yuv420p `
  -movflags +faststart `
  "public\media\travel-footprint-promo.mp4"

if ($LASTEXITCODE -ne 0) {
  throw "Promo video composition failed."
}

ffmpeg -y `
  -ss 1 `
  -i "public\media\travel-footprint-promo.mp4" `
  -frames:v 1 `
  -vf "scale=1280:720" `
  -c:v libwebp `
  -quality 84 `
  "public\media\travel-footprint-poster.webp"

if ($LASTEXITCODE -ne 0) {
  throw "Promo poster generation failed."
}

ffmpeg -y `
  -i "promo\source\travel-transition.png" `
  -vf "scale=1600:-2" `
  -c:v libwebp `
  -quality 82 `
  "public\media\travel-journey.webp"

if ($LASTEXITCODE -ne 0) {
  throw "Travel still optimization failed."
}

ffmpeg -y `
  -i "output\playwright\product-top.png" `
  -vf "crop=38:38:104:10,scale=64:64:flags=lanczos" `
  -frames:v 1 `
  -update 1 `
  "public\media\travel-footprint-icon.png"

if ($LASTEXITCODE -ne 0) {
  throw "Favicon generation failed."
}

Get-ChildItem $mediaDir -File |
  Select-Object Name, Length, LastWriteTime
