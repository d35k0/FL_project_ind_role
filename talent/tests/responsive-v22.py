from pathlib import Path
import re
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for name in ['role-director.html','role-hr.html','role-recruit.html','talent/index.html']:
  f=root/name; html=f.read_text(); html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (f.parent/m[1]).read_text()+'</style>',html);html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (f.parent/m[1]).read_text()+'</script>',html)
  page=b.new_page(); page.set_content(html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:(()=>{let m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}})()});</script>',1));page.wait_for_selector('#main')
  for w,h in [(1920,1080),(1440,900),(1366,768),(800,700),(390,844)]:
   page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(80)
   result=page.evaluate('''()=>{let m=document.querySelector('#main'),r=m.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),document.documentElement.scrollWidth,innerWidth]}''');assert result[0]>0 and result[1]>0 and result[2]<=result[3]+1,(name,w,result);print(name,w,h,result)
  page.close()
 b.close()
