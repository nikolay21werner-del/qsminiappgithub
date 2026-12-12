import os,hmac,hashlib,time,json,urllib.parse,subprocess
from playwright.sync_api import sync_playwright,expect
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
 assert view.evaluate('n=>n.scrollWidth<=n.clientWidth+1'),view.evaluate('n=>[n.scrollWidth,n.clientWidth]')
def tool(p,name,route):
 p.locator('.mp-tools').get_by_role('button',name=name,exact=False).click()
 expect(p.locator('#view-'+route)).to_be_visible()
def home(p):
 p.locator('.nx-tabbar [data-go="studio"]').click()
 expect(p.locator('.mp-home')).to_be_visible()
def mode(p,key):
 p.locator('.mp-card[data-mode="'+key+'"]').click()
 expect(p.locator('.mp-tab[data-mode="'+key+'"]')).to_have_attribute('aria-pressed','true')
 assert_fit(p)
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
  for width in [320,390,430]:
   c,p=context(b,1001,width)
   errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   expect(p.locator('body.monteir-aurora.monteir-pro')).to_have_count(1)
   assert_fit(p)
   assert p.locator('.mp-card').count()==4
   assert p.locator('.mp-hero img').evaluate('n=>n.complete&&n.naturalWidth>0')
   if width==390:p.screenshot(path='review/MONTEIR-Pro-home.png')
   mode(p,'photo')
   if width==390:p.screenshot(path='review/MONTEIR-Pro-photo.png')
   tool(p,'ИИ-редактирование фото','lab')
   expect(p.locator('[data-lab-mode=portrait]')).to_have_attribute('aria-pressed','true')
   home(p);mode(p,'photo')
   tool(p,'Карта персонажа','studio-card');home(p)
   mode(p,'video');tool(p,'Движение из фото','studio-video');home(p)
   mode(p,'sound');tool(p,'Биты и лупы','studio-beats')
   if width==390:
    p.locator('#view-studio-beats').get_by_role('button',name='Собрать бит').click()
    expect(p.get_by_text('Файл добавлен',exact=False)).to_be_visible()
    with p.expect_download() as downloaded:p.get_by_role('link',name='Скачать файл').click()
    with open(downloaded.value.path(),'rb') as f:assert f.read(12).startswith(b'RIFF')
    p.locator('.au-local-result').get_by_role('button',name='Мои работы',exact=True).click()
    expect(p.locator('.au-photo-worklist figure')).to_have_count(1)
   home(p);mode(p,'ai')
   p.locator('.mp-tab[data-mode=ai]').press('ArrowRight')
   expect(p.locator('.mp-tab[data-mode=photo]')).to_have_attribute('aria-pressed','true')
   p.locator('.mp-tab[data-mode=photo]').press('End')
   expect(p.locator('.mp-tab[data-mode=ai]')).to_have_attribute('aria-pressed','true')
   tool(p,'ИИ-чат','chat');home(p)
   p.locator('.mp-works').get_by_role('button',name='Зимняя ёлка',exact=False).click()
   expect(p.locator('#view-winter-event')).to_be_visible()
   assert not errs,errs
   print(f'{width}px: 4 modes, matched screens, keyboard and seasonal route')
   c.close()
  c,p=context(b,1002,390)
  assert p.locator('.mp-home').count()==0
  assert p.locator('.ms-topbar:visible').count()==1
  assert 'monteir-pro' not in (p.locator('body').get_attribute('class') or '')
  print('Signed visitor: unchanged')
finally:s.terminate();s.wait()
