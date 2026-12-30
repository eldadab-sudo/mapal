from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [360,1280,320]:
  t=b.new_page(viewport={'width':w,'height':820})
  t.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8192/')
  assert t.evaluate('window.scrollY')==0
  assert t.is_visible('#begin') and not t.is_visible('#year')
  assert t.evaluate('document.body.scrollWidth')==w
  t.click('#begin',timeout=4000)
  assert t.is_visible('#year')
  t.click('.appLogo')
  assert t.is_visible('#begin')
  for view in ["landing","about"]:
   if view=="about": t.click("#more"); t.click(".infoNav [data-view=about]")
   content=t.inner_text("#"+view)
   assert all(word in content for word in ["AI","משרד החינוך","העשרה","תלמידים","מורים","הורים","מבדק"])
   assert t.evaluate("document.body.scrollWidth")==w
   t.click("#"+view+" a[href$=progress]")
   assert t.is_visible("#progress")
   t.click(".appLogo")
  print(w,'OK')
