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
   expect(p.locator('#px-main')).to_be_visible();view(p,'studio')
   expect(p.locator('.px-quick button')).to_have_count(4)
   p.locator('.px-chips').get_by_role('button',name='Кино',exact=True).click()
   expect(p.locator('.px-rail button')).to_have_count(1)
   p.locator('.px-chips').get_by_role('button',name='В тренде',exact=True).click()
   expect(p.locator('.px-rail button')).to_have_count(4)
   p.locator('.px-banner img').first.evaluate('n=>n.decode()')
   if width==390:p.screenshot(path='/tmp/MONTEIR-PX-Главная.png')
   p.get_by_role('button',name='По шаблону Фото и готовое описание').click();view(p,'studio-presets')
   p.get_by_role('button',name='Кинопортрет Северный экспресс').click();view(p,'studio-preset')
   p.locator('#mxp-preset input[type=file]').set_input_files('review/fixture-card.jpg')
   p.get_by_role('button',name='Подготовить генерацию').click();view(p,'lab')
   expect(p.locator('#nf-photos-note')).to_contain_text('Подготовлено фото: 1')
   expect(p.locator('#nf-quote')).to_be_disabled()
   p.locator('.nx-tabbar [data-go="create"]').click();view(p,'create')
   if width==390:p.screenshot(path='/tmp/MONTEIR-PX-Создать.png')
   p.locator('.px-create').get_by_role('button',name='Видео Из текста, фото и референсов').click();view(p,'lab')
   expect(p.locator('[data-lab-mode="textvideo"]')).to_have_attribute('aria-pressed','true')
   p.locator('.nx-tabbar [data-go="px-feed"]').click();view(p,'px-feed')
   p.get_by_role('button',name='Подписки',exact=True).click();expect(p.get_by_text('Подписок пока нет')).to_be_visible()
   p.locator('.nx-tabbar [data-go="studio"]').click()
   p.get_by_role('button',name='Баннер 2: Мир астрологии').click()
   p.locator('.px-banner:visible').get_by_role('button',name='Открыть').click();view(p,'px-astro')
   if width==390:p.screenshot(path='/tmp/MONTEIR-PX-Астрология.png')
   p.get_by_role('button',name='Натальная карта Положения планет, асцендент и VII дом').click()
   p.get_by_label('Дата рождения').fill('1999-06-21')
   p.get_by_label('Местное время рождения').fill('15:00')
   p.get_by_label('Город рождения').select_option('moscow')
   p.get_by_role('button',name='Рассчитать карту').click()
   expect(p.get_by_text('Готово. Данные не отправлялись.')).to_be_visible()
   row=p.locator('.px-astro-row').filter(has_text='Солнце')
   assert any(s in row.inner_text() for s in ['Близнецы','Рак'])
   expect(p.get_by_text('Асцендент (прибл.)')).to_be_visible()
   expect(p.locator('.px-astro-row')).to_have_count(9)
   p.get_by_role('button',name='Сохранить в мои разборы').click()
   p.locator('.nx-tabbar [data-go="px-history"]').click();view(p,'px-history')
   p.get_by_role('button',name='Астрология Сохранённые локальные разборы').click()
   expect(p.get_by_text('Натальная карта ·',exact=False)).to_be_visible()
   if width==390:
    p.get_by_role('button',name='‹ Все разборы').click()
    p.get_by_role('button',name='Совместимость Сравнить две карты').click()
    for i,city in enumerate(['borzya','magadan']):
     p.get_by_label('Дата рождения').nth(i).fill(f'200{i}-06-01')
     p.get_by_label('Местное время рождения').nth(i).fill('13:00')
     p.get_by_label('Город рождения').nth(i).select_option(city)
    p.get_by_role('button',name='Сравнить карты').click()
    expect(p.get_by_text('Две карты рядом')).to_be_visible()
    p.get_by_role('button',name='‹ Все разборы').click()
    p.get_by_role('button',name='Гороскоп День, неделя или месяц').click()
    p.get_by_role('button',name='Неделя',exact=True).click()
    expect(p.get_by_text('На этой неделе попробуй',exact=False)).to_be_visible()
    p.goto(BASE+'/',wait_until='domcontentloaded');view(p,'px-worlds')
    p.get_by_role('button',name='Мир астрологии Карта рождения и совместимость').click();view(p,'px-astro')
    p.goto(BASE+'/',wait_until='domcontentloaded');view(p,'px-astro')
   assert not writes,writes
   assert not errs,errs
   print(f'{width}px: home, create, portrait, feed, local astronomy, save-to-history, no media calls',flush=True)
   c.close()
  c,p=context(b,1002,390)
  expect(p.locator('#px-main')).to_have_count(0)
  p.goto(BASE+'/?screen=px-astro',wait_until='domcontentloaded')
  expect(p.locator('#px-astro-ui').get_by_text('Раздел доступен только в личной студии.')).to_be_visible()
  print('Different signed Telegram user: test functions unavailable')
finally:
 s.terminate();s.wait(timeout=10)
