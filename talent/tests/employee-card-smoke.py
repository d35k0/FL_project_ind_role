from pathlib import Path
import re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text()+'</script>',html)
html=html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:(()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})()});</script>',1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for w,h in [(1920,1080),(1440,900),(1366,768)]:
  page=b.new_page(viewport={'width':w,'height':h});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html,wait_until='load')
  assert page.locator('.v17-kpi').count()==4
  assert page.locator('#D01').bounding_box()['height']>=32
  page.evaluate('''()=>{Object.assign(db.people[0],{name:'Тестовый Сотрудник',personnelNumber:'ФЛ152',workSchedule:'Пятидневка',companyTenureYears:1,status:'Работает',location:'',start:''});go('people');openDetail('person',db.people[0].id)}''')
  text=page.locator('.drawer').inner_text();assert all(x in text for x in ['Тестовый Сотрудник','ФЛ152','Пятидневка','1 год','Работает']);assert 'EMP-' not in text and 'Локация' not in text and 'Принят' not in text
  assert not errors,errors;print(f'PASS {w}x{h}: KPI, filters, employee card');page.close()
 b.close()
