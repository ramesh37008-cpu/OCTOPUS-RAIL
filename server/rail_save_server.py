#!/usr/bin/env python3
"""
OCTOPUS — AI-Powered Railway Smart Energy Management & Traction Power Optimization
Lightweight Local Backend & Static Server (Python stdlib + SQLite, zero external deps).

Serves the interactive 3D website on http://localhost:8080 and persists simulated
telemetry and control events in reports/octopus_history.db.
"""

import csv
import io
import json
import os
import sqlite3
import threading
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
LOG_DIR = ROOT_DIR / "reports"
LOG_DIR.mkdir(exist_ok=True)
DB_PATH = LOG_DIR / "octopus_history.db"
DB_LOCK = threading.Lock()


def init_db():
    with DB_LOCK:
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                event_type TEXT NOT NULL,
                section_id TEXT,
                train_name TEXT,
                message TEXT NOT NULL,
                severity TEXT DEFAULT 'INFO'
            )
        """)
        cur.execute("""
            CREATE TABLE IF NOT EXISTS telemetry (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                active_sections TEXT,
                live_power_kw REAL,
                baseline_power_kw REAL,
                saved_kw REAL,
                saved_pct REAL,
                train_route TEXT
            )
        """)
        conn.commit()
        conn.close()


class OctopusHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def end_headers(self):
        # Prevent stale HTML/CSS/JS caching during local development
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def _send_json(self, payload, status=200):
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                ev_count = conn.execute("SELECT COUNT(*) FROM events").fetchone()[0]
                tel_count = conn.execute("SELECT COUNT(*) FROM telemetry").fetchone()[0]
                conn.close()
            self._send_json({
                "service": "OCTOPUS Energy Management Backend (Simulated Data)",
                "status": "ok",
                "database": "sqlite3",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "events_logged": ev_count,
                "telemetry_logged": tel_count,
                "hardware_connected": False,
            })
            return

        if self.path == "/api/events":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                conn.row_factory = sqlite3.Row
                rows = conn.execute("SELECT * FROM events ORDER BY id DESC LIMIT 120").fetchall()
                conn.close()
            self._send_json({"items": [dict(r) for r in rows]})
            return

        if self.path == "/api/telemetry":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                conn.row_factory = sqlite3.Row
                rows = conn.execute("SELECT * FROM telemetry ORDER BY id DESC LIMIT 120").fetchall()
                conn.close()
            self._send_json({"items": [dict(r) for r in rows]})
            return

        if self.path == "/api/export":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                rows = conn.execute(
                    "SELECT timestamp, event_type, section_id, train_name, severity, message "
                    "FROM events ORDER BY id DESC LIMIT 500"
                ).fetchall()
                conn.close()
            buf = io.StringIO()
            writer = csv.writer(buf)
            writer.writerow(["timestamp", "event_type", "section_id", "train_name", "severity", "message"])
            for r in rows:
                writer.writerow(r)
            data = buf.getvalue().encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/csv; charset=utf-8")
            self.send_header("Content-Disposition", 'attachment; filename="octopus_simulation_events.csv"')
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        return super().do_GET()

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            self._send_json({"ok": False, "error": str(exc)}, 400)
            return

        ts = payload.get("timestamp") or datetime.now(timezone.utc).isoformat()

        if self.path == "/api/events":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                conn.execute(
                    "INSERT INTO events (timestamp, event_type, section_id, train_name, message, severity) "
                    "VALUES (?, ?, ?, ?, ?, ?)",
                    (
                        ts,
                        str(payload.get("event_type", "CONTROL")),
                        str(payload.get("section_id", "")),
                        str(payload.get("train_name", "")),
                        str(payload.get("message", "")),
                        str(payload.get("severity", "INFO")),
                    ),
                )
                conn.execute("DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY id DESC LIMIT 2000)")
                conn.commit()
                conn.close()
            self._send_json({"ok": True}, 201)
            return

        if self.path == "/api/telemetry":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                conn.execute(
                    "INSERT INTO telemetry (timestamp, active_sections, live_power_kw, baseline_power_kw, saved_kw, saved_pct, train_route) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (
                        ts,
                        str(payload.get("active_sections", "")),
                        float(payload.get("live_power_kw", 0)),
                        float(payload.get("baseline_power_kw", 0)),
                        float(payload.get("saved_kw", 0)),
                        float(payload.get("saved_pct", 0)),
                        str(payload.get("train_route", "")),
                    ),
                )
                conn.execute("DELETE FROM telemetry WHERE id NOT IN (SELECT id FROM telemetry ORDER BY id DESC LIMIT 2000)")
                conn.commit()
                conn.close()
            self._send_json({"ok": True}, 201)
            return

        if self.path == "/api/reset":
            with DB_LOCK:
                conn = sqlite3.connect(DB_PATH)
                conn.execute("DELETE FROM events")
                conn.execute("DELETE FROM telemetry")
                conn.commit()
                conn.close()
            self._send_json({"ok": True})
            return

        self._send_json({"ok": False, "error": "Unknown endpoint"}, 404)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def log_message(self, format, *args):
        if self.path.startswith("/api/"):
            super().log_message(format, *args)


def main():
    init_db()
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("127.0.0.1", port), OctopusHandler)
    print(f"OCTOPUS Simulation Server running at http://localhost:{port}")
    print(f"API Health Check: http://localhost:{port}/api/health")
    print(f"SQLite History DB: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down cleanly.")
        server.server_close()


if __name__ == "__main__":
    main()
