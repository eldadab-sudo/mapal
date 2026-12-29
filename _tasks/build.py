from pathlib import Path
Path("dist/server").mkdir(parents=True,exist_ok=True)
import json
data=Path('catalog.json').read_text()
page=Path('page.html').read_text().replace('__CATALOG__',data.replace('<','\\u003c'))
Path('dist/server/index.js').write_text('const catalog='+data+';const page='+json.dumps(page,ensure_ascii=False)+';\n'+Path('worker.mjs').read_text())
