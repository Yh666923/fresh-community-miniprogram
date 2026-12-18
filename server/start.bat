@echo off
REM ============================================================
REM Fresh Food Delivery System - Backend Starter (MySQL)
REM Usage: Double-click or run from command line
REM ============================================================

echo.
echo ===========================================
echo    Fresh Food Delivery - Backend Starter
echo ===========================================
echo.

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js first.
    pause
    exit /b 1
)

if not exist "node_modules\sync-mysql" (
    echo [DEP] Installing sync-mysql ...
    call npm install sync-mysql
    if errorlevel 1 (
        echo [ERROR] npm install sync-mysql failed
        pause
        exit /b 1
    )
    echo [DEP] Done.
    echo.
)

REM Kill any process on port 3000
echo [CHECK] Checking port 3000 ...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
    echo [KILL] Killing process PID %%a on port 3000 ...
    taskkill /PID %%a /F >nul 2>nul
)

set DB_DRIVER=mysql
set MYSQL_HOST=127.0.0.1
set MYSQL_PORT=3306
set MYSQL_USER=root
set MYSQL_DATABASE=fresh_community
set PORT=3000

set /p MYSQL_PASSWORD=Enter MySQL password (root):

echo.
echo [START] Starting backend on port 3000 ...
echo         Press Ctrl+C to stop.
echo.

node app.js

pause
