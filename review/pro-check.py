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
 c=browser.new_context(viewport={'width':width,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,accept_downloads=True)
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
   expect(p.locator('body.monteir-reference')).to_have_count(1)
   assert_fit(p)
   assert p.locator('.mp-home > *').evaluate_all('(nodes)=>nodes.map(n=>n.className)')[:7]==['mr-top','mp-carousel','mp-section-head','mp-flow-paths','mr-promos','mr-search','mr-feed']
   expect(p.locator('.mp-carousel article:visible')).to_have_attribute('data-slide','winter')
   p.locator('.mp-carousel article:visible img').evaluate('n=>n.decode()')
   if width==390:p.screenshot(path='review/MONTEIR-01-Главная.png')
   p.locator('.mp-carousel').get_by_role('button',name='Следующий баннер').click()
   expect(p.locator('.mp-carousel article:visible')).to_have_attribute('data-slide','wheel')
   p.locator('.mp-carousel article:visible .mp-primary').click()
   view(p,'studio-wheel');expect(p.get_by_role('button',name='Крутить колесо')).to_be_disabled()
   home(p)
   query=p.get_by_role('searchbox',name='Поиск по трендам')
   query.fill('экспресс');expect(p.locator('.mp-home .mr-feed .mr-tile')).to_have_count(1)
   query.fill('');expect(p.locator('.mp-home .mr-feed .mr-tile')).to_have_count(4)
   p.locator('[data-path=repeat]').click();view(p,'studio-repeat-video')
   p.locator('#mr-repeat-video button').first.click();view(p,'trend')
   p.locator('#view-trend').get_by_role('button',name='Добавить своё фото',exact=True).click();view(p,'reels')
   expect(p.locator('#nr-preset-title')).to_contain_text('НОВОГОДНИЙ ЭКСПРЕСС')
   home(p);browse(p);view(p,'create')
   assert p.locator('.mr-create-tile').count()==6
   if width==390:p.screenshot(path='review/MONTEIR-02-Создать.png')
   p.locator('[data-entry=image]').click();view(p,'image')
   expect(p.locator('#au-image-picker')).to_be_visible()
   if width==390:p.screenshot(path='review/MONTEIR-03-Фото.png')
   p.locator('[data-photo-mode=reference]').click();view(p,'lab')
   expect(p.locator('[data-lab-mode=portrait]')).to_have_attribute('aria-pressed','true')
   home(p);browse(p);p.locator('[data-entry=video]').click();view(p,'lab')
   expect(p.locator('.mr-video-select')).to_be_visible()
   p.locator('.mr-video-select').get_by_role('button',name='Референсы').click()
   expect(p.locator('#nf-refimage')).to_be_visible()
   home(p);browse(p);p.locator('[data-entry=music]').click();view(p,'studio-song-editor')
   expect(p.locator('#mp-song-editor .mp-flow-tiers button')).to_have_count(3)
   if width==390:p.screenshot(path='review/MONTEIR-04-Музыка.png')
   home(p);browse(p);p.locator('[data-entry=tools]').click();view(p,'studio-ref-tools')
   expect(p.get_by_text('Topaz не подключён',exact=True)).to_have_count(2)
   home(p);browse(p);p.locator('[data-entry=services]').click();view(p,'studio-ref-services')
   p.locator('#mr-services [data-launch=studio-card]').click();view(p,'studio-card')
   if width==390:
    home(p);browse(p);p.locator('[data-entry=music]').click();p.get_by_role('button',name='Биты и лупы').click()
    p.get_by_role('button',name='Собрать бит').click()
    expect(p.get_by_text('Файл добавлен',exact=False)).to_be_visible()
    p.locator('.au-local-result').get_by_role('button',name='Мои работы',exact=True).click();view(p,'creations')
    expect(p.locator('.au-photo-worklist figure')).to_have_count(1)
    p.get_by_label('Модель или инструмент').select_option('beat')
    expect(p.locator('.au-photo-worklist figure')).to_have_count(1)
    p.get_by_role('button',name='Публичные',exact=True).click()
    expect(p.get_by_text('Публикация личных файлов',exact=False)).to_be_visible()
    p.get_by_role('button',name='Приватные',exact=True).click()
    expect(p.locator('.au-photo-worklist figure')).to_have_count(1)
   p.locator('.nx-tabbar [data-go="profile"]').click();view(p,'profile')
   p.locator('.au-profile-tabs').get_by_role('button',name='Аккаунт',exact=True).click()
   expect(p.get_by_role('heading',name='Аккаунт Telegram')).to_be_visible()
   if width==390:p.screenshot(path='review/MONTEIR-05-Аккаунт.png')
   assert not writes,writes
   assert not errs,errs
   print(f'{width}px: reference home, carousel links, repeat, create forms and account; no generation request',flush=True)
   c.close()
  c,p=context(b,1002,390)
  assert p.locator('.mp-home').count()==0 and p.locator('.ms-topbar:visible').count()==1
  print('Signed visitor: old home unchanged',flush=True)
finally:s.terminate();s.wait()
