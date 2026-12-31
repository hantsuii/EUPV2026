"""Local preview with explicit JavaScript MIME types (Windows registry may use text/plain)."""
import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlparse
from urllib.request import Request, urlopen

class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js':'text/javascript', '.mjs':'text/javascript'}

    def do_GET(self):
        if urlparse(self.path).path == '/api/map-tile':
            self.proxy_map_tile()
            return
        super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path == '/api/geocode':
            self.proxy_geocode()
            return
        self.send_error(404)

    def send_json(self, status, data, extra_headers=None):
        body = json.dumps(data).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        for key, value in (extra_headers or {}).items():
            self.send_header(key, value)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def proxy_geocode(self):
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length < 1 or length > 8192:
                self.send_json(400, {'error': 'Invalid request size'})
                return
            body = json.loads(self.rfile.read(length))
        except (ValueError, json.JSONDecodeError):
            self.send_json(400, {'error': 'Invalid JSON'})
            return

        value = body.get('query') if isinstance(body, dict) else None
        query = value.strip() if isinstance(value, str) else ''
        if not query or len(query) > 1000:
            self.send_json(400, {'error': 'Invalid address query'})
            return
        request = Request(
            'https://photon.komoot.io/api/?' + urlencode({'q': query, 'limit': '1', 'lang': 'en'}),
            headers={
                'Accept': 'application/geo+json, application/json',
                'User-Agent': 'EUPV2026 Delivery Address Map/1.0 (+https://github.com/hantsuii/EUPV2026/issues)',
            },
        )
        try:
            with urlopen(request, timeout=15) as response:
                data = json.loads(response.read())
            features = data.get('features', []) if isinstance(data, dict) else []
            coordinates = features[0].get('geometry', {}).get('coordinates') if features else None
            if not isinstance(coordinates, list) or len(coordinates) < 2:
                coordinates = None
            self.send_json(200, {'coordinates': coordinates[:2] if coordinates else None, 'provider': 'Photon'})
        except HTTPError as error:
            if error.code in (502, 503, 504, 521):
                self.proxy_nominatim(query)
                return
            retry_after = error.headers.get('Retry-After')
            headers = {'Retry-After': retry_after} if retry_after else None
            self.send_json(error.code, {'error': 'Photon HTTP ' + str(error.code)}, headers)
        except (URLError, TimeoutError, ValueError):
            self.proxy_nominatim(query)

    def proxy_nominatim(self, query):
        request = Request(
            'https://nominatim.openstreetmap.org/search?' + urlencode({'q': query, 'format': 'jsonv2', 'limit': '1'}),
            headers={
                'Accept': 'application/json',
                'User-Agent': 'EUPV2026 Delivery Address Map/1.0 (+https://github.com/hantsuii/EUPV2026/issues)',
            },
        )
        try:
            with urlopen(request, timeout=15) as response:
                data = json.loads(response.read())
            first = data[0] if isinstance(data, list) and data else None
            coordinates = [float(first['lon']), float(first['lat'])] if first else None
            self.send_json(200, {'coordinates': coordinates, 'provider': 'Nominatim'})
        except HTTPError as error:
            retry_after = error.headers.get('Retry-After')
            headers = {'Retry-After': retry_after} if retry_after else None
            self.send_json(502, {'error': 'Photon and Nominatim unavailable (HTTP ' + str(error.code) + ')'}, headers)
        except (URLError, TimeoutError, ValueError, KeyError, TypeError):
            self.send_json(502, {'error': 'Photon and Nominatim are unavailable'})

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
