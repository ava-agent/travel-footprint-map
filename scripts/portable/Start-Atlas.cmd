@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "runtime\node.exe" (
  echo Missing runtime. Extract the entire Travel Footprint ZIP first.
  pause
  popd
  exit /b 1
)
set "NODE_OPTIONS="
set "NODE_PATH="
set "PATH=%SystemRoot%\System32;%SystemRoot%"
"runtime\node.exe" "scripts\start-portable.mjs" --open
set "atlasExit=%errorlevel%"
if not "%atlasExit%"=="0" if not defined ATLAS_NO_OPEN pause
popd
exit /b %atlasExit%
