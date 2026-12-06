import os, pathlib
os.environ['LD_LIBRARY_PATH'] = ':'.join([
    '/workspace/tmp_view/pangoroot/usr/lib/x86_64-linux-gnu',
    '/workspace/work/blogfmt/libs/usr/lib/x86_64-linux-gnu',
    '/workspace/lo/root/usr/lib/x86_64-linux-gnu',
])
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path('/workspace/work/repo/ascentplan')
OUT = ROOT / 'captures'
OUT.mkdir(parents=True, exist_ok=True)
URL = (ROOT / 'index.html').as_uri()


def warm(pg):
    """폰트와 lazy 이미지를 모두 불러온 뒤 맨 위로 돌아온다."""
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.fonts.ready")
    pg.wait_for_timeout(400)
    h = pg.evaluate("document.documentElement.scrollHeight")
    vh = pg.evaluate("window.innerHeight")
    y = 0
    while y < h:
        pg.evaluate(f"window.scrollTo(0,{y})")
        pg.wait_for_timeout(120)
        y += vh
    pg.wait_for_timeout(500)
    pg.evaluate("window.scrollTo(0,0)")
    pg.wait_for_timeout(300)


with sync_playwright() as p:
    b = p.chromium.launch()

    # 데스크톱 전체 · 상단
    pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    pg.goto(URL, wait_until='load'); warm(pg)
    print('desktop', pg.evaluate("document.documentElement.scrollWidth"), pg.evaluate("document.documentElement.scrollHeight"))
    pg.screenshot(path=str(OUT / '어센트플랜-데스크톱-1440.png'), full_page=True)
    pg.close()

    pg = b.new_page(viewport={'width': 1440, 'height': 940}, device_scale_factor=2)
    pg.goto(URL, wait_until='load'); warm(pg)
    pg.screenshot(path=str(OUT / '어센트플랜-데스크톱-상단.png'))
    pg.close()

    # 모바일 전체 · 상단
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    pg.goto(URL, wait_until='load'); warm(pg)
    print('mobile', pg.evaluate("document.documentElement.scrollWidth"), pg.evaluate("document.documentElement.scrollHeight"))
    pg.screenshot(path=str(OUT / '어센트플랜-모바일-390.png'), full_page=True)
    pg.screenshot(path=str(OUT / '어센트플랜-모바일-상단.png'))
    pg.close()

    # 섹션별(데스크톱)
    pg = b.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
    pg.goto(URL, wait_until='load'); warm(pg)
    for sel, name in [('#fields', '사업분야'), ('#consulting', '경영컨설팅'),
                      ('#process', '진행절차'), ('#visit', '오시는길'), ('#contact', '상담문의')]:
        el = pg.query_selector(sel)
        el.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
        el.screenshot(path=str(OUT / f'어센트플랜-{name}.png'))
    pg.close()

    b.close()
print('rendered ->', OUT)
