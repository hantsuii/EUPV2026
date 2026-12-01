"""Local preview with explicit JavaScript MIME types (Windows registry may use text/plain)."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js':'text/javascript', '.mjs':'text/javascript'}

    def do_GET(self):
        if urlparse(self.path).path == '/api/map-tile':
            self.proxy_map_tile()
            return
        super().do_GET()

    def proxy_map_tile(self):
        params = parse_qs(urlparse(self.path).query)
        try:
            z, x, y = (int(params[key][0]) for key in ('z', 'x', 'y'))
        except (KeyError, IndexError, ValueError):
            self.send_error(400, 'Invalid tile coordinates')
            return
        if z < 0 or z > 19 or x < 0 or y < 0 or x >= 2 ** z or y >= 2 ** z:
            self.send_error(400, 'Invalid tile coordinates')
            return
        referer = 'http://{}:{}/'.format(self.server.server_address[0], self.server.server_port)
        request = Request(
            'https://tile.openstreetmap.org/{}/{}/{}.png'.format(z, x, y),
            headers={
                'Accept': 'image/png,image/*;q=0.8,*/*;q=0.5',
                'User-Agent': 'EUPV2026 Delivery Address Map/1.0 (+https://github.com/hantsuii/EUPV2026/issues)',
                'Referer': referer,
            },
        )
        try:
            with urlopen(request, timeout=20) as response:
                body = response.read()
                cache_control = response.headers.get('Cache-Control', 'public, max-age=604800')
                self.send_response(response.status)
                self.send_header('Content-Type', 'image/png')
                self.send_header('Cache-Control', cache_control)
                self.send_header('X-Content-Type-Options', 'nosniff')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
        except HTTPError as error:
            self.send_error(error.code, 'Map tile unavailable')
        except (URLError, TimeoutError):
            self.send_error(502, 'Map tile service unavailable')

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8766)
    args=parser.parse_args()
    handler=partial(Handler,directory=str(Path(__file__).resolve().parent.parent))
    print(f'Preview: http://127.0.0.1:{args.port}',flush=True)
    ThreadingHTTPServer(('127.0.0.1',args.port),handler).serve_forever()
