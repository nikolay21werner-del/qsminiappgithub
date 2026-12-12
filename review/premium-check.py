import os,hmac,hashlib,time,json,urllib.parse,subprocess,wave,zipfile,re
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
def view(p,id):
 expect(p.locator('#view-'+id)).to_be_visible()
 assert_fit(p)
def profile(p):
 p.locator('.nx-tabbar [data-go="profile"]').click()
 view(p,'profile')
 p.locator('.au-profile-tabs').get_by_role('button',name='Аккаунт',exact=True).click()
 p.get_by_role('button',name='Premium владельца',exact=True).click()
 view(p,'studio-premium')
def one_beat(p):
 p.evaluate('NexusUI.screen("studio-beats")')
 p.get_by_role('button',name='Собрать бит').click()
 expect(p.get_by_text('Файл добавлен',exact=False)).to_be_visible()
 p.locator('.au-local-result').get_by_role('button',name='Мои работы',exact=True).click()
 view(p,'creations')
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false',MONTEIR_FAL_ENABLED='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.45)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
  for width in [320,390,430]:
   c,p=context(b,1001,width)
   errs=[];writes=[];p.on('pageerror',lambda e:errs.append(str(e)))
   p.on('request',lambda r:writes.append(r.url) if r.method=='POST' and 'aurora-theme' not in r.url else None)
   expect(p.locator('body.monteir-premium')).to_have_count(1)
   assert_fit(p)
   assert p.locator('.mp-home > *').evaluate_all('(nodes)=>nodes.map(n=>n.className)')[:7]==['mr-top','mp-carousel','mp-section-head','mp-flow-paths','mr-promos','mr-search','mr-feed']
   expect(p.locator('.mp-home .mp-premium-badge')).to_be_visible()
   profile(p)
   expect(p.locator('.mp-premium-metrics strong').first).to_have_text('0 / 36')
   expect(p.locator('.mp-premium-status dd').last).to_have_text('Не подключена')
   if width==390:
    one_beat(p);one_beat(p)
    items=p.locator('.au-photo-worklist figure')
    expect(items).to_have_count(2)
    items.last.get_by_role('button',name='Закрепить',exact=True).click()
    expect(items.first.get_by_role('button',name='Открепить',exact=True)).to_be_visible()
    p.get_by_role('button',name='Закреплённые',exact=True).click()
    expect(items).to_have_count(1)
    with p.expect_download() as downloaded:p.get_by_role('button',name='Скачать архив ZIP',exact=True).click()
    with zipfile.ZipFile(downloaded.value.path()) as z:
     assert z.testzip() is None
     index=json.loads(z.read('MONTEIR-index.json'))['works']
     assert len(index)==1 and index[0]['pinned'] and z.read(index[0]['file']).startswith(b'RIFF')
    p.reload(wait_until='domcontentloaded')
    expect(items.first.get_by_role('button',name='Открепить',exact=True)).to_be_visible()
    p.screenshot(path='review/MONTEIR-Premium-Работы.png')
    profile(p)
    expect(p.locator('.mp-premium-metrics strong').first).to_have_text('2 / 36')
    expect(p.locator('.mp-premium-metrics strong').nth(1)).to_have_text('1')
    expect(p.locator('.mp-premium-status').get_by_text('Не подключено',exact=True)).to_have_count(2)
    p.screenshot(path='review/MONTEIR-Premium-Аккаунт.png')
    counts=p.evaluate("""async()=>{
     const store=window.MonteirLocalPhotos;
     const blob=new Blob(['cap fixture'],{type:'audio/wav'});
     for(let i=0;i<34;i++)if(!await store.save(blob,'beat'))return {failed:i};
     const extra=await store.save(blob,'beat');return {...await store.stats(),extra};
    }""")
    assert counts['active']==36 and counts['extra'] is False and counts['pinned']==1,counts
   assert not writes,writes
   assert not errs,errs
   print(f'{width}px: premium cabinet and original home; desktop browser emulating mobile',flush=True)
   c.close()
  c,p=context(b,1002,390)
  assert p.locator('body.monteir-premium').count()==0
  p.goto(BASE+'/?screen=studio-premium',wait_until='domcontentloaded')
  p.wait_for_selector('#nx-splash',state='hidden')
  expect(p.locator('#mp-premium-cabinet .au-local-lock')).to_be_visible()
  print('Verified: signed non-owner cannot access premium, no data leaves the browser',flush=True)
finally:s.terminate();s.wait()
