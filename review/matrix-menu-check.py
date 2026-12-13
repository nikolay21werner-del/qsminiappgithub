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
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
  for width in [320,390,430]:
   c,p=context(b,1001,width)
   errs=[];writes=[];p.on('pageerror',lambda e:errs.append(str(e)))
   p.on('request',lambda r:writes.append(r.url) if r.method=='POST' and 'aurora-theme' not in r.url else None)
   assert p.locator('.mp-home > *').evaluate_all('(nodes)=>nodes.map(n=>n.className)')[:7]==['mr-top','mp-carousel','mp-section-head','mp-flow-paths','mr-promos','mr-search','mr-feed']
   bar=p.locator('.nx-tabbar [data-go]')
   assert bar.evaluate_all('(nodes)=>nodes.map(n=>n.innerText.trim()||n.getAttribute("aria-label"))')==['Главная','Лента','Создать','ИИ Чат','Профиль']
   assert p.locator('.mp-flow-paths>button').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.path)')==['repeat','create']
   expect(p.locator('.mp-carousel-slide')).to_have_count(3)
   p.locator('.mp-carousel article:visible img').evaluate('n=>n.decode()')
   if width==390:p.screenshot(path='/tmp/MONTEIR-МЕНЮ-Главная.png')
   p.locator('[data-path="repeat"]').click();view(p,'studio-repeat-video')
   home(p)
   p.locator('.nx-tabbar [data-go="gallery"]').click();view(p,'gallery')
   p.locator('.nx-tabbar [data-go="chat"]').click();view(p,'chat')
   p.locator('.nx-tabbar [data-go="create"]').click();view(p,'create')
   assert p.locator('.mr-create-tile strong').all_text_contents()==['Картинка','Видео','Звук','Музыка','Инструменты','Сервисы']
   assert p.locator('.mr-card-visual').count()==6
   assert p.locator('.mr-card-visual').evaluate_all("async imgs=>{await Promise.all(imgs.map(img=>img.decode()));return imgs.every(img=>img.naturalWidth===176)}")
   if width==390:p.screenshot(path='/tmp/MONTEIR-Новые-карточки.png')
   for tile,target in [('image','image'),('video','lab'),('voice','voice'),('music','studio-song-editor'),('tools','studio-ref-tools')]:
    p.locator(f'[data-entry="{tile}"]').click();view(p,target)
    p.locator('.nx-tabbar [data-go="create"]').click();view(p,'create')
   p.locator('[data-entry="services"]').click();view(p,'studio-ref-services')
   p.get_by_role('button',name='Шаблоны MONTEIR Образ из каталога и своё фото').click();view(p,'studio-presets')
   p.get_by_role('button',name='Кинопортрет Северный экспресс').click();view(p,'studio-preset')
   p.locator('#mxp-preset input[type=file]').set_input_files('review/fixture-card.jpg')
   p.get_by_role('button',name='Подготовить генерацию').click();view(p,'lab')
   expect(p.locator('#nf-quote')).to_be_disabled()
   p.locator('.nx-tabbar [data-go="profile"]').click();view(p,'profile')
   assert p.locator('.au-profile-tabs button').all_text_contents()==['Профиль','Аккаунт','Партнёрство']
   p.locator('.px-profile-links').get_by_role('button',name='Астрология Карта рождения и совместимость').click();view(p,'px-astro')
   expect(p.get_by_text('Натальная карта',exact=True)).to_be_visible()
   assert not writes,writes
   assert not errs,errs
   print(f'{width}px: Matrix order, 5 nav + 6 creation modes, original template and astro paths',flush=True)
   c.close()
  c,p=context(b,1002,390)
  expect(p.locator('body.px-enabled')).to_have_count(0)
  expect(p.locator('.px-service-extras')).to_have_count(0)
  print('Different signed Telegram user: unchanged')
finally:
 s.terminate();s.wait(timeout=10)
