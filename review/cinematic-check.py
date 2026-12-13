import os,hmac,hashlib,time,json,urllib.parse,subprocess,wave
from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageDraw
from io import BytesIO
TOKEN='123456:synthetic-pro-test-no-secret'
BASE='http://127.0.0.1:4201'
def context(browser,uid,width,*,route="studio",motion="no-preference",record=False,slow=False):
 fields={'user':json.dumps({'id':uid,'first_name':'Тестовый профиль'}),'auth_date':str(int(time.time())),'query_id':'pro-test'}
 key=hmac.digest(b'WebAppData',TOKEN.encode(),'sha256')
 fields['hash']=hmac.new(key,'\n'.join(k+'='+v for k,v in sorted(fields.items())).encode(),hashlib.sha256).hexdigest()
 data=json.dumps({'initData':urllib.parse.urlencode(fields),'initDataUnsafe':{'user':{'id':uid,'first_name':'Тестовый профиль'}}})
 c=browser.new_context(viewport={'width':width,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,accept_downloads=True,reduced_motion=motion,**({'record_video_dir':'review/capture','record_video_size':{'width':390,'height':844}} if record else {}))
 c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(BASE+'/') else r.abort())
 c.add_init_script('window.Telegram={WebApp:{...'+data+',ready(){},expand(){},setHeaderColor(){},setBackgroundColor(){},setBottomBarColor(){},onEvent(){},BackButton:{show(){},hide(){},onClick(){},offClick(){}}}};')
 if slow:
  c.add_init_script("""(() => {
    const orig=HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode=function(){
     const delay=this.src.includes('monteir-hud/field.svg')?1400:this.src.includes('monteir-aperture/emblem.svg')?500:0;
     return orig.call(this).then(()=>delay?new Promise(r=>setTimeout(r,delay)):undefined);
    }
  })()""")
 p=c.new_page();p.set_default_timeout(10000)
 p.goto(BASE+'/?screen='+route,wait_until='domcontentloaded')
 p.wait_for_selector('#nx-splash',state='hidden')
 return c,p
def assert_fit(p):
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),p.evaluate('document.documentElement.scrollWidth')
 view=p.locator('.nx-view:visible')
 assert view.evaluate('n=>n.scrollWidth<=n.clientWidth+1'),view.evaluate('n=>[n.id,n.scrollWidth,n.clientWidth, [...n.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>n.getBoundingClientRect().right+1).slice(0,12).map(e=>[e.id,e.className])]')
env=dict(os.environ,PORT='4201',MONTEIR_AURORA_OWNER_ID='1001',MONTEIR_BOT_TOKEN=TOKEN,MONTEIR_CF_IMAGE_FREE='false',MONTEIR_FAL_ENABLED='false')
s=subprocess.Popen(['node','timeweb-server.cjs'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.45)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'])
  for width in [320,390,430]:
   record=width==390 and bool(os.environ.get('MONTEIR_RECORD'))
   c,p=context(b,1001,width,record=record,slow=width==430)
   err=[];p.on('pageerror',lambda e:err.append(str(e)))
   intro=p.locator('.mo-cinematic-intro')
   intro.wait_for(state='attached',timeout=2000)
   assert intro.evaluate("n=>n.open && n.matches(':modal') && document.activeElement===n.querySelector('button')")
   assert intro.evaluate('n=>n.scrollWidth<=n.clientWidth+1')
   progress=intro.locator('progress')
   if width==320:
    intro.get_by_role('button',name='Пропустить').click()
    expect(intro).to_have_count(0)
    p.locator('[data-path=create]').click()
    expect(p.locator('#view-create')).to_be_visible()
   elif width==430:
    assert progress.evaluate('n=>n.value') < 100
    expect(intro.get_by_text('100%',exact=True)).to_be_visible(timeout=2400)
    p.keyboard.press('Escape')
    expect(intro).to_have_count(0)
   else:
    stamp=p.evaluate('performance.now()')
    expect(intro.get_by_text('Главная готова',exact=True)).to_be_visible(timeout=2400)
    expect(intro.get_by_text('100%',exact=True)).to_be_visible()
    p.wait_for_timeout(1600)
    p.screenshot(path='review/MONTEIR-Семь-секунд.png')
    expect(intro).to_have_count(0,timeout=7100)
    elapsed=p.evaluate('performance.now()')-stamp
    assert 6550<=elapsed<=8050,elapsed
    assert_fit(p)
    if record:p.wait_for_timeout(750)
    p.locator('[data-path=create]').click()
    expect(p.locator('#view-create')).to_be_visible()
    if record:p.wait_for_timeout(850)
   assert not err,err
   video=p.video
   c.close()
   if record:video.save_as('review/MONTEIR-Actual-Entry.webm')
   print(f'{width}px: 7 s, skip/escape, actual progress or interactive home verified',flush=True)
  c,p=context(b,1001,390)
  expect(p.locator('.mo-cinematic-intro')).to_be_attached(timeout=2000)
  p.get_by_role("button",name="Пропустить").click()
  expect(p.locator('.mo-cinematic-intro')).to_have_count(0)
  p.reload(wait_until='domcontentloaded')
  p.wait_for_selector('#nx-splash',state='hidden')
  p.wait_for_timeout(700)
  assert p.locator('.mo-cinematic-intro').count()==0
  c.close()
  for uid,route,pref in [(1001,'studio','reduce'),(1001,'profile','no-preference'),(1002,'studio','no-preference')]:
   c,p=context(b,uid,390,route=route,motion=pref)
   p.wait_for_timeout(700)
   assert p.locator('.mo-cinematic-intro').count()==0
   c.close()
  print('Reload, direct route, visitor and reduced motion skip the opening',flush=True)
finally:s.terminate();s.wait()
