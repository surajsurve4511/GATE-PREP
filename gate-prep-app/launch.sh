#!/bin/bash
# ==========================================================
#        GATE NEXUS - Ubuntu Native App Launcher
# ==========================================================

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

LOG_DIR="$HOME/.cache/gate-nexus"
LOG_FILE="$LOG_DIR/launcher.log"
mkdir -p "$LOG_DIR"
touch "$LOG_FILE"
exec >> "$LOG_FILE" 2>&1

echo ""
echo "[$(date '+%Y-%m-%d %H:%M:%S')] ===== Launcher start ====="
echo "PWD: $(pwd)"

export PATH="/usr/local/bin:/usr/bin:/bin:${PATH:-}"

resolve_bin() {
    local name="$1"
    shift
    if command -v "$name" >/dev/null 2>&1; then
        command -v "$name"
        return 0
    fi
    for candidate in "$@"; do
        if [ -x "$candidate" ]; then
            echo "$candidate"
            return 0
        fi
    done
    return 1
}

NODE_BIN="$(resolve_bin node /usr/bin/node /usr/local/bin/node 2>/dev/null || true)"
NPM_BIN="$(resolve_bin npm /usr/bin/npm /usr/local/bin/npm 2>/dev/null || true)"
PYTHON_BIN="$(resolve_bin python3 /usr/bin/python3 2>/dev/null || true)"

if [ -z "$NODE_BIN" ] || [ -z "$NPM_BIN" ]; then
    echo "[ERROR] node/npm not found."
    notify-send -i dialog-error "GATE Nexus" "Node.js/npm not found. Run setup.sh first." 2>/dev/null || true
    exit 1
fi

if [ -z "$PYTHON_BIN" ]; then
    echo "[ERROR] python3 not found."
    notify-send -i dialog-error "GATE Nexus" "Python3 not found." 2>/dev/null || true
    exit 1
fi

# Check dependencies
if [ ! -d "$SCRIPT_DIR/node_modules" ] || [ ! -d "$SCRIPT_DIR/client/node_modules" ] || [ ! -d "$SCRIPT_DIR/server/node_modules" ]; then
    echo "[ERROR] Dependencies not found!"
    notify-send -i dialog-error "GATE Nexus" "Dependencies missing. Run ./setup.sh first." 2>/dev/null || true
    exit 1
fi

echo "=================================================="
echo "         STARTING GATE NEXUS (Native)"
echo "=================================================="

# ---- 1. Check PostgreSQL ----
echo "1. Checking PostgreSQL..."
if command -v pg_isready &>/dev/null; then
    if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
        echo "[INFO] PostgreSQL not ready, attempting to start..."
        sudo systemctl start postgresql 2>/dev/null || true
        sleep 2
        if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
            echo "[WARN] PostgreSQL still not ready."
            notify-send -i dialog-warning "GATE Nexus" "PostgreSQL is not running. Start it with: sudo systemctl start postgresql" 2>/dev/null || true
        fi
    fi
fi

# ---- 2. If app already running, just open native window ----
if command -v ss >/dev/null 2>&1 && ss -ltn | grep -q ':5173 '; then
    echo "[INFO] App already running on port 5173. Opening native window."
    "$PYTHON_BIN" "$SCRIPT_DIR/gate-nexus-app.py" &
    wait $!
    exit 0
fi

# ---- 3. Show splash notification ----
notify-send -i "$SCRIPT_DIR/physics.png" "GATE Nexus" "Starting application..." 2>/dev/null || true

# ---- 4. Start servers (Express + Vite via concurrently) ----
echo "2. Starting Server and Client..."
"$NPM_BIN" start &
APP_PID=$!

# ---- 5. Wait for Vite to be ready (health check instead of blind sleep) ----
echo "3. Waiting for Vite dev server..."
MAX_WAIT=30
WAITED=0
while [ $WAITED -lt $MAX_WAIT ]; do
    if curl -s -o /dev/null -w "%{http_code}" http://localhost:5173 2>/dev/null | grep -q "200"; then
        echo "[INFO] Vite is ready after ${WAITED}s"
        break
    fi
    sleep 1
    WAITED=$((WAITED + 1))
done

if [ $WAITED -ge $MAX_WAIT ]; then
    echo "[WARN] Vite didn't respond in ${MAX_WAIT}s, opening anyway..."
fi

# ---- 6. Open native GTK window ----
echo "4. Opening native application window..."
"$PYTHON_BIN" "$SCRIPT_DIR/gate-nexus-app.py" &
WINDOW_PID=$!

notify-send -i "$SCRIPT_DIR/physics.png" "GATE Nexus" "Application is ready!" 2>/dev/null || true

echo ""
echo "App is running natively."
echo "Close the window to stop."
echo ""

# Wait for native window to close
wait $WINDOW_PID 2>/dev/null

# When window closes, kill the servers
echo "[INFO] Native window closed. Shutting down servers..."
kill $APP_PID 2>/dev/null
wait $APP_PID 2>/dev/null

EXIT_CODE=$?
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Launcher exit code: $EXIT_CODE"
exit $EXIT_CODE
