# Petit serveur local pour tester l'appli sur le PC (Python 3, déjà installé).
# Fenêtre : PowerShell, dans le dossier mon-qg :
#   py tools/dev-server.py
# Puis ouvre http://localhost:5173 dans ton navigateur. Ctrl + C pour arrêter.
# (Le port 8080 est déjà pris sur ce PC par un autre programme.)

import functools
import http.server
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    # Types de fichiers imposés : Windows se trompe parfois pour les .js,
    # et le navigateur refuse alors de charger l'appli.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.webmanifest': 'application/manifest+json',
        '.json': 'application/json',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.md': 'text/plain; charset=utf-8',
    }

    def end_headers(self):
        # Pas de cache : chaque modification se voit tout de suite
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


handler = functools.partial(Handler, directory=ROOT)
with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), handler) as server:
    print(f'Mon QG : http://localhost:{PORT}  (Ctrl + C pour arrêter)', flush=True)
    server.serve_forever()
