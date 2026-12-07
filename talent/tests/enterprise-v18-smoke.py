"""Chromium smoke test using inlined local sources and a test Storage implementation.
Not a replacement for HTTP/real-storage acceptance testing. Requires Python playwright and Chromium.
"""
from pathlib import Path
import re, json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
source=(root/'index.html').read_text(encoding='utf-8')
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (root/m[1]).read_text(encoding='utf-8')+'</style>',source)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text(encoding='utf-8')+'</script>',html)
seed=json.JSONDecoder().raw_decode((root/'js/legacy/demo-data.js').read_text(encoding='utf-8').split('const INITIAL=')[1])[0]
seed['_flSchemaVersion']=4
seed['people'][0]['name']='Тестовая пользовательская запись'
seed['customTestMarker']={'preserve':True}
seed['enrollments'][0]['note']='Проверка сохранности'
key='fl_hr_workspace_v3_state'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    storage={key:json.dumps(seed,ensure_ascii=False),'fl_talent_sidebar_collapsed_v2':'0'}
    storage_script='<script>Object.defineProperty(window,"localStorage",{value:(()=>{const m=new Map(Object.entries('+json.dumps(storage,ensure_ascii=False).replace('</','<\\/')+'));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};})()});</script>'
    page.set_content(html.replace('<head>','<head>'+storage_script,1),wait_until='load')
    page.on('dialog',lambda d:d.accept())
    page.set_default_timeout(5000)
    page.evaluate('go("talent","courses")')
    page.locator('[id="L.C03"]').click()
    page.locator('dialog').get_by_label('Название',exact=True).fill('V18 проверка')
    page.locator('dialog').get_by_label('Выдавать локальный сертификат').check()
    page.locator('dialog').get_by_role('button',name='Новый урок · 0').click()
    page.locator('dialog').get_by_role('button',name='+ Текст',exact=True).click()
    page.locator('dialog textarea').fill('Материал курса')
    page.locator('dialog').get_by_role('button',name='+ Практическое задание',exact=True).click()
    page.locator('dialog textarea').fill('Покажите навык')
    page.locator('dialog').get_by_role('button',name='Опубликовать',exact=True).click()
    cid=page.evaluate('db.courses.at(-1).id')
    pid=seed['people'][0]['id']
    page.evaluate('go("talent","enrollments");FL18.assignForm()')
    page.locator('.drawer select[name="course"]').select_option(cid)
    page.locator('.drawer select[name="employee"]').select_option(pid)
    page.locator('.drawer button[type="submit"]').click()
    eid=page.evaluate('db.enrollments.at(-1).id')
    assert page.evaluate('db.enrollments.at(-1).courseVersion')==1
    page.evaluate('go("talent","learner")')
    page.locator('#LP00 select').select_option(pid)
    page.locator('#LP00 tr').filter(has_text='V18 проверка').get_by_role('button',name='Открыть').click()
    assert page.locator('#LP02 button').nth(1).is_disabled()
    page.get_by_role('button',name='Подтверждаю ознакомление').click()
    assert page.evaluate('db.enrollments.at(-1).progress')==50
    page.locator('#LP02 button').nth(1).click()
    page.locator('#LP03 textarea').fill('Навык подтверждён на практике')
    page.get_by_role('button',name='Отправить наставнику').click()
    assert page.evaluate('db.enrollments.at(-1).status')=='В процессе'
    page.locator('#LP01').get_by_role('button',name='Закрыть').click()
    page.evaluate('go("talent","practice")')
    page.get_by_role('button',name='Проверить',exact=True).click()
    page.locator('.drawer input[name="reviewer"]').fill('Наставник')
    page.locator('.drawer textarea[name="comment"]').fill('Принято')
    page.locator('.drawer button[type="submit"]').click()
    assert page.evaluate('db.enrollments.at(-1).progress')==100
    assert page.evaluate('db.enrollments.at(-1).status')=='Завершено'
    assert page.evaluate('!!db.enrollments.at(-1).certificate')
    # repeat creates a new record without changing historic version
    page.evaluate('go("talent","enrollments");FL18.assignForm()')
    page.locator('.drawer select[name="course"]').select_option(cid)
    page.locator('.drawer select[name="employee"]').select_option(pid)
    page.locator('.drawer input[name="repeat"]').check()
    page.locator('.drawer button[type="submit"]').click()
    assert page.evaluate('(id)=>db.enrollments.filter(e=>e.courseId===id).length',cid)==2
    assert page.evaluate('(id)=>db.enrollments.find(e=>e.id===id).status',eid)=='Завершено'
    # questionnaire creation, assignment, answer, calculation
    page.evaluate('go("talent","surveys")')
    page.get_by_role('button',name='+ Опрос',exact=True).click()
    page.locator('.drawer input').first.fill('Опрос v18')
    page.locator('.drawer button').filter(has_text='Опубликовать').click()
    sid=page.evaluate('db.learningV18.surveys[0].id')
    page.locator('[id="L.F03"] tr').filter(has_text='Опрос v18').get_by_role('button',name='Назначить',exact=True).click()
    page.locator('.drawer select[name="employee"]').select_option(pid)
    page.locator('.drawer button[type="submit"]').click()
    page.evaluate('go("talent","learner")')
    page.locator('#LP00 select').select_option(pid)
    page.get_by_role('button',name='Ответить',exact=True).click()
    page.locator('.drawer input[type="radio"][value="10"]').check()
    page.get_by_role('button',name='Отправить ответы').click()
    assert page.evaluate('db.learningV18.responses.length')==1
    page.evaluate('go("talent","surveys")')
    assert '+100' in page.locator('.fl18-metrics').first.inner_text()
    # budget plan and request -> commitment -> paid
    page.evaluate('go("talent","budget")')
    def budget(kind,amount):
        page.get_by_role('button',name='+ Запись',exact=True).click()
        page.locator('.drawer select[name="kind"]').select_option(kind)
        page.locator('.drawer input[name="category"]').fill('Обязательное')
        page.locator('.drawer input[name="amount"]').fill(str(amount))
        page.locator('.drawer textarea[name="note"]').fill('Тест')
        page.locator('.drawer button[type="submit"]').click()
    budget('plan',1000);budget('request',300)
    page.get_by_role('button',name='Утвердить',exact=True).click()
    assert page.evaluate('FL18Core.budget(db.learningV18.budget).available')==700
    page.get_by_role('button',name='Оплачено',exact=True).click()
    assert page.evaluate('FL18Core.budget(db.learningV18.budget).fact')==300
    assert page.evaluate('FL18Core.budget(db.learningV18.budget).commitments')==0
    for tab in ['overview','courses','paths','enrollments','surveys','learner','practice','budget','matrix','advanced','settings']:
        page.evaluate('(tab)=>go("talent",tab)',tab)
        assert len(page.locator('#main').inner_text())>40,tab
    assert page.evaluate('db.people.length')==163
    assert page.evaluate('db.customTestMarker.preserve') is True
    assert page.evaluate('JSON.parse(localStorage.getItem(KEY)).learningV18.responses.length')==1
    assert not errors,errors
    print('PASS: publish, assignment, sequential blocks, practice review, certificate, repeat, survey response, NPS, budget workflow, old data, routes')
    browser.close()
