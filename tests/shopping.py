"""Run after npm run build with Python Playwright and Chromium installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit, parse_qs

def message(p, scope='#results'):
    href=p.locator(scope+' .whatsapp').first.get_attribute('href')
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
        assert p.locator('#lineup-grid img[src^="/assets/catalogue/"]').count()==9
        for i in [2,3,1]:
            p.locator('#hero-slides button').last.click()
            assert p.inner_text('#hero-slides output')==f'{i:02d}'
            assert p.is_visible(f'#hero-slides .slide:nth-child({i}) img')
        for x,y,expected in [(180,200,'01'),(80,12,'02'),(275,15,'01')]:
            p.eval_on_selector('.slide:visible', '''(slide, [x,y]) => {
                const touch = (clientX,clientY) => new Touch({target:slide,identifier:0,clientX,clientY});
                slide.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[touch(200,10)]}));
                slide.dispatchEvent(new TouchEvent('touchend',{bubbles:true,changedTouches:[touch(x,y)]}));
            }''',[x,y])
            assert p.inner_text('#hero-slides output')==expected
        p.locator('#size-filter button').last.click()
        for i,count in enumerate([1,6,2]):
            option=p.locator('.cabin-choices button').nth(i)
            option.click()
            assert option.get_attribute('aria-pressed')=='true'
            assert p.locator('.cabin-view img:visible').count()==1
            assert p.locator('.cabin-view img').nth(i).is_visible()
            p.locator('.cabin-copy a:visible').click()
            assert p.locator('a.model-card').count()==count
        p.locator('#category-filter button').first.click()
        for opened in [1,0]:
            p.locator('#support summary').first.click()
            assert p.locator('#support details[open]').count()==opened
        p.click('.to-top')
        p.wait_for_function('window.scrollY < 5')
        # Keep the headline and current reading position stable during live switches.
        p.evaluate('document.fonts.ready')
        headline = p.locator('h1').bounding_box()['height']
        p.eval_on_selector('#dealers','e => e.scrollIntoView()')
        dealer_top = p.locator('#dealers').bounding_box()['y']
        for locale in ['zh','ms','en']:
            p.select_option('#language',locale)
            assert p.evaluate("!localeTransition && !document.querySelector('header.locale-updated')")
            p.evaluate('document.fonts.ready')
            assert abs(p.locator('#dealers').bounding_box()['y'] - dealer_top) < 3
            assert abs(p.locator('h1').bounding_box()['height'] - headline) < 2
            if locale == 'zh':
                assert p.evaluate("""() => [...document.fonts].some(f =>
                  f.family.includes('Excedio SC') && f.status === 'loaded')""")
                assert p.eval_on_selector('h1 em', 'e => getComputedStyle(e).fontStyle') == 'normal'
        p.evaluate('scrollTo(0,0)')
        for lang in ['ms','zh','en']:
            p.select_option('#language',lang)
            assert p.inner_text('#language-code')=={'zh':'中文','ms':'BM','en':'EN'}[lang]
            assert p.eval_on_selector('.language-picker svg', '''globe => {
                const icon = globe.getBoundingClientRect();
                const picker = document.querySelector('#language');
                const target = picker.getBoundingClientRect();
                return icon.width > 0 && icon.height > 0 && target.height >= 44 &&
                    document.elementFromPoint(icon.x + icon.width/2, icon.y + icon.height/2) === picker;
            }''')
            if w<851:
                assert not p.is_visible('#compare-open')
                for dest in ['support','home','products']:
                    p.click(f'#dock a[href="#{dest}"]')
                    p.wait_for_selector(f'#dock a[href="#{dest}"][aria-current]')
            assert p.locator('#category-filter svg:visible').count()==5
            assert p.is_visible('#compare-open')==(w>850)
            for group in ['category-filter','size-filter']:
                assert p.eval_on_selector_all(f'#{group} button', """buttons => {
                    const rects = buttons.map(b => b.getBoundingClientRect());
                    return rects.length===5 && rects.every(r => r.top===rects[0].top &&
                        r.width>=44 && r.height>=44 && r.right<=innerWidth);
                }""")
            categories=p.locator('#category-filter button')
            sizes=p.locator('#size-filter button')
            for i, count in [(1,6),(2,2),(3,0),(4,1),(0,9)]:
                categories.nth(i).click()
                assert categories.nth(i).get_attribute('aria-pressed')=='true'
                assert p.locator('a.model-card').count()==count
                assert p.is_visible('.model-card.soon')==(count==0)
            categories.nth(4).click()
            sizes.nth(3).click()
            assert categories.first.get_attribute('aria-pressed')=='true'
            assert p.locator('.card-sizes .matched').all_inner_texts()==['12.3″']*4
            sizes.first.click()
            assert p.locator('a.model-card').count()==9
            p.click('#dock-compare' if w<851 else '#compare-open')
            assert p.is_visible('#comparison')
            p.select_option('#compare-a','apex-7870')
            p.select_option('#compare-b','wide-t133')
            assert 'APEX 7870' in p.inner_text('#comparison-table')
            assert 'WIDE T133' in p.inner_text('#comparison-table')
            assert p.eval_on_selector('.compare-scroll','e=>e.clientWidth>=e.scrollWidth')
            p.click('#choose-a')
            assert p.get_attribute('#product-image','src').startswith('/assets/products/')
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
            assert p.is_visible('#quote') and not p.is_visible('#vehicle-form')
            assert 'Toyota Vios' in p.inner_text('#quote-car')
            assert 'APEX 7870' in p.inner_text('#quote-product')
            assert p.evaluate("document.activeElement.id === 'quote-title'")
            p.fill('#quote-area','AZ AUDIO')
            assert p.locator('#quote-list .dealer').count()==1
            assert 'AZ AUDIO' in message(p,'#quote-list')
            assert p.eval_on_selector('#vehicle-enquiry','e=>e.scrollWidth<=e.clientWidth')
            draft=message(p,'#quote-list')
            p.click('#close-car')
            p.fill('#search','AZ AUDIO')
            assert message(p)==draft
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
            assert p.get_attribute('#product-image','src').startswith('/assets/products/')
            p.click('#product-dealer')
            assert 'Clif Designs' in message(p) and 'GB RAM' not in message(p)
            p.click('#clear-interest')
            assert 'Clif Designs' not in message(p)
            assert p.evaluate('document.body.scrollWidth')<=w
            assert not errors, errors
            p.reload()
            print(w,lang,'OK',flush=True)
        assert not p.locator('.distance').count()
        assert p.is_enabled('#locate')
        p.evaluate("""() => {
            navigator.geolocation.getCurrentPosition = ok => ok({coords:{latitude:3.132,longitude:101.75,accuracy:10}});
        }""")
        p.click('#locate')
        p.click('#dock a[href="#products"]' if w<851 else '#nav a[href="#products"]')
        assert p.input_value('#city')=='' and p.locator('.distance').count()==9
        assert p.is_visible('#distance-note') and '101.75' not in p.url
        assert p.locator('.dealer h3').first.inner_text()=='BKK 118 Trading'
        assert p.locator('.distance').first.inner_text()=='< 1 km'
        assert p.locator('.dealer').first.locator('a.whatsapp').count()==2
        assert p.eval_on_selector('.dealer', """row => {
            const links = [...row.querySelectorAll('.dealer-actions a')];
            return links.length===3 && links.every(link => {
                const r = link.getBoundingClientRect();
                return link.getAttribute('aria-label') && r.height>=44 && r.width>=44 &&
                    r.top===links[0].getBoundingClientRect().top && r.right<=innerWidth &&
                    link.clientWidth>=link.scrollWidth;
            });
        }""")
        assert 'Kuala Lumpur' in p.locator('.dealer address').first.inner_text()
        assert 'WhatsApp' in p.locator('.dealer a').first.get_attribute('aria-label')
        ordered=p.evaluate('filtered.map(d=>distances.get(d)?.km ?? null)')
        known=[km for km in ordered if km is not None]
        assert ordered==sorted(known)+[None]*(len(ordered)-len(known))
        assert len(known)==107 and len(ordered)==122
        p.click('#next')
        assert p.locator('.distance').count()==9
        if p.is_visible('#filter-toggle'): p.click('#filter-toggle')
        p.select_option('#state','Johor')
        p.fill('#search','AZ Audio')
        p.select_option('#language','zh')
        assert p.locator('.distance').count()==1 and 'km' in p.inner_text('.distance')
        assert '81200' in p.get_attribute('.map-link','href')
        assert '101.75' not in message(p)
        assert '距离由近到远' in p.inner_text('#distance-note')
        p.click('button[form="filters"]')
        assert p.locator('.dealer h3').first.inner_text()=='BKK 118 Trading'
        p.fill('#search','KHL CAR')
        assert p.is_visible('.no-distance') and not p.locator('.distance').count()
        p.click('#locate')
        assert not p.is_visible('#distance-note') and p.input_value('#search')=='KHL CAR'
        assert p.evaluate('document.body.scrollWidth')<=w
        assert not errors, errors
        p.close()
        print(w,'dealer ordering OK',flush=True)

    # Simulate validated pins without changing any records on disk.
    p=b.new_page(permissions=['geolocation'],geolocation={'latitude':3.15,'longitude':101.7})
    p.goto(f'http://127.0.0.1:{server.server_port}/?state=Johor')
    assert not p.locator('.distance').count()
    p.click('#locate')
    p.wait_for_selector('.distance',timeout=5000)
    assert p.input_value('#state')=='Johor'
    p.evaluate("""() => {
        Object.assign(dealers[0],{lat:3.16,lng:101.7});
        Object.assign(dealers[1],{lat:3.15,lng:101.7});
        distances=dealerDistances({latitude:3.15,longitude:101.7});
        render();
    }""")
    assert p.locator('.distance').all_inner_texts()[:2]==['0.0 km','1.1 km']
    p.click('#locate')
    p.context.set_geolocation({'latitude':3.15,'longitude':101.7,'accuracy':50000})
    p.click('#locate')
    p.wait_for_function("document.querySelector('#area-status').innerText.includes('imprecise')", timeout=5000)
    assert 'imprecise' in p.inner_text('#area-status') and p.is_enabled('#locate')
    p.close()
    # Smoke-test the built product URLs and the consent-based enquiry flow.
    base = f'http://127.0.0.1:{server.server_port}/'
    p = b.new_page(viewport={'width':390,'height':800}, reduced_motion='reduce')
    p.set_default_timeout(6000)
    p.route('https://www.google.com/**', lambda route: route.abort())
    p.add_init_script("""window.geoCalls = 0;
        navigator.geolocation.getCurrentPosition = (ok,err) => { geoCalls++; err({code:1}) }""")
    p.goto(base)
    assert p.evaluate('geoCalls') == 0
    p.click('.slide:visible a')
    assert p.inner_text('#product-name') == 'APEX 7870'
    p.click('#compare-model')
    before = p.locator('#comparison-table tbody tr').count()
    p.check('#differences')
    assert 0 < p.locator('#comparison-table tbody tr').count() < before
    p.click('#compare-close')
    p.click('#hero-car')
    p.fill('#car-make','Audi')
    assert p.locator('#suggestions button').count()==3
    assert '12.3″' in p.inner_text('#suggestions')
    p.fill('#car-make','Perodua')
    assert p.locator('#car-models option[value="Myvi"]').count() == 1
    p.fill('#car-model','Myvi')
    p.fill('#car-year','2022')
    p.select_option('#goal','mobile')
    p.click('#suggestions button')
    assert p.input_value('#car-product') == 'VISION T9'
    p.click('#vehicle-form [type=submit]')
    assert p.is_visible('#quote') and p.evaluate('geoCalls') == 0
    assert p.locator('#quote-list .dealer').count()==0
    p.click('#quote-preview summary')
    assert 'Myvi' in p.inner_text('#quote-message') and 'VISION T9' in p.inner_text('#quote-message')
    assert 'Built-in 4G' in p.inner_text('#quote-message')
    p.click('#quote-preview summary')
    p.click('#quote-near')
    assert p.evaluate('geoCalls') == 1 and 'Location is off' in p.inner_text('#quote-feedback')
    p.fill('#quote-area','no such store')
    assert 'No matches' in p.inner_text('#quote-count')
    p.click('#quote-browse')
    assert p.locator('#quote-list .dealer').count() == 3
    p.click('#quote-more')
    assert p.locator('#quote-list .dealer').count() == 6
    p.fill('#quote-area','Lucky Car')
    assert p.locator('#quote-list .call').count() == 1 and not p.locator('#quote-list .whatsapp').count()
    p.fill('#quote-area','Kuala Lumpur')
    assert p.evaluate("matchingDealers('KL').every(d=>d.state==='Kuala Lumpur')")
    assert p.evaluate("matchingDealers('PJ').length > 0")
    p.click('#quote-edit')
    assert p.input_value('#car-model')=='Myvi' and p.input_value('#car-product')=='VISION T9'
    p.fill('#car-year','2023')
    p.click('#vehicle-form [type=submit]')
    assert p.input_value('#quote-area')=='Kuala Lumpur'
    assert '2023 Perodua Myvi' in message(p,'#quote-list')
    assert 'Kuala' not in p.url and 'Myvi' not in p.url
    p.keyboard.press('Escape')
    assert not p.is_visible('#vehicle-enquiry')
    p.click('#preview')
    assert 'Myvi' in p.inner_text('#draft-message') and 'VISION T9' in p.inner_text('#draft-message')
    assert 'Myvi' not in p.url
    p.click('#close-draft')
    assert not p.is_visible('#state')
    p.click('#filter-toggle')
    p.select_option('#state','Johor')
    p.locator('.view-map').first.click()
    assert p.get_attribute('#waze','href').startswith('https://waze.com/ul?q=')
    assert 'Malaysia' in p.get_attribute('#map-frame iframe','src')
    p.click('#close-map')
    assert not p.locator('#map-frame iframe').count()
    p.click('#locate')
    assert p.evaluate('geoCalls') == 2 and 'Location is off' in p.inner_text('#area-status')
    p.evaluate('() => { navigator.geolocation.getCurrentPosition = ok => ok({coords:{latitude:3.132,longitude:101.75,accuracy:10}}); }')
    p.click('#ask-car')
    p.click('#vehicle-form [type=submit]')
    p.click('#quote-near')
    assert p.locator('#quote-list h3').first.inner_text() == 'BKK 118 Trading'
    assert p.locator('#quote-list .dealer').first.locator('.whatsapp').count() == 2
    assert '101.75' not in message(p,'#quote-list') and '101.75' not in p.url
    p.click('#close-car')
    assert p.input_value('#state') == 'Johor'
    for slug in p.evaluate('lineup.map(item=>item.id)'):
        response = p.goto(base + slug + '.html')
        assert response.ok and p.is_visible('#product-dialog')
        assert p.get_attribute('#product-dialog','data-product') == slug
        assert p.get_attribute('link[rel=canonical]', 'href').endswith('/'+slug+'.html')
        assert p.get_attribute('#zoom','href') == p.get_attribute('#product-image','src')
        p.click('#product-dealer')
        p.wait_for_url('**#dealers')
        assert urlsplit(p.url).path=='/' and p.input_value('#car-product')
    p.close()
    print('Model pages, comparison, suggestions, enquiry preview, map links and permission recovery OK',flush=True)

    # The catalogue helps users enter vehicle details without restricting free text.
    p = b.new_page(viewport={'width':390,'height':820},has_touch=True,reduced_motion='no-preference')
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(base)
    cars = p.evaluate('window.EXCEDIO_VEHICLES')
    assert len(cars) == p.locator('#car-makes option').count() >= 57
    assert all(names and len(set(names)) == len(names) for names in cars.values())
    p.tap('#hero-car')
    p.tap('#browse-makes')
    assert p.locator('#option-grid button').count() == len(cars)
    p.tap('#option-grid button:text-is("Toyota")')
    assert p.locator('#option-grid button').all_text_contents() == cars['Toyota']
    p.tap('#option-grid button:text-is("Vellfire")')
    assert p.input_value('#car-model') == 'Vellfire' and not p.is_visible('#vehicle-options')
    p.tap('#browse-makes')
    p.tap('#option-grid button:text-is("Mazda")')
    assert not p.input_value('#car-model')
    p.keyboard.press('Escape')
    assert p.is_visible('#vehicle-form') and not p.is_visible('#vehicle-options')
    p.fill('#car-make','VW')
    assert p.locator('#car-models option[value="Golf GTI"]').count() == 1
    p.fill('#car-make','Other make')
    assert not p.is_visible('#browse-models')
    p.fill('#car-model','Custom trim')
    p.fill('#car-year','2019')
    p.tap('#vehicle-form [type=submit]')
    assert '2019 Other make Custom trim' in p.inner_text('#quote-car')
    p.tap('#close-car')

    # Verify the animated path, rapid changes and browsers without the View Transitions API.
    p.evaluate("""() => {
        window.effects = [];
        document.addEventListener('animationstart', e => effects.push(e.animationName));
        document.querySelector('#dealers').scrollIntoView({behavior:'instant'});
    }""")
    dealer_top = p.locator('#dealers').bounding_box()['y']
    p.select_option('#language','zh')
    p.wait_for_function("effects.includes('mark-locale')")
    if p.evaluate('!!document.startViewTransition'):
        p.wait_for_function("effects.includes('enter-locale')")
    assert abs(p.locator('#dealers').bounding_box()['y'] - dealer_top) < 3
    p.evaluate("""() => {
        const picker = document.querySelector('#language');
        for (const code of ['en','ms','zh','ms']) {
            picker.value = code;
            picker.dispatchEvent(new Event('change'));
        }
    }""")
    p.wait_for_function("document.documentElement.lang === 'ms' && !localeTransition")
    assert abs(p.locator('#dealers').bounding_box()['y'] - dealer_top) < 3
    assert p.input_value('#car-model') == 'Custom trim'
    p.evaluate("document.startViewTransition = undefined")
    p.select_option('#language','en')
    assert p.inner_text('#language-code') == 'EN'
    assert not errors, errors
    p.close()
    print('Vehicle chooser, manual entry, language transitions and fallback OK',flush=True)

    # Direct language links override a previously saved choice, including product links shared by a dealer.
    p=b.new_page(viewport={'width':390,'height':800}, reduced_motion='reduce')
    p.set_default_timeout(5500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    for prefix,code in [('/zh/','zh'),('/ms/','ms'),('/','en')]:
        p.goto(base.rstrip('/') + prefix + 'apex-7870.html')
        assert p.input_value('#language') == code
        assert p.inner_text('#product-name') == 'APEX 7870'
        assert p.get_attribute('#permalink','href') == prefix + 'apex-7870.html'
        assert p.eval_on_selector('#product-image','img => img.naturalWidth > 0')
        p.click('#product-dealer')
        p.wait_for_url('**#dealers')
        assert urlsplit(p.url).path == prefix and 'APEX' in message(p)
        assert p.get_attribute('link[rel=canonical]','href') == 'https://www.excedio.com.my' + prefix
        for chosen,path in [('ms','/ms/'),('zh','/zh/'),('en','/')]:
            p.select_option('#language',chosen)
            assert urlsplit(p.url).path == path and 'APEX' in message(p)
            assert p.locator('#lineup-grid a').first.get_attribute('href') == path + 'apex-7870.html'
            assert p.get_attribute('meta[property="og:url"]','content') == 'https://www.excedio.com.my' + path
            assert p.evaluate("""JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'][2].name === document.title""")
        assert p.inner_text('#dealers h2') == 'Find a dealer in Malaysia'
        assert p.get_attribute('#language','aria-label') == 'Language'
    assert not errors, errors
    p.close()
    print('Localized product links, dealer handoff, retranslation and canonical URL updates OK',flush=True)
    # Simulate a translator that ignores the opt-out and detaches UI text nodes.
    p=b.new_page(viewport={'width':1620,'height':850},reduced_motion='reduce')
    p.goto(base + 'zh/#products')
    p.evaluate("""() => {
        for (const [selector, text] of Object.entries({
            '#nav .nav-cta':'Find a Distributor', '#products h2':'Products',
            '#compare-open':'Appeal', '#size-filter button':'all sizes',
            '#language option[value=zh]':'Chinese', '.selling-point':'Incorrect text'
        })) {
            const wrapper = document.createElement('font');
            wrapper.appendChild(document.createElement('font')).textContent = text;
            document.querySelector(selector).lastChild.replaceWith(wrapper);
        }
    }""")
    p.select_option('#language','ms')
    assert p.inner_text('#products h2') == 'Produk'
    p.select_option('#language','zh')
    for selector,expected in {
        '#language-code':'中文', '#language option[value=zh]':'中文',
        '#nav .nav-cta':'找经销商', '#products h2':'产品', '#compare-open':'对比',
        '#size-filter button':'全部尺寸', '.model-code':'型号 7870',
        '.selling-point':'2K 画质，支持六路影像。'
    }.items():
        assert p.locator(selector).first.text_content().strip() == expected, selector
    assert p.locator('#nav .nav-cta svg').count() == 1
    assert p.locator('.selling-point').evaluate_all(
        """nodes => nodes.every(n => !n.translate && /[一-鿿]/.test(n.textContent))""")
    p.close()
    print('Chinese navigation, filters and catalogue after external translation OK',flush=True)
    server.shutdown()
