"""Authorized source content importer. Strip scripts, widgets, styles, and forms; preserve article content in our own presentation."""
from pathlib import Path
from urllib.parse import urljoin, urlparse
from hashlib import sha256
from lxml import html, etree
from copy import deepcopy
import html as esc
import json, re
BASE="https://jordaninnovation.ai"
ROOT=Path(__file__).resolve().parents[1]/"public"
PATHS={'/':'overview','/day':'day','/finance':'finance','/compute-to-customers':'compute-to-customers','/builds':'builds','/news':'news','/ar/news':'news-ar','/guidelines':'guidelines','/apply':'apply'}
LABELS={'/':'Jordan Innovation overview','/day':'San Francisco · Innovation Day','/finance':'New York · Innovation Finance','/compute-to-customers':'From Compute to Customers','/builds':'Jordan Builds · 2026 in Review','/news':'News archive · English','/ar/news':'أخبار المجتمع · العربية','/guidelines':'Community guidelines','/apply':'Membership application'}
class Media:
    def __init__(self): self.manifest={}
    def path(self,src,path='/'):
        u=urljoin(BASE+path,src)
        if urlparse(u).netloc!='jordaninnovation.ai' or urlparse(u).scheme!='https': return ''
        suffix=Path(urlparse(u).path).suffix.lower()
        if suffix not in ['.jpg','.jpeg','.png','.webp','.gif','.avif','.svg']: return ''
        rel='media/'+sha256(u.encode()).hexdigest()[:22]+suffix
        self.manifest[rel]=u
        return '/'+rel
def safe_href(src,path):
    if src.startswith('#'):return src
    url=urljoin(BASE+path,src); p=urlparse(url)
    if p.scheme not in ('https','http','mailto'):return ''
    local='/apply' if p.path=='/apply.html' else p.path or '/'
    if p.netloc=='jordaninnovation.ai' and local in PATHS:
        return '/library/'+PATHS[local]+'.html'+('#'+p.fragment if p.fragment else '')
    return url
def sanitized(doc,path,media):
    body=deepcopy(doc.xpath('//body')[0])
    # Keep the content, not the source design, branding shell, live form or scripts.
    for n in list(body.xpath('./header|./footer|./nav|.//script|.//style|.//svg|.//noscript|.//button|.//link|.//object|.//embed')):
        if n.getparent() is not None:n.drop_tree()
    for n in body.xpath('.//form'):
        a=html.Element('a',href=BASE+path,target='_blank',rel='noopener noreferrer');a.text='Continue on the official Jordan Innovation website ↗' if path!='/ar/news' else 'متابعة على الموقع الرسمي ↗'
        n.getparent().replace(n,a)
    for n in body.xpath('.//iframe'):
        u=n.get('src','')
        p=urlparse(u);v=p.path.split('/')[-1]
        if p.netloc in ('www.youtube-nocookie.com','www.youtube.com') and re.fullmatch('[A-Za-z0-9_-]{11}',v):
            a=html.Element('a',href='https://www.youtube.com/watch?v='+v,target='_blank',rel='noopener noreferrer');a.text='Watch recording on the official YouTube channel ↗'
            n.getparent().replace(n,a)
        else:n.drop_tree()
    permitted={'section','article','div','span','p','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','small','blockquote','ul','ol','li','dl','dt','dd','a','img','time','figure','figcaption','hr','br','table','thead','tbody','tr','th','td','details','summary','main','aside','nav','label'}
    for n in list(body.iterdescendants()):
        if not isinstance(n.tag,str):continue
        if n.tag not in permitted:
            if n.getparent() is not None:n.drop_tag()
            continue
        attrs=dict(n.attrib); n.attrib.clear()
        if n.tag=='a':
            url=safe_href(attrs.get('href',''),path)
            if url:n.set('href',url)
            if url.startswith(('http','mailto')):n.set('target','_blank');n.set('rel','noopener noreferrer')
        elif n.tag=='img':
            src=media.path(attrs.get('src',''),path)
            if not src:n.drop_tree();continue
            n.set('src',src);n.set('alt',attrs.get('alt',''));n.set('loading','lazy');n.set('decoding','async')
            for dim in ('width','height'):
                if attrs.get(dim,'').isdigit():n.set(dim,attrs[dim])
        elif n.tag=='time' and attrs.get('datetime'):n.set('datetime',attrs['datetime'])
        if attrs.get('id') and re.fullmatch(r'[\w-]+',attrs['id']):n.set('id',attrs['id'])
    return (esc.escape(body.text or '')+''.join(html.tostring(x,encoding='unicode') for x in body)).strip()
def shell(path,body):
    lang='ar' if path=='/ar/news' else 'en';direction='rtl' if lang=='ar' else 'ltr';title=LABELS[path]
    return f'''<!doctype html><html lang="{lang}" dir="{direction}" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc.escape(title)} | Jo-Innovation</title><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/library.css"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Inter:wght@400;500;600;700&family=Sora:wght@500;600;700&display=swap" rel="stylesheet"><script defer src="/library.js"></script></head><body><header class="header"><div class="header-inner"><a class="brand" href="/"><span class="brandmark">JI<span></span></span><span>Jo<span class="gold">-Innovation</span><small>BY SAMERTALL</small></span></a><nav><a href="/">Discover</a><a href="/#news">News</a><a href="/#events">Events</a><a href="/library/">Source library</a></nav><button class="icon-button" id="theme" aria-label="Switch color theme">☀</button></div></header><main class="shell library-shell"><div class="lib-breadcrumb"><a href="/library/">← Source library</a><a href="{BASE+path}" target="_blank" rel="noopener noreferrer">Official source ↗</a></div><div class="lib-heading"><p class="kicker">JORDAN INNOVATION · SOURCE CONTENT</p><h1>{esc.escape(title)}</h1><p>Content republished with permission. Visit the original organizer for applications, registrations and current official details.</p></div><article class="source-article">{body}</article></main><footer class="footer"><div class="footer-inner"><p>Jo-Innovation by <a href="https://samertall.com/">Samer Tallauze</a> · Original content from <a href="{BASE}">Jordan Innovation</a>.</p><a class="textlink" href="/library/">Source library ↗</a></div></footer></body></html>'''
def make_library(pages,media):
    dest=ROOT/'library';dest.mkdir(exist_ok=True)
    for path,doc in pages.items():
        if path in PATHS:(dest/(PATHS[path]+'.html')).write_text(shell(path,sanitized(doc,path,media)))
    cards=''.join(f'<a class="library-card" href="/library/{PATHS[path]}.html"><h2>{esc.escape(LABELS[path])}</h2><span>Read source content →</span></a>' for path in PATHS if path in pages)
    (dest/'index.html').write_text(shell('/','<div class="library-grid">'+cards+'</div>').replace('Jordan Innovation overview |','Source library |').replace('<h1>Jordan Innovation overview</h1>','<h1>Source library</h1>').replace('Content republished with permission. Visit the original organizer for applications, registrations and current official details.','Explore the original programs, community content, recordings and the full bilingual archive in the Jo-Innovation interface.'))
def write_manifest(media):
    (ROOT/'media-manifest.json').write_text(json.dumps(media.manifest,ensure_ascii=False,separators=(',',':'))+'\n')
