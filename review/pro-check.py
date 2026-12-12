import os,hmac,hashlib,time,json,urllib.parse,subprocess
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
 p.locator('.mp-primary').click()
 expect(p.locator('.mp-studio')).to_be_visible()
def select(p,id):
 p.locator(f'.mp-catalog-row [data-tool={id}]').click()
 assert_fit(p)
routes={
 'flux':'image','portrait':'lab','templates':'gallery','card':'studio-card','collage':'collage','erase':'studio-image-edit','resize':'studio-image-edit','labphoto':'lab',
 'motion':'studio-video','reels':'reels','textvideo':'lab','refvideo':'lab','materials':'materials',
 'beats':'studio-beats','voice':'voice','music':'music','labmusic':'lab',
 'chat':'chat','agents':'agents','code':'code','tools':'tools',
 'works':'creations','drafts':'projects','profile':'profile','settings':'settings','invite':'invite','wallet':'wallet','winter':'winter-event','help':'help'}
lab_modes={'portrait':'portrait','labphoto':'textimage','textvideo':'textvideo','refvideo':'refvideo','labmusic':'music'}
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
  for width in [320,390,430]:
   c,p=context(b,1001,width)
   errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
   expect(p.locator('body.monteir-suite')).to_have_count(1)
   assert_fit(p)
   assert p.locator('.mp-hero img').evaluate('n=>n.complete&&n.naturalWidth>0')
   if width==390:p.screenshot(path='review/MONTEIR-Pro-Suite.png')
   browse(p);assert_fit(p)
   expect(p.locator('.mp-catalog-row')).to_have_count(len(routes))
   if width==390:p.screenshot(path='review/MONTEIR-Pro-Catalog.png')
   for id,route in (routes.items() if width==390 else [('chat','chat'),('erase','studio-image-edit')]):
    select(p,id)
    expect(p.locator('#view-'+route)).to_be_visible()
    if id in lab_modes:expect(p.locator(f'[data-lab-mode={lab_modes[id]}]')).to_have_attribute('aria-pressed','true')
    home(p);browse(p)
   query=p.get_by_role('searchbox',name='Поиск по инструментам')
   query.fill('хромакей')
   expect(p.locator('.mp-catalog-row')).to_have_count(1)
   p.locator('[data-favorite=erase]').click()
   p.reload(wait_until='domcontentloaded')
   p.get_by_role('button',name='Избранное',exact=True).click()
   expect(p.locator('.mp-catalog-row')).to_have_count(1)
   expect(p.locator('[data-favorite=erase]')).to_have_attribute('aria-pressed','true')
   select(p,'erase')
   if width==390:
    pic=Image.new('RGB',(90,60),'#00aa44')
    ImageDraw.Draw(pic).rectangle((27,17,64,43),fill='#e73029')
    stream=BytesIO();pic.save(stream,format='PNG')
    p.locator('#mp-image-kit input[type=file]').set_input_files({'name':'test.png','mimeType':'image/png','buffer':stream.getvalue()})
    expect(p.locator('.mp-editor canvas')).to_be_visible()
    p.locator('.mp-editor canvas').click(position={'x':4,'y':4})
    p.get_by_role('button',name='Сделать фон прозрачным',exact=True).click()
    expect(p.locator('.mp-editor-result img')).to_be_visible()
    with p.expect_download() as downloaded:p.get_by_role('link',name='Скачать файл').click()
    out=Image.open(downloaded.value.path()).convert('RGBA')
    assert out.size==(90,60) and out.getpixel((1,1))[3]==0 and out.getpixel((45,30))[3]==255
    home(p);browse(p);select(p,'resize')
    p.get_by_label('Масштаб').select_option('2')
    p.locator('#mp-image-kit select').nth(1).select_option('image/jpeg')
    p.get_by_role('button',name='Подготовить файл',exact=True).click()
    with p.expect_download() as downloaded:p.get_by_role('link',name='Скачать файл').click()
    out=Image.open(downloaded.value.path());assert out.size==(180,120) and out.format=='JPEG'
    p.locator('.mp-editor-result').get_by_role('button',name='Мои работы',exact=True).click()
    expect(p.locator('.au-photo-worklist figure')).to_have_count(2)
   assert not errs,errs
   print(f'{width}px: catalog, routes and favorites'+('; PNG transparency, resized JPG and history' if width==390 else ''),flush=True)
   c.close()
  c,p=context(b,1002,390)
  assert p.locator('.mp-home').count()==0
  assert p.locator('.ms-topbar:visible').count()==1
  p.goto(BASE+'/?screen=studio-image-edit',wait_until='domcontentloaded')
  p.wait_for_selector('#nx-splash',state='hidden')
  expect(p.locator('#mp-image-kit .au-local-lock')).to_be_visible()
  assert p.locator('#mp-image-kit input').count()==0
  print('Signed visitor: legacy view unchanged, local utility locked',flush=True)
finally:s.terminate();s.wait()
