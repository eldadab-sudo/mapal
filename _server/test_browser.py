import secrets
from playwright.sync_api import sync_playwright

if __name__=="__main__":
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        t=b.new_page(viewport={"width":320,"height":800})
        t.set_default_timeout(4000)
        t.goto("http://127.0.0.1:8293/signup/")
        alias="demo"+secrets.token_hex(4)
        password=secrets.token_urlsafe(22)
        t.fill("#id_username","050-000-0000")
        t.fill("#id_password1",password)
        t.fill("#id_password2",password)
        t.check("#id_adult")
        t.click("form button")
        assert "עד 8 ספרות" in t.inner_text("form")
        assert not t.input_value("#id_password1") and not t.input_value("#id_password2")
        t.fill("#id_username",alias)
        t.fill("#id_password1",password)
        t.fill("#id_password2",password)
        t.check("#id_adult")
        assert t.evaluate('document.documentElement.scrollWidth')==320
        t.click("form button")
        t.wait_for_selector('[action="/logout/"]')
        t.click("[action='/logout/'] button")
        t.fill("#id_username",alias)
        t.fill("#id_password",password)
        t.click("form button")
        t.wait_for_selector('[action="/logout/"]')
        assert alias in t.inner_text('h1')
        print('Mobile account creation, logout and login OK')
