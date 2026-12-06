import os, pathlib, sys
os.environ['LD_LIBRARY_PATH'] = ':'.join([
    '/workspace/tmp_view/pangoroot/usr/lib/x86_64-linux-gnu',
    '/workspace/work/blogfmt/libs/usr/lib/x86_64-linux-gnu',
    '/workspace/lo/root/usr/lib/x86_64-linux-gnu',
])
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path('/workspace/work/repo/dream')
OUT = pathlib.Path('/workspace/downloads')
TAG = sys.argv[1] if len(sys.argv) > 1 else '밝은그린'

pages = {'A': ROOT / '_v2a/index.html', 'B': ROOT / '_v2b/index.html'}

def wait_fonts(pg):
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.fonts.ready")
    pg.wait_for_timeout(500)

with sync_playwright() as p:
    b = p.chromium.launch()
    for tag, path in pages.items():
        url = path.as_uri()

        # desktop full page
        pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        pg.goto(url, wait_until='load')
        wait_fonts(pg)
        pg.evaluate("window.scrollTo(0,0)")
        pg.wait_for_timeout(200)
        h = pg.evaluate("document.documentElement.scrollHeight")
        pg.screenshot(path=str(OUT / f'드림-시안{tag}-{TAG}-데스크톱.png'), full_page=True)
        print(tag, 'desktop', 1440, h)
        pg.close()

        # desktop top crop at 2x for legible text
        pg = b.new_page(viewport={'width': 1440, 'height': 940}, device_scale_factor=2)
        pg.goto(url, wait_until='load')
        wait_fonts(pg)
        pg.screenshot(path=str(OUT / f'드림-시안{tag}-{TAG}-상단.png'))
        pg.close()

        # mobile full page
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg.goto(url, wait_until='load')
        wait_fonts(pg)
        mh = pg.evaluate("document.documentElement.scrollHeight")
        sw = pg.evaluate("document.documentElement.scrollWidth")
        pg.screenshot(path=str(OUT / f'드림-시안{tag}-{TAG}-모바일.png'), full_page=True)
        print(tag, 'mobile css-height', mh, 'scrollWidth', sw)
        pg.close()

    b.close()
print('rendered')
