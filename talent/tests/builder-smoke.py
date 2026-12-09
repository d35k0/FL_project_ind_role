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
    page.evaluate('go("talent","courses")')
    page.locator('[id="L.C03"]').click()
    page.locator('dialog').get_by_label('Название',exact=True).fill('Проверочный курс')
    page.locator('dialog').get_by_role('button',name='Новый урок · 0').click()
    page.locator('dialog').get_by_role('button',name='+ Текст',exact=True).click()
    page.locator('dialog').locator('textarea').fill('Исходное содержание')
    page.locator('dialog').get_by_role('button',name='+ Ссылка',exact=True).click()
    page.locator('dialog').get_by_label('Путь в репозитории или HTTPS-ссылка').fill('javascript:alert(1)')
    page.locator('dialog').get_by_role('button',name='Опубликовать',exact=True).click()
    assert 'допустимую ссылку' in page.locator('.cb-notice').inner_text()
    page.locator('dialog').get_by_label('Путь в репозитории или HTTPS-ссылка').fill('assets/learning/documents/test.pdf')
    page.locator('dialog').get_by_role('button',name='Предпросмотр',exact=True).click()
    assert 'Исходное содержание' in page.locator('.cb-preview').inner_text()
    assert page.locator('.cb-preview a').get_attribute('href')=='assets/learning/documents/test.pdf'
    page.locator('dialog').get_by_role('button',name='Закрыть',exact=True).click()
    assert page.evaluate('db.courses.length')==8
    key=page.evaluate('Object.keys(db.courseBuilder.drafts)[0]')
    page.locator('[id="L.C01"] tr').filter(has_text='Проверочный курс').get_by_role('button',name='Конструктор').click()
    page.locator('dialog').get_by_role('button',name='Опубликовать',exact=True).click()
    assert page.evaluate('db.courses.length')==9
    assert page.evaluate('(id)=>db.courseBuilder.versions[id][0].content.modules[0].lessons[0].blocks[0].content',key)=='Исходное содержание'
    page.locator('[id="L.C01"] tr').filter(has_text='Проверочный курс').get_by_role('button',name='Конструктор').click()
    page.locator('dialog').get_by_role('button',name='Новый урок · 2').click()
    page.locator('dialog').get_by_role('button',name='Текст · Текст').click()
    page.locator('dialog').locator('textarea').fill('Новая редакция')
    page.locator('dialog').get_by_role('button',name='Опубликовать',exact=True).click()
    assert page.evaluate('(id)=>db.courseBuilder.versions[id].map(v=>v.content.modules[0].lessons[0].blocks[0].content)',key)==['Исходное содержание','Новая редакция']
    assert page.evaluate('db.enrollments.length')==63
    assert page.evaluate('db.people.length')==163
    assert page.evaluate('(id)=>JSON.parse(localStorage.getItem(KEY)).courseBuilder.versions[id].length',key)==2
    page.locator('[id="L.C01"] tr').filter(has_text='Проверочный курс').get_by_role('button',name='Копировать').click()
    page.locator('dialog').get_by_role('button',name='Закрыть',exact=True).click()
    assert page.evaluate('Object.values(db.courseBuilder.drafts)[0].title')=='Проверочный курс — копия'
    assert page.evaluate('(id)=>Object.values(db.courseBuilder.drafts)[0].modules[0].id!==db.courseBuilder.versions[id][1].content.modules[0].id',key)
    assert not errors,errors
    print('PASS: Course Builder — создание, ссылки, черновик, предпросмотр, публикация, версии, копирование и сохранность исходных записей.')
    browser.close()
