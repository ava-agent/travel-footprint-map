#requires -Version 7.0
param([string]$RuntimeArchive)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if (-not $IsWindows) { throw 'Package on Windows with PowerShell 7 to check the runtime signature.' }

$root = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $root 'dist'
$dir = Join-Path $root 'output/portable-x64'
$archive = Join-Path $dir 'Travel-Footprint-Portable-x64.zip'
if (Test-Path -LiteralPath $archive) { throw "An archive already exists at $archive. Move it before building a new one." }
foreach ($file in 'index.html','atlas-worker.js','china.json','terrain/asia.webp','media/fieldbook-tour.mp4') {
  if (-not (Test-Path -LiteralPath (Join-Path $dist $file) -PathType Leaf)) { throw "Build first: missing dist/$file" }
}

$files = [ordered]@{
  'scripts/start-portable.mjs' = 'scripts/start-portable.mjs'
  'scripts/open-atlas.mjs' = 'scripts/open-atlas.mjs'
  'Start-Atlas.cmd' = 'scripts/portable/Start-Atlas.cmd'
  'START-HERE.txt' = 'scripts/portable/START-HERE.txt'
  'MEDIA-CREDITS.md' = 'MEDIA-CREDITS.md'
  'THIRD-PARTY-NOTICES.txt' = 'THIRD-PARTY-NOTICES.txt'
}
foreach ($item in (Get-ChildItem -LiteralPath $dist -Recurse -Force | Sort-Object FullName)) {
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected link in dist: $item" }
  if ($item.PSIsContainer) { continue }
  $path = [IO.Path]::GetRelativePath($dist, $item.FullName).Replace('\','/')
  if ($path -cnotmatch '^(_headers|index\.html|atlas-worker\.js|china\.json|assets/[\w-]+\.(css|js)|(terrain|places)/[\w-]+\.webp|media/[\w-]+\.(webp|png|mp4|webm|vtt))$') {
    throw "Unexpected build file: $path"
  }
  $files['dist/'+$path] = 'dist/'+$path
}
[void][IO.Directory]::CreateDirectory($dir)
# Digests from https://nodejs.org/en/blog/release/v22.24.0
$name = 'node-v22.24.0-win-x64'
if (-not $RuntimeArchive) {
  $RuntimeArchive = Join-Path $dir ($name+'.zip')
  if (-not (Test-Path -LiteralPath $RuntimeArchive)) {
    Invoke-WebRequest -Uri "https://nodejs.org/dist/v22.24.0/$name.zip" -OutFile $RuntimeArchive -TimeoutSec 180
  }
}
if ((Get-FileHash -LiteralPath $RuntimeArchive -Algorithm SHA256).Hash -ne '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366') {
  throw 'Unexpected runtime archive digest. Check the official release and the download.'
}
$stage = Join-Path $dir ([Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($stage)
$node = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $RuntimeArchive).Path)
try {
  foreach ($entry in 'LICENSE','node.exe') {
    $dest = Join-Path $stage $entry
    [IO.Compression.ZipFileExtensions]::ExtractToFile($node.GetEntry("$name/$entry"),$dest)
    $files['runtime/'+$entry] = [IO.Path]::GetRelativePath($root, $dest)
  }
} finally { $node.Dispose() }
$binary = Join-Path $stage 'node.exe'
if ((Get-FileHash -LiteralPath $binary).Hash -ne 'f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825') { throw 'Unexpected runtime digest' }
$sig = Get-AuthenticodeSignature -LiteralPath $binary
if ($sig.Status.ToString() -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'CN=OpenJS Foundation,') { throw 'Runtime signature not verified' }

$tmp = Join-Path $stage 'build.zip'
$zip = [IO.Compression.ZipFile]::Open($tmp,[IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($key in $files.Keys) {
    $path = Join-Path $root $files[$key]
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$path,$key,[IO.Compression.CompressionLevel]::Optimal)
  }
} finally { $zip.Dispose() }

$check = [IO.Compression.ZipFile]::OpenRead($tmp)
try {
  if ($check.Entries.Count -ne $files.Count) { throw 'Unexpected file count' }
  foreach ($key in $files.Keys) {
    $stream = $check.GetEntry($key).Open()
    try { $digest = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash } finally { $stream.Dispose() }
    if ($digest -ne (Get-FileHash -LiteralPath (Join-Path $root $files[$key])).Hash) { throw "Mismatch: $key" }
  }
} finally { $check.Dispose() }
[IO.File]::Move($tmp,$archive)
Write-Host "Verified $($files.Count) files in $archive"
Get-FileHash -LiteralPath $archive -Algorithm SHA256 | Format-List
