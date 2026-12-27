@echo off
setlocal
pushd "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js 22 or newer is required. See https://nodejs.org/
  pause
  popd
  exit /b 1
)
node scripts/open-atlas.mjs --open
if errorlevel 1 pause
popd
