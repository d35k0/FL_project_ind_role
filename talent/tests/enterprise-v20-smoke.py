from pathlib import Path
import re, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source=(root/'index.html').read_text(encoding='utf-8')
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text(encoding='utf-8')+'</style>',source)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text(encoding='utf-8')+'</script>',html)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.set_content(html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:(()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};})()});</script>',1))
 page.get_by_label('Тестовая учётная запись').select_option('demo-manager-0');page.get_by_role('button',name='Моя команда',exact=True).click();assert page.locator('#main tbody tr').count()>1
 page.get_by_role('button',name='Обучение команды',exact=True).click();page.get_by_role('button',name='Назначить курс',exact=True).click();assert page.locator('select[name="employee"] option').count()>1;assert page.evaluate("Array.from(document.querySelectorAll('select[name=employee] option')).every(o=>!o.value||FL20.assignmentAllowed(o.value))")
 page.evaluate('closeDrawer()');page.get_by_label('Рабочее пространство').select_option('employee');page.get_by_role('button',name='Моё обучение',exact=True).click();assert page.locator('#LP00').count()==1;assert page.locator('#LP00 select').count()==0;assert not page.evaluate("FL20.learnerAllowed('EMP-0001')")
 page.get_by_label('Тестовая учётная запись').select_option('demo-admin');page.evaluate("go('talent','v20assessment')");page.locator('input[name=skill]').fill('Тест компетенции');page.locator('form').filter(has=page.locator('input[name=skill]')).get_by_role('button',name='Сохранить').click();assert page.evaluate('db.enterpriseV20.competencies.length')==1
 page.evaluate("go('talent','v20calendar')");page.locator('input[name=title]').fill('Тест обучения');page.locator('input[name=date]').fill('2026-12-10');page.locator('input[name=planHours]').fill('4');page.locator('form').get_by_role('button',name='Сохранить').click();assert page.evaluate('db.enterpriseV20.activities.length')==1
 assert not errors,errors;print('PASS v20: role routing, scoped audience, personal learner, competency, calendar');b.close()
