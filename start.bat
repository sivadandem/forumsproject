@echo off
echo Starting Forums Application...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js version:
node --version
echo.

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo Error: Failed to install dependencies
        pause
        exit /b 1
    )
    echo.
)

if not exist "server\node_modules" (
    echo Installing server dependencies...
    cd server
    call npm install
    if errorlevel 1 (
        echo Error: Failed to install server dependencies
        pause
        exit /b 1
    )
    cd ..
    echo.
)

echo Starting backend server...
start "Forums Backend" cmd /k "cd server && npm run dev"

REM Wait a moment for server to start
timeout /t 3 /nobreak >nul

echo Starting frontend server...
start "Forums Frontend" cmd /k "cd client && python -m http.server 3000"

echo.
echo ========================================
echo Forums Application is starting up!
echo ========================================
echo.
echo Backend API: http://localhost:5000
echo Frontend:    http://localhost:3000
echo.
echo The application will open in your browser shortly...
echo Press any key to open the application manually.
echo.

REM Wait a moment then open browser
timeout /t 5 /nobreak >nul
start http://localhost:3000

pause
