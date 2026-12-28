"""Check built HTML and crawl directives without executing the application."""
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1] / 'dist'
origin = 'https://www.excedio.com.my'
locales = {'en-MY': ('/', 'en', 'Find a dealer in Malaysia'),
           'zh-Hans-MY': ('/zh/', 'zh-Hans', '马来西亚经销商'),
           'ms-MY': ('/ms/', 'ms', 'Cari pengedar di Malaysia')}


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.feed(html)
        self.graph = json.loads(html.split('<script type="application/ld+json">')[1].split('</script>')[0])['@graph']

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

    def find(self, tag, **attrs):
        return [a for t, a in self.tags if t == tag and attrs.items() <= a.items()]

    def one(self, tag, **attrs):
        matches = self.find(tag, **attrs)
        assert len(matches) == 1, (tag, attrs, matches)
        return matches[0]


robots = (root / 'robots.txt').read_text()
assert 'Allow: /' in robots and 'Sitemap: ' + origin + '/sitemap.xml' in robots
paths = [p.name for p in root.glob('*.html') if p.name != 'index.html']
assert len(paths) >= 9
urls = [node.text for node in ElementTree.parse(root / 'sitemap.xml').findall('.//{*}loc')]
assert sorted(urls) == sorted(origin + prefix + name for prefix, _, _ in locales.values() for name in ['', *paths])
titles = set()
for region, (prefix, lang, heading) in locales.items():
    for name in ['', *paths]:
        url = origin + prefix + name
        html = (root / prefix.lstrip('/') / (name or 'index.html')).read_text()
        page = Page(html)
        assert page.one('html')['lang'] == lang and heading in html, url
        assert page.one('html')['translate'] == 'no'
        assert page.one('meta', name='google')['content'] == 'notranslate'
        assert page.one('meta', name='robots')['content'].startswith('index,follow')
        assert page.one('link', rel='canonical')['href'] == url
        assert page.one('meta', property='og:url')['content'] == url
        title = page.one('meta', property='og:title')['content']
        assert title and title not in titles, title
        titles.add(title)
        expected = {code: origin + locale[0] + name for code, locale in locales.items()}
        expected['x-default'] = origin + '/' + name
        assert {a['hreflang']:a['href'] for a in page.find('link',rel='alternate')} == expected
        links = {a.get('href') for a in page.find('a')}
        assert all(prefix + target in links for target in paths)
        entities = {item['@type']:item for item in page.graph}
        assert {'Organization','WebSite'} <= entities.keys()
        info = entities.get('WebPage') or entities['CollectionPage']
        assert (info['url'],info['name'],info['inLanguage']) == (url,title,region)
        assert info['description'] == page.one('meta', name='description')['content']
        if name:
            assert entities['BreadcrumbList']['itemListElement'][-1]['item'] == url
            if name in ['clif-audio.html', 'excedio-range.html']:
                assert 'CollectionPage' in entities and 'Product' not in entities
            else:
                product = entities['Product']
                assert product['url'] == url and product['description'] in html.replace('&amp;', '&')
                assert all((root / urlsplit(src).path.lstrip('/')).is_file() for src in product['image'])
        else:
            assert len(info['mainEntity']['itemListElement']) == len(paths)
print(f'{len(urls)} static pages, languages, links, schema, robots and sitemap OK')
