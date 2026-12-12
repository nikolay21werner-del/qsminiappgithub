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
 p.locator('[data-path=create]').click()
 expect(p.locator('.mp-studio')).to_be_visible()
def choose(p,group,index=0):
 loc=p.locator(f'[data-category={group}].mp-flow-group')
 if not loc.evaluate('n=>n.open'):loc.locator('summary').click()
 b=loc.locator('.mp-flow-actions button').nth(index)
 route=b.get_attribute('data-launch');b.click()
 expect(p.locator('#view-'+route)).to_be_visible()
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
   expect(p.locator('body.monteir-flow')).to_have_count(1)
   assert_fit(p)
   assert p.locator('.mp-hero img').evaluate('n=>n.complete&&n.naturalWidth>0')
   if width==390:p.screenshot(path='review/MONTEIR-Studio-Home.png')
   p.locator('[data-path=repeat]').click()
   expect(p.locator('#view-gallery')).to_be_visible()
   home(p);browse(p);assert_fit(p)
   expect(p.locator('.mp-flow-group')).to_have_count(7)
   expect(p.locator('.mp-flow-group[open]')).to_have_count(0)
   if width==390:p.screenshot(path='review/MONTEIR-Studio-Create.png')
   if width==390:
    for group,total in [('photo',3),('video',4),('music',2),('voice',1),('tools',3),('services',2),('prompt',1)]:
     for i in range(total):
      choose(p,group,i);home(p);browse(p)
   choose(p,'photo',1)
   expect(p.locator('[data-lab-mode=portrait]')).to_have_attribute('aria-pressed','true')
   home(p);browse(p);choose(p,'video',1)
   expect(p.locator('[data-lab-mode=refvideo]')).to_have_attribute('aria-pressed','true')
   home(p);browse(p);choose(p,'music',0)
   song=p.locator('#mp-song-editor')
   expect(song.get_by_label('Название песни')).to_be_visible()
   song.get_by_role('button',name='Быстрый',exact=True).click()
   expect(song.get_by_label('Название песни')).to_be_hidden()
   song.get_by_role('button',name='Продвинутый',exact=True).click()
   song.get_by_label('Название песни').fill('Север')
   song.get_by_label('Описание трека').fill('Сдержанный вечерний трек')
   song.get_by_label('Жанр').select_option('G House')
   song.get_by_label('Настроение').select_option('мрачное')
   song.get_by_label('Исключить стили').fill('джаз')
   song.get_by_label('Инструментал (без вокала)').uncheck()
   song.get_by_label('Слова песни').fill('[Chorus]\nСевер зовёт')
   if width==390:p.screenshot(path='review/MONTEIR-Studio-Music.png')
   song.get_by_role('button',name='Перейти к оценке').click()
   expect(p.locator('[data-lab-mode=music]')).to_have_attribute('aria-pressed','true')
   expect(p.locator('#nf-lyrics')).to_have_value('[Chorus]\nСевер зовёт')
   assert 'G House. Настроение: мрачное. Исключить стили: джаз' in p.locator('#nf-prompt').input_value()
   expect(p.locator('#nf-quote')).to_be_disabled()
   home(p);browse(p);choose(p,'prompt')
   prompt=p.locator('#mp-photo-prompt')
   stream=BytesIO();Image.new('RGB',(90,60),'#e03080').save(stream,format='PNG')
   prompt.locator('input[type=file]').set_input_files({'name':'test.png','mimeType':'image/png','buffer':stream.getvalue()})
   prompt.get_by_role('button',name='Собрать черновик').click()
   expect(prompt.get_by_text('Черновик готов.',exact=False)).to_be_visible()
   assert 'Горизонтальный кадр' in prompt.get_by_label('Готовый промт').input_value()
   prompt.locator('select').select_option('en')
   assert 'Horizontal composition' in prompt.get_by_label('Готовый промт').input_value()
   prompt.get_by_role('button',name='В фотостудию').click()
   assert 'Dominant colors: #e03080' in p.locator('#nx-image-prompt').input_value()
   p.locator('.nx-tabbar [data-go="profile"]').click()
   expect(p.locator('.au-profile-tabs')).to_be_visible()
   p.locator('.au-profile-tabs').get_by_role('button',name='Аккаунт',exact=True).click()
   expect(p.get_by_role('heading',name='Аккаунт Telegram')).to_be_visible()
   assert not writes,writes
   assert not errs,errs
   print(f'{width}px: creation, templates, music and photo-prompt handoffs; no upstream writes',flush=True)
   c.close()
  c,p=context(b,1002,390)
  assert p.locator('.mp-home').count()==0
  assert p.locator('.ms-topbar:visible').count()==1
  p.goto(BASE+'/?screen=studio-prompt-photo',wait_until='domcontentloaded')
  p.wait_for_selector('#nx-splash',state='hidden')
  expect(p.locator('#mp-photo-prompt .au-local-lock')).to_be_visible()
  assert p.locator('#mp-photo-prompt input').count()==0
  print('Signed visitor: legacy view unchanged, added studio private',flush=True)
finally:s.terminate();s.wait()
