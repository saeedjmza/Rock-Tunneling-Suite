@echo off
setlocal EnableDelayedExpansion
title Tunnelapp 1.0 (32-bit x86) - Offline Windows EXE Builder

echo ======================================================================
echo    Tunnelapp 1.0 - Geomechanical Tunnel Calculator
echo    Windows 32-bit (x86) Offline Single-File Executable Builder
echo ======================================================================
echo.

cd /d "%~dp0"

REM 1. Detect Windows built-in C# Compiler (csc.exe) - 100%% Offline
set "CSC_EXE="
if exist "%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe" set "CSC_EXE=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if "%CSC_EXE%"=="" if exist "%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" set "CSC_EXE=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if "%CSC_EXE%"=="" (
    where csc.exe >nul 2>nul
    if not errorlevel 1 set "CSC_EXE=csc.exe"
)
if "%CSC_EXE%"=="" goto :err_no_csc

REM 2. Detect Node.js locally (optional - NO internet / NO npm install ever used)
set "NODE_EXE="
for /f "delims=" %%I in ('where node.exe 2^>nul') do if not defined NODE_EXE set "NODE_EXE=%%~fI"
if not defined NODE_EXE if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"

REM 3. Prepare directories & clean previous EXE outputs
if not exist "build" mkdir "build"
if not exist "release" mkdir "release"
if exist "release\dist" rd /s /q "release\dist" >nul 2>nul
if exist "release\Tunnelapp1.0.exe" del /f /q "release\Tunnelapp1.0.exe" >nul 2>nul
if exist "Tunnelapp1.0-Portable.exe" del /f /q "Tunnelapp1.0-Portable.exe" >nul 2>nul

REM 4. Build offline from local src/ if local node_modules/vite exists; otherwise use bundled dist/ offline
if exist "src" if defined NODE_EXE if exist "node_modules\vite\bin\vite.js" (
    echo [1/4] Local Vite found - compiling latest src/ 100%% offline...
    if exist "dist" rd /s /q "dist" >nul 2>nul
    if exist "build\app_assets.bundle" del /f /q "build\app_assets.bundle" >nul 2>nul
    "!NODE_EXE!" "node_modules\vite\bin\vite.js" build
    if errorlevel 1 goto :err_vite_build
    if not exist "dist\index.html" goto :err_vite_build
    goto :pack_bundle_step
)

echo [1/4] Using pre-compiled offline web assets ^(no internet / no npm install required^)...
if not exist "dist\index.html" (
    if exist "resources\dist\index.html" (
        echo Restoring offline web distribution files from resources\dist...
        xcopy /e /i /y "resources\dist" "dist" >nul 2>nul
    )
)

:pack_bundle_step
if exist "dist\index.html" if defined NODE_EXE if exist "scripts\pack-assets.cjs" (
    echo [2/4] Packing latest dist/ files into standalone offline bundle...
    if exist "build\app_assets.bundle" del /f /q "build\app_assets.bundle" >nul 2>nul
    "!NODE_EXE!" "scripts\pack-assets.cjs"
    if errorlevel 1 goto :err_pack
    goto :verify_bundle_step
)

echo [2/4] Preparing pre-packed offline asset bundle...
if not exist "build\app_assets.bundle" (
    if exist "scripts\assets.bundle" copy /y "scripts\assets.bundle" "build\app_assets.bundle" >nul 2>nul
    if exist "resources\app_assets.bundle" copy /y "resources\app_assets.bundle" "build\app_assets.bundle" >nul 2>nul
)

:verify_bundle_step
set "BUNDLE_FILE=build\app_assets.bundle"
if not exist "%BUNDLE_FILE%" if exist "scripts\assets.bundle" set "BUNDLE_FILE=scripts\assets.bundle"
if not exist "%BUNDLE_FILE%" if exist "resources\app_assets.bundle" set "BUNDLE_FILE=resources\app_assets.bundle"
if not exist "%BUNDLE_FILE%" goto :err_no_bundle

if not exist "build\icon.ico" (
    if exist "resources\icon.ico" copy /y "resources\icon.ico" "build\icon.ico" >nul 2>nul
    if not exist "build\icon.ico" if exist "public\favicon.ico" copy /y "public\favicon.ico" "build\icon.ico" >nul 2>nul
)

set "ICON_PARAM="
if exist "build\icon.ico" set "ICON_PARAM=/win32icon:build\icon.ico"
if "%ICON_PARAM%"=="" if exist "resources\icon.ico" set "ICON_PARAM=/win32icon:resources\icon.ico"
if "%ICON_PARAM%"=="" if exist "public\favicon.ico" set "ICON_PARAM=/win32icon:public\favicon.ico"

echo [3/4] Compiling fresh 32-bit x86 single-file Portable Desktop Tunnelapp1.0.exe offline...
echo Native Compiler: "%CSC_EXE%"
echo Embedded Bundle: "%BUNDLE_FILE%"

set "WV2_REFS=/r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll"
set "WV2_RES="
set "WV2_BUNDLE=build\webview2.bundle"
if not exist "%WV2_BUNDLE%" if exist "scripts\webview2\webview2.bundle" set "WV2_BUNDLE=scripts\webview2\webview2.bundle"
if not exist "%WV2_BUNDLE%" if exist "resources\webview2.bundle" set "WV2_BUNDLE=resources\webview2.bundle"
if exist "%WV2_BUNDLE%" if exist "scripts\webview2\Microsoft.Web.WebView2.Core.dll" if exist "scripts\webview2\Microsoft.Web.WebView2.WinForms.dll" (
    set "WV2_REFS=/r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:scripts\webview2\Microsoft.Web.WebView2.Core.dll /r:scripts\webview2\Microsoft.Web.WebView2.WinForms.dll"
    set "WV2_RES=/resource:%WV2_BUNDLE%,WebView2Bundle"
)

call "%CSC_EXE%" /target:winexe /platform:x86 %ICON_PARAM% "/resource:%BUNDLE_FILE%,TunnelappAssets" %WV2_RES% /out:release\Tunnelapp1.0.exe %WV2_REFS% scripts\TunnelappLauncher.cs

if not exist "release\Tunnelapp1.0.exe" (
    echo Retrying compilation without icon...
    call "%CSC_EXE%" /target:winexe /platform:x86 "/resource:%BUNDLE_FILE%,TunnelappAssets" %WV2_RES% /out:release\Tunnelapp1.0.exe %WV2_REFS% scripts\TunnelappLauncher.cs
)

if errorlevel 1 goto :err_compile
if not exist "release\Tunnelapp1.0.exe" goto :err_compile
copy /y "release\Tunnelapp1.0.exe" "Tunnelapp1.0-Portable.exe" >nul 2>nul

echo [4/4] Verifying standalone executable output...
echo.
echo ======================================================================
echo  [SUCCESS] 100%% Offline 32-bit x86 Single-File Portable Desktop EXE Ready!
echo.
echo  Portable Executable Files:
echo    - Tunnelapp1.0-Portable.exe
echo    - release\Tunnelapp1.0.exe
echo.
echo  * Runs in its own standalone native desktop window ^(Embedded WebView2^).
echo  * Stores portable user data in TunnelappData\ beside the EXE.
echo  * Built 100%% OFFLINE with zero external DLLs or internet required!
echo ======================================================================
echo.
pause
exit /b 0

:err_vite_build
echo.
echo [ERROR] Local Vite build failed. Old EXE files were cleared so no stale EXE is served.
pause
exit /b 1

:err_pack
echo.
echo [ERROR] Failed to pack dist/ assets into app_assets.bundle.
pause
exit /b 1

:err_no_bundle
echo.
echo [ERROR] Offline asset bundle ^(app_assets.bundle / dist^) could not be located.
echo Make sure you extracted all repository folders ^(dist, resources, scripts^).
pause
exit /b 1

:err_no_csc
echo.
echo [ERROR] Windows .NET C# compiler ^(csc.exe^) was not found.
echo Please ensure .NET Framework 4.x is available on this Windows machine.
pause
exit /b 1

:err_compile
echo.
echo [ERROR] C# compilation ^(csc.exe^) failed while generating Tunnelapp1.0.exe.
pause
exit /b 1
