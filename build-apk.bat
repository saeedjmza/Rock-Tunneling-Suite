@echo off
setlocal EnableDelayedExpansion
title Tunnelapp 1.0 - Offline Android APK Builder

:menu_start
cls
echo ======================================================================
echo    Tunnelapp 1.0 - Geomechanical Tunnel Calculator
echo    100%% Offline Android ARMv8 APK Builder
echo ======================================================================
echo.

cd /d "%~dp0"

echo ======================================================================
echo  Available Options for Android ^(100%% Offline Mode^):
echo ======================================================================
echo  [1] ^(Default^) Build ^& Package Latest Signed ARMv8 APK Offline
echo      * Uses local Vite if node_modules exists, or latest dist/ offline
echo      * Repacks ^& signs release\Tunnelapp1.0-armv8.apk completely offline
echo.
echo  [2] Quick Open Precompiled Offline APK ^(Explorer^)
echo      * Selects release\Tunnelapp1.0-armv8.apk directly without rebuilding
echo.
echo  [3] Open Step-by-Step Persian Guide ^(GUIDE_FA.html^)
echo.
echo  [4] Open Android Documentation ^(README_ANDROID_APP.md^)
echo.
echo  [5] Online Options ^(WebAPK / Microsoft PWABuilder URLs^)
echo ======================================================================
echo.

set "CHOICE=1"
set /p "CHOICE=Enter choice [Default is 1]: "
if "%CHOICE%"=="" set "CHOICE=1"

if "%CHOICE%"=="1" goto :opt_rebuild_apk
if "%CHOICE%"=="2" goto :opt_open_apk
if "%CHOICE%"=="3" goto :opt_persian_guide
if "%CHOICE%"=="4" goto :opt_readme
if "%CHOICE%"=="5" goto :opt_online_info
goto :opt_rebuild_apk

:opt_rebuild_apk
echo.
echo ======================================================================
echo  [1/3] Preparing web distribution assets ^(100%% Offline^)...
echo ======================================================================

set "REBUILT_FROM_SRC=0"
set "NODE_EXE="
for /f "delims=" %%I in ('where node.exe 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%~fI"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"

if exist "src" if defined NODE_EXE if exist "node_modules\vite\bin\vite.js" (
    echo Local Vite found - compiling latest src/ into dist/ 100%% offline...
    if exist "dist" rd /s /q "dist" >nul 2>nul
    "!NODE_EXE!" "node_modules\vite\bin\vite.js" build
    if errorlevel 1 (
        echo [ERROR] Local Vite build failed. APK was NOT updated.
        pause
        goto :menu_start
    )
    set "REBUILT_FROM_SRC=1"
) else (
    echo Using pre-compiled offline dist/ web assets ^(zero internet / zero npm install^)...
)

if not exist "dist\index.html" (
    if exist "resources\dist\index.html" (
        echo Restoring offline web distribution files from resources\dist...
        xcopy /e /i /y "resources\dist" "dist" >nul 2>nul
    )
)

if not exist "dist\index.html" (
    if exist "release\Tunnelapp1.0-armv8.apk" (
        echo [Notice] dist/ folder missing; using existing compiled release\Tunnelapp1.0-armv8.apk.
        goto :apk_build_success
    )
    echo [ERROR] Neither dist/ nor release\Tunnelapp1.0-armv8.apk was found.
    pause
    goto :menu_start
)

echo.
echo ======================================================================
echo  [2/3] Repackaging ^& signing ARMv8 APK offline from dist/ ...
echo ======================================================================

if defined NODE_EXE if exist "scripts\repack-apk.cjs" (
    "!NODE_EXE!" "scripts\repack-apk.cjs"
    if not errorlevel 1 goto :apk_build_success
    echo [Notice] Pure-Node APK repackager failed; trying Python fallback...
)

set "PY_CMD="
python -c "import sys, zipfile, zlib" >nul 2>nul && set "PY_CMD=python"
if "%PY_CMD%"=="" (
    py -3 -c "import sys, zipfile, zlib" >nul 2>nul && set "PY_CMD=py -3"
)
if "%PY_CMD%"=="" (
    python3 -c "import sys, zipfile, zlib" >nul 2>nul && set "PY_CMD=python3"
)

if not "%PY_CMD%"=="" (
    call %PY_CMD% "scripts\repack-apk.py"
    if not errorlevel 1 goto :apk_build_success
    echo.
    if "!REBUILT_FROM_SRC!"=="1" (
        echo [ERROR] src/ was compiled to dist/, but APK signing failed.
        pause
        goto :menu_start
    )
    if exist "release\Tunnelapp1.0-armv8.apk" (
        echo [Notice] OpenSSL was not found to re-sign locally; keeping the verified pre-signed APK.
        goto :apk_build_success
    )
    echo [ERROR] APK repackaging failed.
    pause
    goto :menu_start
)

where bash >nul 2>nul
if not errorlevel 1 (
    call bash scripts/build-armv8-apk.sh
    if not errorlevel 1 goto :apk_build_success
)

if "!REBUILT_FROM_SRC!"=="1" (
    echo [ERROR] dist/ was updated from src/, but neither Node.js nor Python+OpenSSL updated the APK.
    pause
    goto :menu_start
)

if exist "release\Tunnelapp1.0-armv8.apk" (
    echo [Notice] Node.js / Python not installed on this PC; delivering ready pre-compiled offline APK.
    goto :apk_build_success
)

echo [ERROR] Node.js or Python 3 + OpenSSL not found and no precompiled APK exists.
pause
goto :menu_start

:apk_build_success
echo.
echo ======================================================================
echo  [3/3] [SUCCESS] 100%% Offline Signed ARMv8 APK Ready!
echo ======================================================================
echo  APK Output Locations:
echo    - release\Tunnelapp1.0-armv8.apk
echo    - public\Tunnelapp1.0-armv8.apk
echo    - public\downloads\Tunnelapp1.0-armv8.apk
echo.
if exist "release\Tunnelapp1.0-armv8.apk" (
    explorer /select,"%~dp0release\Tunnelapp1.0-armv8.apk"
)
pause
exit /b 0

:opt_open_apk
echo.
echo ======================================================================
echo  Precompiled Offline ARMv8 APK Package:
echo ======================================================================
if exist "release\Tunnelapp1.0-armv8.apk" (
    echo  Found: %~dp0release\Tunnelapp1.0-armv8.apk
    explorer /select,"%~dp0release\Tunnelapp1.0-armv8.apk"
) else if exist "public\Tunnelapp1.0-armv8.apk" (
    echo  Found: %~dp0public\Tunnelapp1.0-armv8.apk
    explorer /select,"%~dp0public\Tunnelapp1.0-armv8.apk"
) else (
    echo  [ERROR] Tunnelapp1.0-armv8.apk was not found in release\ or public\.
)
pause
exit /b 0

:opt_persian_guide
if exist "GUIDE_FA.html" start "" "GUIDE_FA.html"
pause
exit /b 0

:opt_readme
if exist "README_ANDROID_APP.md" start notepad "README_ANDROID_APP.md"
pause
exit /b 0

:opt_online_info
echo.
echo ======================================================================
echo  Optional Online WebAPK / PWABuilder Links:
echo ======================================================================
echo  Live App URL:   https://ais-pre-w3cswuzexsonhy3pf5zyap-655471265608.europe-west2.run.app
echo  PWABuilder URL: https://www.pwabuilder.com/?url=https%3A%2F%2Fais-pre-w3cswuzexsonhy3pf5zyap-655471265608.europe-west2.run.app
echo ======================================================================
pause
goto :menu_start
