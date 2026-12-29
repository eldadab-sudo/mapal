import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in [320, 1280]:
        page = browser.new_page(viewport={'width':width,'height':850})
        page.set_default_timeout(5000)
        page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
        page.click('[data-view=pricing]')
        assert page.locator('.rates strong').all_text_contents()[:3]==['29 ₪','99 ₪','699 ₪']
        for n,total in [(1,60),(100,6000),(101,6045),(300,15000),(500,24000),(501,24030),(1000,39000),('',None),(0,None),(-1,None),(1.5,None)]:
            page.fill('#pupils',str(n))
            result=page.inner_text('#annualCost')
            assert result.startswith(f'{total:,} ₪' if total else 'הזינו'),result
            assert page.evaluate('document.body.scrollWidth')==width
        print(width,'OK')
