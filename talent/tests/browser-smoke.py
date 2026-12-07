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
    assert page.locator('#S02 #D01').count()==1
    assert page.locator('#main .v17-filter').count()==0
    assert page.locator('#main .v15-actions').count()==0
    assert page.locator('#D07 #D14').count()==1
    print('filter height:',page.locator('#D01').bounding_box()['height'])
    page.locator('#D14').select_option('completion')
    assert page.locator('#D07 .v17-bar').first.get_attribute('data-unit')==page.locator('#D08 .v17-bar').first.get_attribute('data-unit')
    page.locator('#D07 .v17-bar').first.click()
    assert page.locator('#D07 .v17-bar').first.get_attribute('data-person')
    page.locator('#D08 .v17-bar').first.click()
    assert page.locator('.drawerbg').count()==1
    page.evaluate('closeDrawer()')
    page.get_by_role('button',name='← Компания').click()
    assert page.locator('select[name="unit"]').input_value()=='Все подразделения'
    page.locator('#D14').select_option('name')
    page.screenshot(path='/mnt/data/FL_v17.1.1_overview.png')
    assert page.locator('.v17-kpi').count()==4
    assert page.evaluate('db.people.length')==163
    assert page.evaluate('db.enrollments.length')==63
    assert page.evaluate('db.courses.length')==8
    assert page.evaluate('db.people[0].name')==seed['people'][0]['name']
    assert page.evaluate('db.enrollments[0].note')=='Проверка сохранности'
    assert page.evaluate('db.customTestMarker.preserve') is True
    page.locator('select[name="unit"]').select_option('Продажи')
    assert '47' in page.locator('.v17-kpi').first.inner_text()
    page.locator('select[name="type"]').select_option('Обязательное')
    page.locator('select[name="period"]').select_option('month')
    assert page.locator('.v17-kpi').count()==4
    page.locator('button[title="Сброс фильтров"]').click()
    page.locator('.v17-bar').first.click()
    assert page.locator('#v17-register').get_by_text('Подробнее',exact=True).count()>0
    page.locator('#v17-register').get_by_text('Подробнее',exact=True).first.click()
    assert page.locator('.drawerbg').count()==1
    page.evaluate('closeDrawer()')
    page.locator('button[title="Сброс фильтров"]').click()
    page.locator('#v17-query').fill('Тестовая пользовательская запись')
    assert '1 из 1' in page.locator('.v17-kpi').first.inner_text()
    page.locator('button[title="Сброс фильтров"]').click()
    page.locator('select[aria-label="Показатель тепловой карты"]').select_option('overdue')
    assert page.locator('.v17-heat').count()>0
    page.locator('.v17-heat').first.click()
    assert page.locator('select[name="unit"]').input_value()!='Все подразделения'
    page.locator('button[title="Сброс фильтров"]').click()
    page.locator('button').filter(has_text='Просроченные назначения').first.click()
    assert page.locator('#v17-register tbody').inner_text()
    with page.expect_download() as d:
        page.get_by_role('button',name='Экспорт CSV').click()
    assert d.value.suggested_filename.endswith('.csv')
    for key in ['courses','scorm','paths','enrollments','onboarding','knowledge','assessment','idp','360','reserve','advanced','rules','reports','settings']:
        page.evaluate('(k)=>go("talent",k)',key)
        assert len(page.locator('#main').inner_text())>40,key
    for key in ['inbox','tasks','people','units']:
        page.evaluate('(k)=>go(k)',key)
        assert len(page.locator('#main').inner_text())>40,key
    page.evaluate('go("talent","overview")');page.evaluate('v17Reset()')
    page.evaluate('persist()')
    assert page.evaluate('JSON.parse(localStorage.getItem(KEY)).customTestMarker.preserve') is True
    assert page.evaluate('JSON.parse(localStorage.getItem(KEY)).enrollments[0].note')=='Проверка сохранности'
    page.set_viewport_size({'width':390,'height':844})
    assert page.locator('.v17-kpi').count()==4
    page.get_by_role('button',name='Открыть меню').click()
    assert page.locator('#sidebar').is_visible()
    page.locator('#sidebar').get_by_role('button',name='Управление обучением').click()
    assert page.locator('.v17-learning-tabs').is_visible()
    assert not errors,errors
    print('PASS: 18 переходов; KPI; совместные фильтры; поиск; drill-down; тепловая карта; экспорт; мобильная отрисовка; пользовательские записи в тестовом хранилище; нет pageerror.')
    browser.close()
