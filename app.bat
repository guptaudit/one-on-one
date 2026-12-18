@echo off
rem =====================================================================
rem  1:1 Ledger Application Runner & Executable Builder for Windows
rem =====================================================================
title 1:1 Ledger Runner
cls

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo =====================================================================
    echo  [!] Error: Node.js 22+ was not detected in your system PATH.
    echo      Get it here: https://nodejs.org/
    echo =====================================================================
    pause
    exit /b 1
)

:menu
cls
echo =====================================================================
echo                 1:1 LEDGER MANAGER (WINDOWS)
echo =====================================================================
echo.
echo   [1] Build Standalone Executable (release\1on1-ledger.exe)
echo   [2] Start App Now (Node.js server + data\ledger-db.json)
echo   [3] Install Dependencies (npm install)
echo   [4] Exit
echo.
echo =====================================================================
set /p choice="Please select an option (1-4): "

if "%choice%"=="1" goto build_exe
if "%choice%"=="2" goto start_app
if "%choice%"=="3" goto install_deps
if "%choice%"=="4" goto exit_app
goto menu

:build_exe
cls
echo =====================================================================
echo  [Step 1 of 2] Installing dependencies...
echo =====================================================================
call npm install
if %errorlevel% neq 0 (
    echo.
    echo  [!] npm install failed.
    pause
    goto menu
)
echo.
echo =====================================================================
echo  [Step 2 of 2] Building standalone executable...
echo =====================================================================
call npm run build:exe
if %errorlevel% neq 0 (
    echo.
    echo  [!] Executable build failed.
    pause
    goto menu
)
echo.
echo  [+] Created: release\1on1-ledger.exe
echo      You can copy or double-click 1on1-ledger.exe anywhere!
echo.
pause
goto menu

:start_app
cls
if not exist "node_modules" (
    call npm install
)
if not exist "dist" (
    call npm run build
)
echo =====================================================================
echo  Starting 1:1 Ledger on http://localhost:3000
echo  Database file: data\ledger-db.json
echo =====================================================================
set NODE_ENV=production
node server.ts
pause
goto menu

:install_deps
cls
call npm install
echo.
echo  [+] Installation complete!
pause
goto menu

:exit_app
exit /b
