#!/usr/bin/env python3
"""Local static server for the Glow Day Seoul Karrot preview.

Serves /workspace/tmp/gds-karrot with:
  GET  /api/shops  -> the JSON produced by functions/api/shops.js (local-api-shops.json)
  POST /api/track  -> 204, payloads recorded to local-api-track.jsonl
  GET  /api/stats  -> small stub
Used only for local testing before deploying to Cloudflare Pages.
"""
import http.server
import json
import os
import pathlib
import socketserver
import sys

ROOT = pathlib.Path(os.environ.get('GDS_ROOT', '/workspace/tmp/gds-karrot-v3'))
SHOPS_JSON = ROOT / 'local-api-shops.json'
TRACK_LOG = ROOT / 'local-api-track.jsonl'


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def log_message(self, *a):
        pass

    def _json(self, obj, status=200):
        data = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/api/shops':
            if not SHOPS_JSON.exists():
                self._json({'ok': False, 'error': 'local catalog missing'}, 503)
                return
            self.send_response(200)
            data = SHOPS_JSON.read_bytes()
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        if path == '/api/stats':
            self._json({'ok': True, 'stub': True})
            return
        return super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        length = int(self.headers.get('Content-Length') or 0)
        body = self.rfile.read(length) if length else b''
        if path == '/api/track':
            try:
                rec = json.loads(body.decode('utf-8'))
            except Exception:
                rec = {'raw': body.decode('utf-8', 'replace')}
            with open(TRACK_LOG, 'a', encoding='utf-8') as f:
                f.write(json.dumps(rec, ensure_ascii=False) + '\n')
            self.send_response(204)
            self.end_headers()
            return
        self.send_response(404)
        self.end_headers()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def serve(port=8799):
    return Server(('127.0.0.1', port), Handler)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8799
    srv = serve(port)
    print(f'serving {ROOT} on http://127.0.0.1:{port}')
    srv.serve_forever()
