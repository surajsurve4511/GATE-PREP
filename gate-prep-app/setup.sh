#!/bin/bash
# ==========================================================
#        GATE PREP APP - Ubuntu Setup Script
# ==========================================================

set -e  # Exit immediately if a command fails

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=================================================="
echo "      GATE NEXUS - AUTOMATED UBUNTU SETUP"
echo "=================================================="
echo ""

# ---- 1. Check Node.js ----
echo "[1/6] Checking Node.js installation..."
if ! command -v node &>/dev/null; then
    echo -e "${YELLOW}Node.js not found. Installing Node.js LTS...${NC}"
    curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    echo -e "${GREEN}Node.js is already installed: $(node -v)${NC}"
fi
echo ""

# ---- 2. Check / Install PostgreSQL ----
echo "[2/6] Checking PostgreSQL installation..."
if ! command -v psql &>/dev/null; then
    echo -e "${YELLOW}PostgreSQL not found. Installing PostgreSQL Server...${NC}"
    sudo apt-get update -y
    sudo apt-get install -y postgresql postgresql-contrib
    sudo systemctl enable postgresql
    sudo systemctl start postgresql
    echo -e "${GREEN}PostgreSQL installed and started.${NC}"
else
    echo -e "${GREEN}PostgreSQL is already installed: $(psql --version)${NC}"
    # Make sure PostgreSQL is running
    if ! systemctl is-active --quiet postgresql 2>/dev/null; then
        echo "Starting PostgreSQL service..."
        sudo systemctl start postgresql 2>/dev/null || true
    fi
fi
echo ""

# ---- 3. Check / Install GTK + WebKit2 (Native App Window) ----
echo "[3/6] Checking native app dependencies..."
PKGS_NEEDED=""
if ! python3 -c "import gi; gi.require_version('Gtk','3.0')" 2>/dev/null; then
    PKGS_NEEDED="$PKGS_NEEDED python3-gi"
fi
if ! python3 -c "import gi; gi.require_version('WebKit2','4.1')" 2>/dev/null && \
   ! python3 -c "import gi; gi.require_version('WebKit2','4.0')" 2>/dev/null; then
    PKGS_NEEDED="$PKGS_NEEDED gir1.2-webkit2-4.1"
fi
if [ -n "$PKGS_NEEDED" ]; then
    echo -e "${YELLOW}Installing native app dependencies:$PKGS_NEEDED${NC}"
    sudo apt-get update -y
    sudo apt-get install -y $PKGS_NEEDED
    echo -e "${GREEN}Native app dependencies installed.${NC}"
else
    echo -e "${GREEN}GTK + WebKit2 already available.${NC}"
fi
echo ""

# ---- 4. Configure .env ----
echo "[4/6] Configuring Database Settings..."
ENV_FILE="$SCRIPT_DIR/server/.env"

if [ -f "$ENV_FILE" ]; then
    echo -e "${GREEN}server/.env already exists. Skipping configuration.${NC}"
else
    echo "Creating server/.env file..."
    read -rp "Enter your PostgreSQL password for user 'postgres': " DB_PASS

    cat > "$ENV_FILE" <<EOF
DB_HOST=localhost
DB_USER=postgres
DB_PASSWORD=${DB_PASS}
DB_NAME=gate
DB_PORT=5432
PORT=5000
GEMINI_API_KEY=
EOF

    echo -e "${GREEN}server/.env created.${NC}"
    echo -e "${YELLOW}NOTE: If you have a Gemini API Key, add it to server/.env manually.${NC}"
fi


echo ""

# ---- 4. Install Dependencies ----
echo "[5/6] Installing Project Dependencies..."
echo "Installing root dependencies..."
npm install

echo "Installing client dependencies..."
cd "$SCRIPT_DIR/client" && npm install

echo "Installing server dependencies..."
cd "$SCRIPT_DIR/server" && npm install

cd "$SCRIPT_DIR"
echo -e "${GREEN}All dependencies installed.${NC}"
echo ""

# ---- 5. Create Database ----
echo "[6/6] Setting up PostgreSQL Database..."

# Read DB_NAME safely without sourcing .env (avoids CRLF/env parsing issues)
DB_NAME="$(grep -E '^DB_NAME=' "$ENV_FILE" | head -n1 | cut -d= -f2- | tr -d '\r')"
[ -z "$DB_NAME" ] && DB_NAME="gate"

# Create database
if node "$SCRIPT_DIR/server/create_db.js"; then
    echo -e "${GREEN}✅ Database '${DB_NAME}' created successfully.${NC}"
    echo ""
    echo -e "${YELLOW}📊 Data Migration (if you have a MySQL backup):${NC}"
    echo "   To import existing data from MySQL, run:"
    echo "   cd $SCRIPT_DIR"
    echo "   node migrate_mysql_to_postgres.js ../all_mysql_databases.sql"
    echo ""
else
    echo -e "${RED}❌ Failed to create database. Please check PostgreSQL is running.${NC}"
    exit 1
fi
echo ""
echo ""

# ---- Create Desktop Launcher ----
DESKTOP_FILE="$HOME/.local/share/applications/gate-nexus.desktop"
LAUNCH_SCRIPT="$SCRIPT_DIR/launch.sh"

WRAPPER_SCRIPT="$HOME/.local/bin/gate-nexus-launch"
ICON_TARGET="$HOME/.local/share/icons/gate-nexus.png"

if [ -f "$SCRIPT_DIR/../physics.png" ] && [ ! -f "$SCRIPT_DIR/physics.png" ]; then
    cp -f "$SCRIPT_DIR/../physics.png" "$SCRIPT_DIR/physics.png" 2>/dev/null || true
fi

ICON_PATH=""
if [ -f "$SCRIPT_DIR/physics.png" ]; then
    ICON_PATH="$SCRIPT_DIR/physics.png"
elif [ -f "$SCRIPT_DIR/client/public/physics.png" ]; then
    ICON_PATH="$SCRIPT_DIR/client/public/physics.png"
fi

mkdir -p "$HOME/.local/share/applications"
mkdir -p "$HOME/.local/bin"
mkdir -p "$HOME/.local/share/icons"

cat > "$WRAPPER_SCRIPT" <<EOF
#!/bin/bash
LOG_DIR="$HOME/.cache/gate-nexus"
mkdir -p "$LOG_DIR"
echo "[$(date '+%Y-%m-%d %H:%M:%S')] wrapper invoked" >> "$LOG_DIR/wrapper.log"
exec /bin/bash "$LAUNCH_SCRIPT"
EOF
chmod +x "$WRAPPER_SCRIPT"

if [ -n "$ICON_PATH" ] && [ -f "$ICON_PATH" ]; then
    cp -f "$ICON_PATH" "$ICON_TARGET" 2>/dev/null || true
fi

DESKTOP_ICON="accessories-dictionary"
if [ -f "$ICON_TARGET" ]; then
    DESKTOP_ICON="$ICON_TARGET"
fi

cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=GATE Nexus
Comment=AI-Powered GATE & UPSC Study Suite
Exec=${WRAPPER_SCRIPT}
Icon=${DESKTOP_ICON}
Terminal=false
Categories=Education;Science;
Keywords=GATE;UPSC;Study;Timer;Exam;
StartupNotify=true
StartupWMClass=gate-nexus
EOF

chmod +x "$DESKTOP_FILE"
echo -e "${GREEN}Desktop launcher created at: $DESKTOP_FILE${NC}"

# Make launch.sh executable
chmod +x "$LAUNCH_SCRIPT" 2>/dev/null || true


echo ""
echo "=================================================="
echo -e "${GREEN}[SUCCESS] SETUP COMPLETE!${NC}"
echo "=================================================="
echo ""
echo "To start the app, run:  ./launch.sh"
echo "Or find 'GATE Nexus' in your application menu."
echo ""
