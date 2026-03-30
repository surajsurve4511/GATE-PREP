#!/bin/bash
# ==========================================================
#        GATE NEXUS - Native Linux Desktop Launcher
# ==========================================================

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

LOG_DIR="$HOME/.cache/gate-nexus"
LOG_FILE="$LOG_DIR/native-launch.log"
mkdir -p "$LOG_DIR"
touch "$LOG_FILE"
exec >> "$LOG_FILE" 2>&1

echo ""
echo "[$(date '+%Y-%m-%d %H:%M:%S')] ===== Native launcher start ====="
echo "PWD: $(pwd)"

auto_resolve() {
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

export PATH="/usr/local/bin:/usr/bin:/bin:${PATH:-}"
NPM_BIN="$(auto_resolve npm /usr/bin/npm /usr/local/bin/npm 2>/dev/null || true)"

if [ -z "$NPM_BIN" ]; then
    echo "[ERROR] npm not found."
    exit 1
fi

echo "Using npm: $NPM_BIN"

export ELECTRON_DISABLE_SANDBOX=1
export ELECTRON_NO_SANDBOX=1
echo "Electron sandbox disabled for user-space launch"

if [ ! -d "$SCRIPT_DIR/node_modules" ] || [ ! -d "$SCRIPT_DIR/client/node_modules" ] || [ ! -d "$SCRIPT_DIR/server/node_modules" ]; then
    echo "[ERROR] Dependencies are missing. Run ./setup.sh first."
    exit 1
fi

echo "Launching native desktop app..."
"$NPM_BIN" run desktop

EXIT_CODE=$?
echo "[$(date '+%Y-%m-%d %H:%M:%S')] Native launcher exit code: $EXIT_CODE"
exit $EXIT_CODE
