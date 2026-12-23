"""Check a deployment ZIP over loopback from a clean extraction."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import tempfile
from threading import Thread
from urllib.request import urlopen
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
dist = root / 'release'
digests = {line[66:]: line[:64] for line in (dist / 'FILES.sha256').read_text().splitlines()}
archive = dist / 'Grip-School-v2.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest() == (dist / 'Grip-School-v2.zip.sha256').read_text().split()[0]
with tempfile.TemporaryDirectory() as folder, ZipFile(archive) as check:
    assert sorted(check.namelist()) == sorted(digests)
    check.extractall(folder)
    class QuietServer(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=folder, **kw)
        def log_message(self, *args):
            return
    with ThreadingHTTPServer(('127.0.0.1', 0), QuietServer) as server:
        thread = Thread(target=server.serve_forever)
        thread.start()
        try:
            def load(name):
                with urlopen('http://127.0.0.1:%s/' % server.server_port + name, timeout=20) as r:
                    assert r.status == 200
                    raw = r.read()
                    assert raw and len(raw) == int(r.headers.get('Content-Length'))
                    h = hashlib.sha256(raw).hexdigest()
                    assert h == digests[name or 'index.html']
                    assert h == hashlib.sha256((root / 'web' / (name or 'index.html')).read_bytes()).hexdigest()
                    if name.endswith('.wasm'):
                        assert r.headers.get_content_type() == 'application/wasm'
                    return len(raw)
            assert load('') == load('index.html')
            with ThreadPoolExecutor(4) as pool:
                total = sum(pool.map(load, digests))
            print('Launch ZIP. All %d responses match the release, including the decoder. %d bytes.' % (len(digests), total))
        finally:
            server.shutdown()
            thread.join()
