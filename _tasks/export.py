import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 t.goto('http://127.0.0.1:8192/')
 data=t.evaluate('''()=>GRADE_NAMES.map((name,i)=>({name,subjects:subjectsFor(i+1).map(s=>({name:s.name,topics:s.topics}))}))''')
 assert len(data)==12 and sum(len(s['topics']) for g in data for s in g['subjects'])==1066
 json.dump(data,open('catalog.json','w'),ensure_ascii=False)
