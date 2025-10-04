#!/bin/bash

echo "Starting Forums Application..."
echo

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "Node.js version: $(node --version)"
echo

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "Error: Failed to install dependencies"
        exit 1
    fi
    echo
fi

if [ ! -d "server/node_modules" ]; then
    echo "Installing server dependencies..."
    cd server
    npm install
    if [ $? -ne 0 ]; then
        echo "Error: Failed to install server dependencies"
        exit 1
    fi
    cd ..
    echo
fi

# Function to check if port is available
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        return 1
    else
        return 0
    fi
}

# Check if ports are available
if ! check_port 5000; then
    echo "Warning: Port 5000 is already in use. Backend server may not start properly."
fi

if ! check_port 3000; then
    echo "Warning: Port 3000 is already in use. Frontend server may not start properly."
fi

echo "Starting backend server..."
cd server
npm run dev &
BACKEND_PID=$!
cd ..

# Wait a moment for server to start
sleep 3

echo "Starting frontend server..."
cd client

# Try Python 3 first, then Python 2
if command -v python3 &> /dev/null; then
    python3 -m http.server 3000 &
elif command -v python &> /dev/null; then
    python -m http.server 3000 &
else
    echo "Error: Python is not installed"
    echo "Please install Python or use a different web server"
    kill $BACKEND_PID
    exit 1
fi

FRONTEND_PID=$!
cd ..

echo
echo "========================================"
echo "Forums Application is running!"
echo "========================================"
echo
echo "Backend API: http://localhost:5000"
echo "Frontend:    http://localhost:3000"
echo
echo "Press Ctrl+C to stop all servers"
echo

# Function to cleanup on exit
cleanup() {
    echo
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo "Servers stopped."
    exit 0
}

# Set trap to cleanup on script exit
trap cleanup SIGINT SIGTERM

# Open browser after a short delay
sleep 2
if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:3000
elif command -v open &> /dev/null; then
    open http://localhost:3000
fi

# Wait for user to stop the servers
wait
