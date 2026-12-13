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
from pathlib import Path
out=Path(os.environ.get('MONTEIR_CAPTURE_DIR','/tmp/monteir-atlas'))
out.mkdir(exist_ok=True,parents=True)
routes=[
 ('studio','Главная'),('gallery','Лента'),('create','Создать'),('chat','ИИ Чат'),('profile','Профиль'),
 ('image','Картинка'),('lab','Видео'),('voice','Звук'),('studio-song-editor','Музыка'),
 ('studio-ref-tools','Инструменты'),('studio-ref-services','Сервисы'),('studio-presets','Каталог образов'),('studio-references','Мои референсы'),
 ('studio-repeat-video','Повторить видео'),('studio-repeat-photo','Повторить фото'),('reels','Видеомастерская'),
 ('studio-prompt-photo','Промпт по фото'),('studio-card','Карта персонажа'),('studio-image-edit','Редактирование фото'),('collage','Коллаж'),
 ('studio-podcast','Видеоподкаст'),('studio-video','Оживить фото'),('studio-beats','Биты и лупы'),('materials','Медиа-коллекции'),
 ('creations','Мои генерации'),('projects','Черновики'),('px-history','История'),('px-astro','Астрология'),('invite','Приглашения'),
 ('settings','Настройки'),('studio-language','Язык'),('wallet','Баланс'),('help','Помощь'),('winter-event','Зимняя ёлка'),('studio-wheel','Колесо')]
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false',MONTEIR_FAL_ENABLED='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
notes=[]
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
  c,p=context(b,1001,390)
  expect(p.locator('body.px-enabled')).to_have_count(1)
  writes=[];errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('request',lambda r:writes.append(r.url) if r.method=='POST' and 'aurora-theme' not in r.url else None)
  def shot(title):
   p.evaluate("if(document.activeElement.matches('h1,h2'))document.activeElement.blur();window.scrollTo(0,0)")
   p.evaluate("""()=>Promise.race([Promise.allSettled([...document.images].filter(i=>{
    const r=i.getBoundingClientRect();return r.height&&r.top<innerHeight&&r.bottom>0
   }).map(i=>i.decode())),new Promise(r=>setTimeout(r,1400))])""")
   p.screenshot(path=str(out/f'{len(notes)+1:02d}.png'),animations='disabled')
   notes.append(title)
  for route,title in routes:
   p.evaluate('(route)=>window.NexusUI.screen(route)',route)
   view(p,route)
   if route=='lab':p.locator('[data-lab-mode="textvideo"]').click()
   shot(title)
  p.evaluate('window.NexusUI.screen("profile")')
  p.locator('.au-profile-tabs').get_by_role('button',name='Аккаунт',exact=True).click();shot('Профиль · Аккаунт')
  p.locator('.au-profile-tabs').get_by_role('button',name='Партнёрство',exact=True).click();shot('Профиль · Партнёрство')
  p.evaluate('window.NexusUI.screen("studio-presets")')
  p.get_by_role('button',name='Кинопортрет Северный экспресс').click();view(p,'studio-preset');shot('Карточка шаблона')
  p.evaluate('window.NexusUI.screen("px-astro")')
  p.get_by_role('button',name='Натальная карта Положения планет, асцендент и VII дом').click();shot('Астрология · Натальная карта')
  p.evaluate('window.NexusUI.screen("materials")')
  p.locator('#mo-media-grid .mo-media-card').first.click();expect(p.locator('#mo-media-dialog')).to_be_visible();shot('Просмотр медиа')
  p.locator('#mo-media-close').click();expect(p.locator('#mo-media-dialog')).to_be_hidden()
  assert not writes,writes
  assert not errors,errors
  c.close()
  print(len(notes),'route/state screenshots; no writes or page errors',flush=True)
  c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion="no-preference")
  fields={'user':json.dumps({'id':1001,'first_name':'Тестовый профиль'}),'auth_date':str(int(time.time())),'query_id':'hud-intro'}
  key=hmac.digest(b'WebAppData',TOKEN.encode(),'sha256')
  fields['hash']=hmac.new(key,'\n'.join(k+'='+v for k,v in sorted(fields.items())).encode(),hashlib.sha256).hexdigest()
  data=json.dumps({'initData':urllib.parse.urlencode(fields),'initDataUnsafe':{'user':{'id':1001,'first_name':'Тестовый профиль'}}})
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE+'/') else r.abort())
  c.add_init_script('window.Telegram={WebApp:{...'+data+',ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},onEvent(){},BackButton:{show(){},hide(){},onClick(){},offClick(){}}}};')
  p=c.new_page()
  p.goto(BASE+'/',wait_until='domcontentloaded')
  expect(p.locator('dialog.mo-cinematic-intro')).to_be_visible()
  expect(p.locator('.mo-cinematic-pct')).to_have_text('100%')
  p.wait_for_function("getComputedStyle(document.querySelector('.mo-cinematic-m')).opacity==='1'")
  # Do not finish animations when taking this screenshot: the 7s exit has an opacity:0 end state.
  p.screenshot(path=str(out/f'{len(notes)+1:02d}.png'));notes.append('Заставка и загрузка')
  p.get_by_role('button',name='Пропустить').click()
  expect(p.locator('dialog.mo-cinematic-intro')).to_have_count(0)
  expect(p.locator('.mp-home')).to_be_visible()
  (out/'screens.json').write_text(json.dumps(notes,ensure_ascii=False,indent=2))
  print(len(notes),'screens including startup',flush=True)
finally:
 s.terminate();s.wait(timeout=10)
