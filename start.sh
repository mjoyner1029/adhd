#!/bin/bash
# FocusFlow — Start both backend and frontend

echo "⚡ Starting FocusFlow..."
echo ""

# Start backend
echo "→ Starting Flask API (port 5000)..."
cd "$(dirname "$0")/backend"
source venv/bin/activate
python app.py &
BACKEND_PID=$!

# Start frontend
echo "→ Starting React dev server (port 5173)..."
cd "$(dirname "$0")/frontend"
npx vite --host &
FRONTEND_PID=$!

echo ""
echo "⚡ FocusFlow is running!"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop."

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
