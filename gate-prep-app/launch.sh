#!/bin/bash
# ==========================================================
#        GATE NEXUS - Ubuntu Launcher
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
echo "USER: ${USER:-unknown}"
echo "DISPLAY: ${DISPLAY:-unset}"
echo "PATH(before): ${PATH:-unset}"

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

echo "PATH(after): $PATH"
echo "NODE_BIN: ${NODE_BIN:-not-found}"
echo "NPM_BIN: ${NPM_BIN:-not-found}"

if [ -z "$NODE_BIN" ] || [ -z "$NPM_BIN" ]; then
    echo "[ERROR] node/npm not found for desktop launcher environment."
    echo "        Install system nodejs/npm or expose them in PATH."
    exit 1
fi

echo "=================================================="
echo "         STARTING GATE NEXUS"
echo "=================================================="
echo ""

# Check dependencies
if [ ! -d "$SCRIPT_DIR/node_modules" ] || [ ! -d "$SCRIPT_DIR/client/node_modules" ] || [ ! -d "$SCRIPT_DIR/server/node_modules" ]; then
    echo "[ERROR] Dependencies not found!"
    echo "Please run './setup.sh' first to install requirements."
    exit 1
fi

open_url() {
    local url="$1"
    if command -v xdg-open >/dev/null 2>&1; then
        if xdg-open "$url" >/dev/null 2>&1; then
            echo "[INFO] Opened URL via xdg-open"
            return 0
        fi
    elif command -v gio >/dev/null 2>&1; then
        if gio open "$url" >/dev/null 2>&1; then
            echo "[INFO] Opened URL via gio"
            return 0
        fi
    fi

    if command -v google-chrome >/dev/null 2>&1; then
        google-chrome "$url" >/dev/null 2>&1 &
        echo "[INFO] Opened URL via google-chrome"
        return 0
    elif command -v chromium-browser >/dev/null 2>&1; then
        chromium-browser "$url" >/dev/null 2>&1 &
        echo "[INFO] Opened URL via chromium-browser"
        return 0
    elif command -v firefox >/dev/null 2>&1; then
        firefox "$url" >/dev/null 2>&1 &
        echo "[INFO] Opened URL via firefox"
        return 0
    fi

    echo "[ERROR] No browser opener worked for URL: $url"
    return 1
}

# If app is already running, just open browser and exit
if command -v ss >/dev/null 2>&1 && ss -ltn | grep -q ':5173 '; then
    echo "[INFO] App already running on port 5173. Opening browser only."
    open_url "http://localhost:5173" || echo "[WARN] Could not auto-open browser."
    exit 0
fi

# Check PostgreSQL availability (no sudo prompt in app-grid launch)
echo "1. Checking PostgreSQL service..."
if command -v pg_isready &>/dev/null; then
    if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
        echo "[WARN] PostgreSQL is not ready."
        echo "       Start it once with: sudo systemctl start postgresql"
    fi
fi

# Start the app (server + client via concurrently)
echo "2. Starting Server and Client..."
"$NPM_BIN" start &
APP_PID=$!

# Wait for Vite + Express to boot
echo "3. Waiting for services to initialize (8 seconds)..."
sleep 8

# Open browser
echo "4. Opening app in browser..."
open_url "http://localhost:5173" || echo "[WARN] Could not auto-open browser."

echo ""
echo "App is running at http://localhost:5173"
echo "Press Ctrl+C to stop the app."
echo ""

# Wait for server process to end
wait $APP_PID

EXIT_CODE=$?
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Launcher exit code: $EXIT_CODE"
exit $EXIT_CODE
