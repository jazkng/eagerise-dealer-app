"""Run after npm run build with Python Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit, parse_qs

def message(p):
    href=p.locator('.whatsapp').first.get_attribute('href')
    return parse_qs(urlsplit(href).query)['text'][0]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1] / 'dist'
with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=root)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    b = pw.chromium.launch(executable_path=which('chromium'))
    for w in [320,390,1440]:
        p=b.new_page(viewport={'width':w,'height':760},reduced_motion='reduce')
        p.set_default_timeout(3500)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.add_init_script("navigator.geolocation.getCurrentPosition=(ok,err)=>err({code:1})")
        p.goto(f'http://127.0.0.1:{server.server_port}/')
        assert p.evaluate('''() => lineup.map(p => (p.sizes || []).map(n =>
            memoryOptions(p,n).map(s => s.replaceAll(/[^0-9]+/g,' ').trim())))''') == [
            [['4 64','6 128','8 256']]*2 + [['8 256'],['4 64','8 256']],
            [['4 64','6 128','8 128']]*2 + [['4 64','8 128']],
            [['4 64']]*2, [['2 64']]*2, [['4 64']]*3, [], [], [[],[],[],[]], []
        ]
        assert p.is_visible('#dock')==(w<851)
        assert not p.is_visible('#menu')
        assert p.is_visible('#language')
        assert p.is_visible('footer a[href="#about"]')
        for lang in ['ms','zh','en']:
            p.select_option('#language',lang)
            if w<851:
                for dest in ['support','home','products']:
                    p.click(f'#dock a[href="#{dest}"]')
                    p.wait_for_selector(f'#dock a[href="#{dest}"][aria-current]')
            p.click('#dock-compare' if w<851 else '#compare-open')
            assert p.is_visible('#comparison')
            p.select_option('#compare-a','apex-7870')
            p.select_option('#compare-b','wide-t133')
            assert 'APEX 7870' in p.inner_text('#comparison-table')
            assert 'WIDE T133' in p.inner_text('#comparison-table')
            assert p.eval_on_selector('.compare-scroll','e=>e.clientWidth>=e.scrollWidth')
            p.click('#choose-a')
            p.click('#sizes button:nth-child(1)')
            p.click('#memory button:nth-child(2)')
            p.click('#sizes button:nth-child(3)')
            assert p.locator('#memory button').count()==1
            assert not p.locator('#memory [aria-pressed=true]').count()
            p.click('#memory button')
            assert p.eval_on_selector('.detail-body','e=>e.clientWidth>=e.scrollWidth')
            p.click('#product-dealer')
            assert p.input_value('#car-product')=='APEX 7870 · 12.3″'
            assert p.input_value('#car-memory')=='8GB RAM + 256GB Storage'
            assert 'APEX 7870 · 12.3″ · 8GB RAM + 256GB' in message(p)
            p.select_option('#language', 'en' if lang!='en' else 'ms')
            assert '12.3″ · 8GB RAM + 256GB' in message(p)
            p.select_option('#language', lang)
            p.click('#ask-car')
            for k,v in [('make','Toyota'),('model','Vios'),('year','2020'),('notes','A+B & C')]:
                p.fill('#car-'+k,v)
            p.click('#vehicle-form [type=submit]')
            p.fill('#search','AZ AUDIO')
            msg=message(p)
            assert all(s in msg for s in ['A+B & C','Toyota Vios','www.excedio.com.my','APEX 7870 · 12.3″ · 8GB RAM + 256GB',{'en':'I’m interested','zh':'我想咨询','ms':'Saya berminat'}[lang]]), msg
            assert 'Toyota' not in p.url and 'Vios' not in p.url
            p.click('.results-bar .reset')
            p.click('#next')
            assert 'APEX 7870 · 12.3″ · 8GB RAM + 256GB' in message(p)
            p.click('#ask-car')
            p.select_option('#car-product','ELITE 7865 · 12.3″')
            assert p.input_value('#car-memory')==''
            p.select_option('#car-memory','8GB RAM + 128GB Storage')
            p.click('#vehicle-form [type=submit]')
            assert 'ELITE 7865 · 12.3″ · 8GB RAM + 128GB' in message(p)
            p.reload()
            assert p.input_value('#language')==lang
            assert 'ELITE 7865 · 12.3″ · 8GB RAM + 128GB' in message(p)
            assert 'Toyota' not in message(p)
            p.locator('.model-card').last.click()
            assert not p.is_visible('#memory-guide')
            p.click('#compare-model')
            assert p.input_value('#compare-a')=='clif-audio'
            p.click('#choose-a')
            p.click('#product-dealer')
            assert 'Clif Designs' in message(p) and 'GB RAM' not in message(p)
            p.click('#clear-interest')
            assert 'Clif Designs' not in message(p)
            assert p.evaluate('document.body.scrollWidth')<=w
            assert not errors, errors
            p.reload()
            print(w,lang,'OK',flush=True)
        p.evaluate('''() => {
            navigator.geolocation.getCurrentPosition = ok => ok({coords:{latitude:3.15, longitude:101.7,accuracy:10}});
            locateDealers();
        }''')
        p.click('#dock a[href="#products"]' if w<851 else '#nav a[href="#products"]')
        assert p.input_value('#city')=='Kuala Lumpur'
        p.close()
    server.shutdown()
