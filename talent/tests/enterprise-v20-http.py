"""Real HTTP origin, browser LocalStorage, role/campaign/IDP workflow; no screenshots."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os, re, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root.parent)))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  inline=os.environ.get('FL20_INLINE_TEST')=='1'
  def load_inline(storage=None):
   source=(root/'index.html').read_text(encoding='utf-8');html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text(encoding='utf-8')+'</style>',source);html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text(encoding='utf-8')+'</script>',html);encoded=json.dumps(storage or {},ensure_ascii=False).replace('</','<\\/')
   script='<script>Object.defineProperty(window,"localStorage",{configurable:true,value:(()=>{const m=new Map(Object.entries('+encoded+'));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};})()});</script>'
   page.goto('about:blank');page.set_content(html.replace('<head>','<head>'+script,1))
  if inline: load_inline()
  else: page.goto(f'http://127.0.0.1:{server.server_port}/talent/index.html')
  page.wait_for_selector('#D01');assert page.locator('#S02 #D01').count()==1
  def login(id): page.get_by_label('Тестовая учётная запись').select_option(id)
  def nav(title): page.get_by_role('button',name=title,exact=True).click()
  def admin(tab): page.evaluate(f"go('talent','{tab}')")
  eid=page.evaluate("db.enterpriseV20.accounts.find(a=>a.id==='demo-employee-0').employeeId")
  # Scoped assignment: choose a course the demo employee does not already have.
  cid=page.evaluate("(eid)=>db.courses.find(c=>!db.enrollments.some(e=>e.employeeId===eid&&e.courseId===c.id)).id",eid)
  login('demo-manager-0');nav('Обучение команды');nav('Назначить курс');page.locator('select[name=employee]').select_option(eid);page.locator('select[name=course]').select_option(cid);page.locator('.drawer form').get_by_role('button',name='Назначить').click()
  enr=page.evaluate("([e,c])=>db.enrollments.find(x=>x.employeeId===e&&x.courseId===c).id",[eid,cid]);assert enr
  login('demo-employee-0');nav('Моё обучение');assert page.locator('#LP00 select').count()==0;assert page.locator('#LP00 [data-id="'+enr+'"]').count()==1
  # Assessment template, task to both identities, submitted exactly once, explicit publish.
  login('demo-admin');admin('v20assessment');page.locator('input[name=skill]').fill('Экспертиза');page.locator('form').filter(has=page.locator('input[name=skill]')).get_by_role('button',name='Сохранить').click();skill=page.evaluate('db.enterpriseV20.competencies[0].id')
  f=page.locator('form').filter(has=page.locator('select[name=skills]'));f.locator('input[name=title]').fill('Профиль');f.locator('select[name=skills]').select_option(skill);f.get_by_role('button',name='Создать шаблон').click()
  f=page.locator('form').filter(has=page.locator('select[name=template]'));f.locator('input[name=title]').fill('Пилот оценки');f.locator('select[name=employee]').select_option(eid);f.locator('select[name=method]').select_option('both');f.locator('input[name=due]').fill('2026-12-31');f.get_by_role('button',name='Запустить').click()
  assert page.evaluate('db.enterpriseV20.assessmentTasks.length')==2
  login('demo-employee-0');nav('Моя оценка');page.locator('input[name=score0]').fill('3');nav('Отправить оценку');assert page.locator('input[name=score0]').count()==0
  login('demo-manager-0');nav('Оценка команды');page.locator('input[name=score0]').fill('4');nav('Отправить оценку');assert page.evaluate('db.enterpriseV20.assessmentResponses.length')==2;assert page.evaluate('db.lmsAssessments.filter(a=>a.campaignId).length')==0
  login('demo-admin');admin('v20assessment');nav('Опубликовать');assert page.evaluate('db.lmsAssessments.filter(a=>a.campaignId).length')==2
  # Assessment -> IDP -> calendar activity -> confirmed external learning -> progress.
  aid=page.evaluate('db.lmsAssessments.find(a=>a.campaignId).id');admin('v20development');f=page.locator('form');f.locator('select[name=employee]').select_option(eid);f.locator('input[name=goal]').fill('Улучшить навык');f.locator('input[name=action]').fill('Практика');f.locator('input[name=due]').fill('2026-12-31');f.locator('select[name=assessment]').select_option(aid);f.get_by_role('button',name='Сохранить').click();pid=page.evaluate('db.lmsPlans.find(p=>p.source===\'demo-v20\').id')
  admin('v20calendar');f=page.locator('form');f.locator('select[name=employee]').select_option(eid);f.locator('input[name=title]').fill('Практика');f.locator('input[name=date]').fill('2026-12-17');f.locator('input[name=planHours]').fill('2');f.locator('select[name=plan]').select_option(pid);f.get_by_role('button',name='Сохранить').click();nav('Подтвердить факт');assert page.evaluate('(id)=>db.lmsPlans.find(p=>p.id===id).progress',pid)==100
  # Reload persists records; admin default intentionally remains demo admin.
  if inline: load_inline({'fl_hr_workspace_v3_state':page.evaluate("localStorage.getItem('fl_hr_workspace_v3_state')")})
  else: page.reload()
  page.wait_for_selector('#D01');assert page.evaluate('db.enterpriseV20.assessmentResponses.length')==2;assert page.evaluate('(id)=>db.lmsPlans.find(p=>p.id===id).progress',pid)==100
  # CSV import and nested scope with fictional records.
  admin('v20accounts');files=[]
  for name,content in {
    'departments.csv':'departmentId;name;parentDepartmentId;status\nDEMO-D;Демо отдел;;active\nDEMO-S;Демо подотдел;DEMO-D;active\n',
    'positions.csv':'positionId;name;status\nDEMO-P;Демо должность;active\n',
    'employees.csv':'employeeId;displayName;departmentId;positionId;managerId;employmentStatus;effectiveFrom;effectiveTo\nDEMO-M;Демо руководитель;DEMO-D;DEMO-P;;active;2026-01-01;\nDEMO-E;Демо сотрудник;DEMO-S;DEMO-P;;active;2026-01-01;\n',
    'department_managers.csv':'departmentId;managerEmployeeId;includeChildDepartments;effectiveFrom;effectiveTo\nDEMO-D;DEMO-M;true;2026-01-01;\n',
    'user_accounts.csv':'id;employeeId;login;email;roles;defaultWorkspace;status\nDEMO-A;DEMO-M;demo.imported;;manager|employee;manager;active\nDEMO-B;DEMO-E;demo.imported.employee;;employee;employee;active\n'}.items(): files.append({'name':name,'mimeType':'text/csv','buffer':content.encode()})
  page.locator('input[type=file]').set_input_files(files);page.wait_for_function("db.people.some(p=>p.id==='DEMO-E')");login('DEMO-A');assert page.evaluate("FL20.assignmentAllowed('DEMO-E')");assert not page.evaluate("FL20.assignmentAllowed('EMP-0001')")
  page.set_viewport_size({'width':390,'height':844});nav('Моя команда');assert page.locator('#main').is_visible();assert page.evaluate("document.querySelector('.v20-layout').scrollHeight>=document.querySelector('.v20-layout').clientHeight")
  assert not errors,errors;print('PASS v20 '+('inline test storage' if inline else 'HTTP real LocalStorage')+': assignment, campaign, publish, linked IDP progress, CSV nested team, mobile');b.close()
finally:
 server.shutdown();server.server_close()
