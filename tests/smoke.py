"""Smoke-test the Director's Cut using Chromium. Run: python tests/smoke.py"""
import json, os, threading, time
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'test-results'
OUT.mkdir(exist_ok=True)
os.chdir(ROOT)
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%server.server_port
results=[]
def run(browser,width,height,reduce=False):
    page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce' if reduce else 'no-preference',is_mobile=width<600,has_touch=width<600)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    # Isolate the animation test from slow or unavailable third-party assets.
    page.route('https://**/*',lambda route:route.abort())
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('window.wyldcutMotion !== undefined')
    page.wait_for_timeout(700)
    prefix=f'{width}x{height}'+('-reduced' if reduce else '')
    report={'viewport':prefix,'engine':page.evaluate('document.documentElement.dataset.motionEngine'),'renderer':page.evaluate('document.documentElement.dataset.renderer')}
    assert page.locator('body').evaluate('(e)=>e.scrollWidth <= innerWidth+3'), 'horizontal document overflow'
    if reduce:
        assert page.locator('html').evaluate('(e)=>e.classList.contains("no-motion")')
        assert page.locator('.hero-copy').evaluate('(e)=>getComputedStyle(e).opacity')=='1'
    else:
        assert report['engine']=='gsap-scrolltrigger'
        def seek(name,p):
            page.evaluate("""([name,p])=>{const s=document.querySelector('[data-scene="'+name+'"]');scrollTo(0,scrollY+s.getBoundingClientRect().top+(s.offsetHeight-s.querySelector('.pin').offsetHeight)*p)}""",[name,p])
            page.wait_for_timeout(1000)
            assert abs(page.evaluate(f'window.wyldcutMotion.frames.{name}')-p)<.12,(name,p,page.evaluate('window.wyldcutMotion.frames'))
        def capture(name,p,label):
            seek(name,p);page.screenshot(path=str(OUT/f'{prefix}-{label}.png'))
        capture('opening',0,'01-title')
        capture('opening',.36,'02-optical-entry')
        capture('opening',.91,'03-hero')
        assert float(page.locator('.hero-copy').evaluate('(e)=>getComputedStyle(e).opacity'))>.8
        seek('opening',.05)
        assert float(page.locator('.title-mark').evaluate('(e)=>getComputedStyle(e).opacity'))>.8
        capture('reel',.05,'04-reel-start')
        narrow=page.locator('.reel-screen').bounding_box()['width']
        capture('reel',.82,'05-reel-expanded')
        assert page.locator('.reel-screen').bounding_box()['width']>narrow*1.5
        seek('work',0)
        left=page.locator('.work-track').bounding_box()['x']
        capture('work',.85,'06-work')
        assert page.locator('.work-track').bounding_box()['x']<left-100
        capture('services',.05,'07-service-start')
        capture('services',.54,'08-service-middle')
        assert page.locator('.service-tabs button[aria-pressed=true]').count()==1
        assert '02' in page.locator('#service-count').inner_text()
        capture('optics',.51,'09-optics')
        capture('process',.9,'10-process')
        assert float(page.locator('.process-steps article').last.evaluate('(e)=>getComputedStyle(e).opacity'))>.6
        capture('finale',.8,'11-finale')
        page.locator('#motion-toggle').click()
        page.wait_for_function('document.documentElement.classList.contains("no-motion")')
        assert page.locator('.hero-copy').evaluate('(e)=>getComputedStyle(e).opacity')=='1'
        page.locator('#motion-toggle').click()
        page.wait_for_function('!document.documentElement.classList.contains("no-motion")')
    assert not errors,errors
    report['pageErrors']=errors
    report['status']='passed'
    results.append(report)
    page.close()
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try:
        run(browser,1440,900)
        run(browser,390,844)
        run(browser,390,844,True)
    finally:
        browser.close()
        (OUT/'report.json').write_text(json.dumps(results,indent=2))
        print(json.dumps(results,indent=2))
        server.shutdown()
