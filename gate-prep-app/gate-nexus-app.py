#!/usr/bin/env python3
"""
GATE Nexus — Native Ubuntu Desktop Application
Uses GTK3 + WebKit2 (system libraries, zero third-party dependencies)
"""

import sys
import signal
import os
import json

# Detect available GTK + WebKit combo BEFORE importing
try:
    import gi

    GTK_VERSION = 3
    # Check if GTK4 + WebKit 6.0 are both available
    try:
        gi.require_version('WebKit', '6.0')
        gi.require_version('Gtk', '4.0')
        GTK_VERSION = 4
    except (ValueError, ImportError):
        gi.require_version('Gtk', '3.0')
        try:
            gi.require_version('WebKit2', '4.1')
        except ValueError:
            gi.require_version('WebKit2', '4.0')

    if GTK_VERSION == 4:
        from gi.repository import Gtk, WebKit, GLib, Gio, Gdk
    else:
        from gi.repository import Gtk, WebKit2 as WebKit, GLib, Gio, Gdk

except ImportError:
    print("ERROR: PyGObject (python3-gi) is not installed.")
    print("Install it with: sudo apt install python3-gi gir1.2-webkit2-4.1")
    sys.exit(1)

APP_URL = "http://localhost:5173"
APP_TITLE = "GATE Nexus"
WINDOW_WIDTH = 1280
WINDOW_HEIGHT = 800
CONFIG_DIR = os.path.expanduser("~/.cache/gate-nexus")
CONFIG_FILE = os.path.join(CONFIG_DIR, "window.json")


def load_window_config():
    """Load saved window geometry."""
    try:
        with open(CONFIG_FILE, 'r') as f:
            return json.load(f)
    except Exception:
        return {}


def save_window_config(config):
    """Save window geometry for next launch."""
    try:
        os.makedirs(CONFIG_DIR, exist_ok=True)
        with open(CONFIG_FILE, 'w') as f:
            json.dump(config, f)
    except Exception:
        pass


class GateNexusApp:
    """Native GTK window wrapping the GATE Nexus web application."""

    def __init__(self):
        self.window = None
        self.webview = None
        self.is_fullscreen = False
        self.health_check_id = None
        self.failed_health_checks = 0

    def run(self):
        signal.signal(signal.SIGINT, signal.SIG_DFL)
        if GTK_VERSION == 4:
            self._build_gtk4()
        else:
            self._build_gtk3()

    # ─── GTK3 Build ───────────────────────────────────────────
    def _build_gtk3(self):
        self.window = Gtk.Window()
        self.window.set_title(APP_TITLE)
        self.window.set_position(Gtk.WindowPosition.CENTER)
        self.window.connect("destroy", self._on_destroy)
        self.window.connect("key-press-event", self._on_key_press)
        self.window.connect("configure-event", self._on_configure)

        # Restore saved window size or use defaults
        config = load_window_config()
        w = config.get('width', WINDOW_WIDTH)
        h = config.get('height', WINDOW_HEIGHT)
        self.window.set_default_size(w, h)
        if config.get('maximized'):
            self.window.maximize()

        # Set window icon
        icon_path = self._find_icon()
        if icon_path:
            try:
                self.window.set_icon_from_file(icon_path)
            except Exception:
                pass

        # Set WM_CLASS for taskbar grouping
        self.window.set_wmclass("gate-nexus", "GATE Nexus")

        # ─── WebView ──────────────────────────────────────
        self.webview = WebKit.WebView()
        settings = self.webview.get_settings()
        settings.set_property("enable-developer-extras", False)
        settings.set_property("enable-javascript", True)
        settings.set_property("enable-media-stream", True)
        settings.set_property("enable-webaudio", True)
        settings.set_property("enable-smooth-scrolling", True)
        try:
            settings.set_property("hardware-acceleration-policy",
                                  WebKit.HardwareAccelerationPolicy.ALWAYS)
        except Exception:
            pass

        self.webview.connect("permission-request", self._on_permission_request)
        self.webview.connect("notify::title", self._on_title_changed)
        self.webview.connect("decide-policy", self._on_decide_policy)
        self.webview.connect("load-changed", self._on_load_changed)
        self.webview.connect("load-failed", self._on_load_failed)
        self.webview.connect("close", self._on_webview_close)

        # Dark background while loading
        bg = Gdk.RGBA()
        bg.parse("#020617")
        self.webview.set_background_color(bg)

        # ─── Loading Overlay ──────────────────────────────
        overlay = Gtk.Overlay()
        overlay.add(self.webview)

        self.spinner_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
        self.spinner_box.set_halign(Gtk.Align.CENTER)
        self.spinner_box.set_valign(Gtk.Align.CENTER)

        spinner = Gtk.Spinner()
        spinner.set_size_request(48, 48)
        spinner.start()
        self.spinner_box.pack_start(spinner, False, False, 0)

        self.status_label = Gtk.Label()
        self.status_label.set_markup(
            '<span foreground="#94a3b8" size="large">Loading GATE Nexus...</span>')
        self.spinner_box.pack_start(self.status_label, False, False, 0)

        # Keyboard shortcut hints
        hints = Gtk.Label()
        hints.set_markup(
            '<span foreground="#475569" size="small">'
            'F11 Fullscreen  ·  Ctrl+Q Quit  ·  Ctrl+Plus/Minus Zoom'
            '</span>')
        self.spinner_box.pack_start(hints, False, False, 0)

        overlay.add_overlay(self.spinner_box)
        self.window.add(overlay)

        # Load app
        self.webview.load_uri(APP_URL)
        self.window.show_all()

        # Start health check — detect server shutdown
        self.health_check_id = GLib.timeout_add_seconds(3, self._health_check)

        Gtk.main()

    # ─── GTK4 Build (fallback) ────────────────────────────────
    def _build_gtk4(self):
        app = Gtk.Application(application_id="com.gatenexus.app")
        app.connect("activate", self._on_activate_gtk4)
        app.run(None)

    def _on_activate_gtk4(self, app):
        self.window = Gtk.ApplicationWindow(application=app)
        self.window.set_title(APP_TITLE)
        self.window.set_default_size(WINDOW_WIDTH, WINDOW_HEIGHT)
        self.webview = WebKit.WebView()
        settings = self.webview.get_settings()
        settings.set_property("enable-javascript", True)
        settings.set_property("enable-smooth-scrolling", True)
        self.webview.connect("notify::title", self._on_title_changed)
        self.window.set_child(self.webview)
        self.webview.load_uri(APP_URL)
        self.window.present()

    # ─── Event Handlers ───────────────────────────────────────

    def _on_destroy(self, widget):
        """Save window state and quit."""
        if self.health_check_id:
            GLib.source_remove(self.health_check_id)
        self._save_geometry()
        Gtk.main_quit()

    def _on_configure(self, widget, event):
        """Track window geometry changes."""
        pass  # Saved on destroy

    def _on_key_press(self, widget, event):
        """Handle keyboard shortcuts."""
        keyval = event.keyval
        state = event.state
        ctrl = state & Gdk.ModifierType.CONTROL_MASK

        # F11 → Toggle fullscreen
        if keyval == Gdk.KEY_F11:
            if self.is_fullscreen:
                self.window.unfullscreen()
            else:
                self.window.fullscreen()
            self.is_fullscreen = not self.is_fullscreen
            return True

        # Ctrl+Q → Quit
        if ctrl and keyval == Gdk.KEY_q:
            self._on_destroy(widget)
            return True

        # Ctrl+Plus → Zoom in
        if ctrl and keyval in (Gdk.KEY_plus, Gdk.KEY_equal):
            zoom = self.webview.get_zoom_level()
            self.webview.set_zoom_level(min(zoom + 0.1, 2.0))
            return True

        # Ctrl+Minus → Zoom out
        if ctrl and keyval == Gdk.KEY_minus:
            zoom = self.webview.get_zoom_level()
            self.webview.set_zoom_level(max(zoom - 0.1, 0.5))
            return True

        # Ctrl+0 → Reset zoom
        if ctrl and keyval == Gdk.KEY_0:
            self.webview.set_zoom_level(1.0)
            return True

        # Escape → Exit fullscreen
        if keyval == Gdk.KEY_Escape and self.is_fullscreen:
            self.window.unfullscreen()
            self.is_fullscreen = False
            return True

        return False

    def _on_load_changed(self, webview, event):
        """Hide spinner when page loads."""
        if event == WebKit.LoadEvent.FINISHED:
            self.spinner_box.hide()

    def _on_webview_close(self, webview):
        """Handle window.close() from JavaScript — close the native window."""
        self._save_geometry()
        self.window.destroy()

    def _on_load_failed(self, webview, event, uri, error):
        """Show retry screen if server is unreachable."""
        self.status_label.set_markup(
            '<span foreground="#ef4444" size="large">Server not reachable</span>\n'
            '<span foreground="#64748b" size="small">Retrying automatically...</span>')
        self.spinner_box.show_all()
        # Auto-retry after 3 seconds
        GLib.timeout_add_seconds(3, self._retry_load)
        return True  # Prevent default error page

    def _retry_load(self):
        """Retry loading the app URL."""
        self.status_label.set_markup(
            '<span foreground="#94a3b8" size="large">Reconnecting...</span>')
        self.webview.load_uri(APP_URL)
        return False  # Don't repeat

    def _on_title_changed(self, webview, param):
        title = webview.get_title()
        if title and title != APP_URL:
            self.window.set_title(title)

    def _on_permission_request(self, webview, request):
        """Auto-grant notification permissions."""
        if hasattr(WebKit, 'NotificationPermissionRequest') and \
           isinstance(request, WebKit.NotificationPermissionRequest):
            request.allow()
            return True
        return False

    def _on_decide_policy(self, webview, decision, decision_type):
        """Open external links in system browser."""
        if decision_type == WebKit.PolicyDecisionType.NAVIGATION_ACTION:
            nav_action = decision.get_navigation_action()
            request = nav_action.get_request()
            uri = request.get_uri()

            if uri and (uri.startswith(APP_URL) or uri.startswith("about:")):
                return False

            if uri and (uri.startswith("http://") or uri.startswith("https://")):
                try:
                    Gio.AppInfo.launch_default_for_uri(uri, None)
                except Exception:
                    pass
                decision.ignore()
                return True

        return False

    # ─── Health Check (detects shutdown) ──────────────────────

    def _health_check(self):
        """Poll server — if server is confirmed down (shutdown pressed), close the window."""
        import urllib.request
        import urllib.error
        try:
            req = urllib.request.Request(f"{APP_URL}/api/health",
                                        method='GET')
            req.add_header('Connection', 'close')
            urllib.request.urlopen(req, timeout=3)
            self.failed_health_checks = 0
            return True
        except urllib.error.HTTPError:
            # Server responded with an HTTP status (alive)
            self.failed_health_checks = 0
            return True
        except Exception:
            self.failed_health_checks += 1
            # Only trigger confirmation shutdown after multiple consecutive failures (15s)
            if self.failed_health_checks >= 5:
                GLib.timeout_add(1500, self._confirm_shutdown)
                return False
            return True

    def _confirm_shutdown(self):
        """Second check — if server is really down, close the app."""
        import urllib.request
        import urllib.error
        try:
            req = urllib.request.Request(f"{APP_URL}/api/health",
                                        method='GET')
            urllib.request.urlopen(req, timeout=3)
            # Server is still running — false alarm
            self.failed_health_checks = 0
            self.health_check_id = GLib.timeout_add_seconds(3, self._health_check)
            return False
        except urllib.error.HTTPError:
            self.failed_health_checks = 0
            self.health_check_id = GLib.timeout_add_seconds(3, self._health_check)
            return False
        except Exception:
            # Server confirmed down — close the native window
            self._save_geometry()
            Gtk.main_quit()
        return False

    # ─── Helpers ──────────────────────────────────────────────

    def _save_geometry(self):
        """Save current window size for next launch."""
        try:
            size = self.window.get_size()
            config = {
                'width': size[0],
                'height': size[1],
                'maximized': self.window.is_maximized()
            }
            save_window_config(config)
        except Exception:
            pass

    def _find_icon(self):
        script_dir = os.path.dirname(os.path.abspath(__file__))
        for path in [
            os.path.join(script_dir, "physics.png"),
            os.path.join(script_dir, "client", "public", "physics.png"),
            os.path.join(script_dir, "client", "dist", "physics.png"),
            os.path.expanduser("~/.local/share/icons/gate-nexus.png"),
        ]:
            if os.path.isfile(path):
                return path
        return None


if __name__ == "__main__":
    app = GateNexusApp()
    app.run()
