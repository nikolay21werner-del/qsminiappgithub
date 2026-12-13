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
if os.environ.get('MONTEIR_CAPTURE'):os.makedirs('/tmp/ap-screen', exist_ok=True)
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false',MONTEIR_FAL_ENABLED='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-gpu'])
  for width in [320,390,430]:
   c,p=context(b,1001,width)
   expect(p.locator('body.px-enabled')).to_have_count(1)
   visible=p.locator('.mp-carousel-slide:visible')
   expect(visible).to_have_attribute('data-slide','pro')
   assert visible.locator('img').evaluate('async img=>{await img.decode();return img.naturalWidth>300}')
   for i,(route,title) in enumerate([('studio','Главная'),('gallery','Лента'),('create','Создать'),('chat','ИИ Чат'),('profile','Профиль')],1):
    p.locator(f'.nx-tabbar [data-go="{route}"]').click()
    view(p,route)
    expect(p.locator(f'.nx-tabbar [data-go="{route}"]')).to_have_attribute('aria-current','page')
    assert p.locator(f'#view-{route}').evaluate("async n=>{let images=[...n.querySelectorAll('img')].filter(i=>{let r=i.getBoundingClientRect();return r.height&&r.top<innerHeight&&r.bottom>0});return await Promise.race([Promise.allSettled(images.map(i=>i.decode())).then(()=>true),new Promise(r=>setTimeout(()=>r(true),1500))])}")
    if route=='create':expect(p.locator('.mr-card-visual')).to_have_count(6)
    if width==390 and os.environ.get('MONTEIR_CAPTURE'):p.screenshot(path=f'/tmp/ap-screen/{i:02} MONTEIR - {title}.png',animations='disabled')
   p.locator('.nx-tabbar [data-go="studio"]').click()
   for key,title in [('winter','Ёлка'),('wheel','Колесо')]:
    p.get_by_role('button',name='Следующий баннер').click();expect(visible).to_have_attribute('data-slide',key)
    assert visible.locator('img').evaluate('async img=>{await img.decode();return img.naturalWidth>300}')
    if width==390 and os.environ.get('MONTEIR_CAPTURE'):
     p.locator('.mp-carousel').screenshot(path=f'/tmp/ap-screen/Баннер — {title}.png',animations='disabled')
   p.get_by_role('button',name='Следующий баннер').click();expect(visible).to_have_attribute('data-slide','pro')
   p.get_by_role('button',name='Открыть студию',exact=True).click();view(p,'create')
   print(width,'all five routes and 3 banners',flush=True)
   c.close()
finally:
 s.terminate();s.wait(timeout=10)
