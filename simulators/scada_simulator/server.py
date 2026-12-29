"""
Isolated Simulated SCADA Control Boundary Placeholder.

Safety Constraint:
This service runs exclusively on the isolated `control_sim_net` Docker network
with NO public host ports and NO connectivity to real electrical equipment.
"""

import json
from http.server import BaseHTTPRequestHandler, HTTPServer


class SimulatedScadaHandler(BaseHTTPRequestHandler):
    """Minimal health endpoint for the isolated control simulator."""

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            payload = json.dumps(
                {
                    "status": "ok",
                    "service": "scada-simulator",
                    "simulation_mode": "simulated",
                }
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return

        self.send_response(404)
        self.end_headers()


def main() -> None:
    server = HTTPServer(("0.0.0.0", 8090), SimulatedScadaHandler)
    server.serve_forever()


if __name__ == "__main__":
    main()
