import os, pathlib
os.environ['LD_LIBRARY_PATH'] = ':'.join([
    '/workspace/tmp_view/pangoroot/usr/lib/x86_64-linux-gnu',
    '/workspace/work/blogfmt/libs/usr/lib/x86_64-linux-gnu',
    '/workspace/lo/root/usr/lib/x86_64-linux-gnu',
])
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path('/workspace/work/repo/dream')
OUT = pathlib.Path('/workspace/downloads')
OUT.mkdir(parents=True, exist_ok=True)

def wait_fonts(pg):
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.fonts.ready")
    pg.wait_for_timeout(500)

with sync_playwright() as p:
    b = p.chromium.launch()
    url = (ROOT / '_v2a-royalblue/index.html').as_uri()

    pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    pg.goto(url, wait_until='load'); wait_fonts(pg)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(200)
    print('height', pg.evaluate("document.documentElement.scrollHeight"))
    pg.screenshot(path=str(OUT / '드림-시안A-로얄블루-데스크톱.png'), full_page=True)
    pg.close()

    pg = b.new_page(viewport={'width': 1440, 'height': 940}, device_scale_factor=2)
    pg.goto(url, wait_until='load'); wait_fonts(pg)
    pg.screenshot(path=str(OUT / '드림-시안A-로얄블루-상단.png'))
    pg.close()

    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    pg.goto(url, wait_until='load'); wait_fonts(pg)
    pg.screenshot(path=str(OUT / '드림-시안A-로얄블루-모바일.png'), full_page=True)
    pg.close()
    b.close()
print('done')
