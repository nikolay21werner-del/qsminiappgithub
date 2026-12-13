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
   p.locator('[data-path=presets]').click();view(p,'studio-presets')
   expect(p.locator('.mxp-tile')).to_have_count(4)
   p.get_by_role('button',name='Кино',exact=True).click();expect(p.locator('.mxp-tile')).to_have_count(1)
   p.get_by_role('button',name='Все',exact=True).click()
   p.get_by_role('searchbox',name='Найти шаблон').fill('нет совпадений');expect(p.locator('.mxp-tile')).to_have_count(0)
   p.get_by_role('searchbox',name='Найти шаблон').fill('')
   if width==390:p.screenshot(path='/tmp/MONTEIR-Шаблоны.png')
   p.locator('#mxp-catalog').get_by_role('button',name='Мои референсы').click();view(p,'studio-references')
   for i in range(3):
    p.get_by_role('textbox',name='Имя референса').fill(f'Портрет {i+1}')
    p.locator('#mxp-references input[type=file]').set_input_files('review/fixture-card.jpg')
    p.get_by_role('button',name='Сохранить на устройстве').click()
    expect(p.get_by_text(f'Портрет {i+1}',exact=True)).to_be_visible()
   expect(p.locator('#mxp-references input[type=file]')).to_have_count(0)
   p.reload(wait_until='domcontentloaded')
   expect(p.get_by_text('Портрет 2',exact=True)).to_be_visible()
   p.locator('#view-studio-references [data-back]').click()
   if p.locator('#view-studio').is_visible():p.locator('[data-path=presets]').click()
   p.get_by_role('button',name='Кинопортрет Северный экспресс').click();view(p,'studio-preset')
   expect(p.get_by_role('button',name='Подготовить генерацию')).to_be_disabled()
   p.get_by_label('Выбрать сохранённый референс').select_option(label='Портрет 2')
   expect(p.locator('#mxp-preview')).to_contain_text('Портрет 2')
   p.get_by_label('Формат кадра').select_option('1:1')
   if width==390:p.screenshot(path='/tmp/MONTEIR-Фото-по-шаблону.png')
   p.get_by_role('button',name='Подготовить генерацию').click();view(p,'lab')
   expect(p.locator('#nf-photos-note')).to_contain_text('Подготовлено фото: 1')
   expect(p.locator('#nf-format')).to_have_value('1:1')
   expect(p.locator('#nf-prompt')).to_have_value(__import__('re').compile('старого поезда'))
   expect(p.locator('#nf-quote')).to_be_disabled()
   home(p)
   p.locator('.nx-tabbar [data-go="profile"]').click()
   p.locator('.mxp-profile').click();view(p,'studio-references')
   p.locator('.mxp-vault-row').filter(has_text='Портрет 2').get_by_role('button',name='Удалить').click()
   expect(p.locator('#mxp-references').get_by_text('Портрет 2',exact=True)).to_have_count(0)
   home(p);p.locator('[data-path=presets]').click()
   p.get_by_role('button',name='Кинопортрет Северный экспресс').click()
   p.locator('#mxp-preset input[type=file]').set_input_files('review/fixture-card.jpg')
   p.get_by_role('button',name='Подготовить генерацию').click();view(p,'lab')
   expect(p.locator('#nf-photos-note')).to_contain_text('Подготовлено фото: 1')
   assert not writes,writes
   assert not errs,errs
   print(f'{width}px: catalog, filtering, local storage cap/persistence/deletion, two reference paths, no media calls')
   c.close()
  c,p=context(b,1002,390)
  expect(p.locator('[data-path=presets]')).to_have_count(0)
  p.goto(BASE+'/?screen=studio-references',wait_until='domcontentloaded')
  expect(p.get_by_text('Доступно в личной студии.')).to_be_visible()
  print('Different signed Telegram user: test functions unavailable')
finally:
 s.terminate();s.wait(timeout=10)
