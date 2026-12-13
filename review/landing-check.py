import os,hmac,hashlib,time,json,urllib.parse,subprocess,wave
from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageDraw
from io import BytesIO
TOKEN='123456:synthetic-pro-test-no-secret'
BASE='http://127.0.0.1:4201'
def context(browser,uid,width):
 fields={'user':json.dumps({'id':uid,'first_name':'Тестовый профиль'}),'auth_date':str(int(time.time())),'query_id':'pro-test'}
 key=hmac.digest(b'WebAppData',TOKEN.encode(),'sha256')
 fields['hash']=hmac.new(key,'\n'.join(k+'='+v for k,v in sorted(fields.items())).encode(),hashlib.sha256).hexdigest()
 data=json.dumps({'initData':urllib.parse.urlencode(fields),'initDataUnsafe':{'user':{'id':uid,'first_name':'Тестовый профиль'}}})
 c=browser.new_context(viewport={'width':width,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion="reduce",accept_downloads=True)
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE+'/') else r.abort())
 c.add_init_script('window.Telegram={WebApp:{...'+data+',ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},onEvent(){},BackButton:{show(){},hide(){},onClick(){},offClick(){}}}};')
 p=c.new_page();p.set_default_timeout(7000)
 p.goto(BASE+'/?screen=studio',wait_until='domcontentloaded')
 p.wait_for_selector('#nx-splash',state='hidden')
 return c,p
def assert_fit(p):
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),p.evaluate('document.documentElement.scrollWidth')
 view=p.locator('.nx-view:visible')
 assert view.evaluate('n=>n.scrollWidth<=n.clientWidth+1'),view.evaluate('n=>[n.id,n.scrollWidth,n.clientWidth, [...n.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>n.getBoundingClientRect().right+1).slice(0,12).map(e=>[e.id,e.className])]')
def home(p):
 p.locator('.nx-tabbar [data-go="studio"]').click()
 expect(p.locator('.mp-home')).to_be_visible()
def browse(p):
 p.locator('[data-path=create]').click()
 expect(p.locator('.mp-studio')).to_be_visible()
def view(p,id):
 expect(p.locator('#view-'+id)).to_be_visible()
 assert_fit(p)
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false',MONTEIR_FAL_ENABLED='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
  for width in [320,390,430,1050]:
   c,p=context(b,1001,width)
   expect(p.locator('.ml-landing')).to_be_visible();view(p,'studio')
   assert p.locator('.ml-landing > *').evaluate_all('(nodes)=>nodes.map(n=>n.className)')==['ml-top','ml-hero','ml-section','ml-counts','ml-section','ml-closing']
   expect(p.locator('.ml-mode')).to_have_count(4);expect(p.locator('.ml-work-card')).to_have_count(3)
   expect(p.locator('.nx-tabbar')).to_be_hidden()
   assert p.locator('.ml-landing img').evaluate_all("async a=>{await Promise.all(a.map(n=>n.decode()));return a.every(n=>n.naturalWidth>0)}")
   p.evaluate(r"""()=>{const s=getComputedStyle(document.querySelector('.ml-hero')).backgroundImage;return Promise.all([...s.matchAll(/url\("(.*?)"\)/g)].map(m=>{const x=new Image();x.src=m[1];return x.decode()}));}""")
   if width in [390,1050]:p.screenshot(path=f'/tmp/landing-review/MONTEIR-{width}.png',full_page=True,timeout=30000)
   p.locator('.ml-top').get_by_role('button',name='Создать',exact=True).click();view(p,'create')
   p.locator('.nx-tabbar [data-go="studio"]').click();view(p,'studio')
   p.locator('.ml-mode').get_by_text('Видео',exact=True).click();view(p,'lab')
   expect(p.locator('#view-lab [data-lab-mode="textvideo"]')).to_have_attribute('aria-pressed','true')
   p.locator('.nx-tabbar [data-go="studio"]').click()
   p.locator('.ml-works').get_by_role('button',name='Северный экспресс').click();view(p,'studio-preset')
   p.locator('.nx-tabbar [data-go="studio"]').click()
   p.locator('.ml-top').get_by_role('button',name='Поиск шаблонов').click();view(p,'gallery')
   print(width,'ordered sections, image decode and real routes OK',flush=True)
   c.close()
  c,p=context(b,1002,390)
  expect(p.locator('.ml-landing')).to_have_count(0)
  c.close()
finally:
 s.terminate();s.wait(timeout=10)
