from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import os

os.chdir(Path(__file__).resolve().parent)


class Handler(SimpleHTTPRequestHandler):

    def do_POST(self):

        if self.path == "/exit":
            self.send_response(200)
            self.send_header("Content-Length", "0")
            self.end_headers()
            self.wfile.flush()

            subprocess.Popen([
                "pkill", "-TERM", "chromium"
            ])

        else:
            self.send_error(404)


server = ThreadingHTTPServer(
    ("127.0.0.1", 8080),
    Handler
)

print("Handwashing server running on port 8080")

server.serve_forever()