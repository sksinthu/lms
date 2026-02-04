#!/bin/bash
# LMS Start Script

# Kill any existing processes (optional, but good for clean start)
# pkill -f "node server.js"
# pkill -f "vite"

echo "Starting LMS Backend..."
cd server
npm start &
SERVER_PID=$!
cd ..

echo "Starting LMS Client..."
cd client
npm start &
CLIENT_PID=$!
cd ..

echo "Application is running!"
echo "Backend PID: $SERVER_PID"
echo "Client PID: $CLIENT_PID"
echo "------------------------------------------------"
echo "Web App URL: http://localhost:5173 (or 3000 depending on vite config)"
echo "------------------------------------------------"
echo "Press Ctrl+C to stop both servers."

trap "kill $SERVER_PID $CLIENT_PID; exit" SIGINT

wait
