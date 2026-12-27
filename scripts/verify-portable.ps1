#requires -Version 7.0
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'This test needs Windows and PowerShell 7.' }
$root = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $root 'output/portable-x64'
$archive = Join-Path $dir 'Travel-Footprint-Portable-x64.zip'
if (-not (Test-Path -LiteralPath $archive)) { throw 'Run npm run package:windows first.' }
$check = Join-Path $dir ('qa-' + [guid]::NewGuid().ToString('N'))
$pack = Join-Path $check '旅行足迹 Windows'
[IO.Compression.ZipFile]::ExtractToDirectory($archive,$pack)
foreach ($key in 'scripts/open-atlas.mjs','scripts/start-portable.mjs','Start-Atlas.cmd') {
  $original = if ($key -eq 'Start-Atlas.cmd') { 'scripts/portable/Start-Atlas.cmd' } else { $key }
  if ((Get-FileHash -LiteralPath (Join-Path $root $original)).Hash -ne (Get-FileHash -LiteralPath (Join-Path $pack $key)).Hash) {
    throw "Unexpected $key in Windows archive"
  }
}
$old = @{}
foreach ($name in 'Path','ATLAS_NO_OPEN','ATLAS_PORT','VERIFY_URL','VERIFY_AI','VERIFY_BROWSER','VERIFY_OUTPUT','VERIFY_DIST') {
  $old[$name] = [Environment]::GetEnvironmentVariable($name)
}
try {
  $start = Join-Path $pack 'Start-Atlas.cmd'
  $binary = Join-Path $pack 'runtime\node.exe'
  if (-not (Test-Path -LiteralPath $start)) { throw 'No packaged launcher' }
  if ((Get-FileHash -LiteralPath $binary).Hash -ne 'f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825') { throw 'Unexpected runtime' }
  $env:ATLAS_NO_OPEN = '1'
  $env:ATLAS_PORT = '0'
  $env:Path = "$env:SystemRoot\System32;$env:SystemRoot"
  $info = [System.Diagnostics.ProcessStartInfo]::new($env:ComSpec,'/d /c Start-Atlas.cmd')
  $info.WorkingDirectory = $pack
  $info.CreateNoWindow = $true
  $info.WindowStyle = [System.Diagnostics.ProcessWindowStyle]::Hidden
  $info.UseShellExecute = $false
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $launcher = [System.Diagnostics.Process]::Start($info)
  try {
    do {
      $read = $launcher.StandardOutput.ReadLineAsync()
      if (-not $read.Wait(12000)) {throw 'Server start timeout'}
      $line = $read.Result
      if ($null -eq $line) { throw ('Server failed: '+$launcher.StandardError.ReadToEnd()) }
      if ($line -match 'http://127\.0\.0\.1:(\d+)/') { break }
    } while ($true)
    $portNumber = $Matches[1]
    $endpoint = 'http://127.0.0.1:' + $portNumber + '/'
    $proc = @(Get-CimInstance Win32_Process -Filter ("ParentProcessId=" + $launcher.Id) | Where-Object { $_.ExecutablePath -eq $binary -and $_.CommandLine -match 'scripts\\start-portable.mjs' })
    if ($proc.Count -ne 1) {throw 'Wrong runtime'}
    Write-Host ('PASS Windows no-system-node, unicode path, bundled Node ' + (& $binary --version) + ' ' + $endpoint)
    $env:ATLAS_PORT = $portNumber
    $again = & $start
    if ($LASTEXITCODE -ne 0 -or ($again -join '') -notlike "*$endpoint*") { throw "Could not reopen $again" }
    Write-Host 'PASS reuse of same build'
    $probe = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback,0)
    $probe.Start()
    try {
      $env:ATLAS_PORT = $probe.LocalEndpoint.Port.ToString()
      $other = & $start 2>&1
      if ($LASTEXITCODE -ne 1) {throw 'Did not reject unrelated service'}
      Write-Host 'PASS refused unknown local service'
    } finally { $probe.Stop() }
    $env:ATLAS_PORT = $portNumber
    Push-Location -LiteralPath $root
    try {
      $env:VERIFY_URL = $endpoint
      $env:VERIFY_AI = '0'
      $env:VERIFY_BROWSER = 'chromium'
      foreach ($case in 'artifacts','production','workspace','offline','transfer') {
        $env:VERIFY_OUTPUT = (Join-Path $check $case)
        $env:VERIFY_DIST = Join-Path $root 'dist'
        & $binary ('scripts/verify-'+$case+'.mjs')
        if ($LASTEXITCODE -ne 0) {throw "Failed portable test: $case"}
      }
    } finally {Pop-Location}
  } finally {
    Get-CimInstance Win32_Process -Filter ("ParentProcessId=" + $launcher.Id) | Where-Object { $_.ExecutablePath -eq $binary -and $_.CommandLine -match 'scripts\\start-portable.mjs' } | ForEach-Object { Stop-Process -Id $_.ProcessId }
    if (-not $launcher.WaitForExit(8000)) { throw 'Launcher did not stop' }
  }
} finally {
  foreach ($name in $old.Keys) { [Environment]::SetEnvironmentVariable($name, $old[$name]) }
}
Write-Host "Portable checks passed: $check"
