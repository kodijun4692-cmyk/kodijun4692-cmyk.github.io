import os, pathlib
os.environ['LD_LIBRARY_PATH'] = ':'.join([
    '/workspace/tmp_view/pangoroot/usr/lib/x86_64-linux-gnu',
    '/workspace/work/blogfmt/libs/usr/lib/x86_64-linux-gnu',
    '/workspace/lo/root/usr/lib/x86_64-linux-gnu',
])
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path('/workspace/work/repo/dream')
OUT = pathlib.Path('/workspace/downloads')

# 대안: 히어로 배경까지 어젯밤 시안과 같은 로열 블루 그라데이션으로 깐 경우
CSS = """
.hero{border-bottom:3px solid var(--blue-end) !important;
  background:linear-gradient(158deg,var(--blue-mid) 0%,var(--blue) 46%,var(--blue-end) 100%) !important;}
.hero .btn-solid{background:#fff !important;color:var(--blue-deep) !important;box-shadow:0 10px 24px rgba(8,24,54,.18) !important;}
.hero .btn-solid:hover{background:var(--blue-soft) !important;}
.hero .btn-line{border-color:rgba(255,255,255,.62) !important;}
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1440, 'height': 940}, device_scale_factor=2)
    pg.goto((ROOT / '_v2a-royalblue/index.html').as_uri(), wait_until='load')
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.fonts.ready")
    pg.wait_for_timeout(500)
    pg.add_style_tag(content=CSS)
    pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / '드림-시안A-로얄블루-상단-대안-히어로파랑.png'))
    b.close()
print('alt done')
