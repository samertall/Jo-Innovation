#!/usr/bin/env python3
"""Refresh public link metadata from Jordan Innovation, including permitted public source content and imagery."""
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser
import json, re, sys, time
from lxml import html
from library_content import Media, make_library, write_manifest, PATHS

BASE = "https://jordaninnovation.ai"
AGENT = "JoInnovationDirectory/1.0 (+https://jo-innovation.samertall.com/)"
ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "public" / "catalog.json"
def clean(x): return " ".join(x.split())
def cls(x): return 'contains(concat(" ",normalize-space(@class)," ")," '+x+' ")'
def first(node, query):
    found=node.xpath(query)
    return found[0] if found else None
def txt(node): return clean(node.text_content()) if node is not None else ""
def link(node):
    value=urljoin(BASE, node.get("href", "")) if node is not None else ""
    return value if urlparse(value).scheme in ("http","https") else ""
def fetch(path, robots):
    url=BASE+path
    if not robots.can_fetch(AGENT,url): raise RuntimeError("Source robots.txt disallows "+path)
    with urlopen(Request(url, headers={"User-Agent":AGENT,"Accept":"text/html"}),timeout=35) as response:
        return html.fromstring(response.read(),base_url=url)
def news_of(doc, media, path="/news"):
    items={}
    for month in doc.xpath('//section['+cls('month')+']'):
        period=month.get("aria-label") or txt(first(month,'.//h2'))
        for node in month.xpath('.//article|.//li[.//h3/a or .//h4/a]'):
            a=first(node,'.//h3/a|.//h4/a')
            if a is None or not link(a): continue
            url=link(a)
            # Avoid duplicate cards found in the feature and monthly groups.
            theme=first(node,'ancestor::section['+cls('theme')+'][1]')
            category=txt(first(node,'.//*['+cls('kick')+']')) or (txt(first(theme,'./h3')) if theme is not None else "")
            by=first(node,'.//*['+cls('by')+']')
            day=first(node,'.//time')
            dt=day.get('datetime','') if day is not None else ''
            publisher=txt(by)
            if day is not None and publisher.endswith(txt(day)): publisher=publisher[:-len(txt(day))].strip()
            img=first(node,".//img[@src]")
            description=txt(first(node,".//p"))
            image=media.path(img.get("src"),path) if img is not None else ""
            entry={"image":image,"description":description,"title":txt(a),"url":url,"publisher":publisher or urlparse(url).netloc.removeprefix('www.'),"date":dt,"period":period,"category":category or "Community reading","source":BASE+"/news"}
            if url not in items or (items[url]["category"]=="Community reading" and category): items[url]=entry
    return list(items.values())
def build_items(doc):
    result=[]
    for node in doc.xpath('//li['+cls('reason')+']'):
        heading=first(node,'.//h3')
        links=[{"title":txt(a),"url":link(a)} for a in node.xpath('.//a[@href]') if link(a)]
        if heading is not None: result.append({"title":txt(heading),"description":txt(first(node,".//p")),"links":links,"source":BASE+"/builds"})
    return result
def recordings(doc):
    result=[]
    for a in doc.xpath('//a[@href]'):
        url=link(a)
        if "youtube.com/watch?" in url and url not in [v["url"] for v in result]:
            result.append({"title":txt(a) or "View recording","url":url})
    return result
def events(home,day,finance,media):
    info=[]
    for a in home.xpath('//a['+cls('moment')+']'):
        title=txt(first(a,'.//h3')); loc=txt(first(a,'.//*['+cls('city')+']')); url=link(a)
        img=first(a,".//img[@src]")
        if title and url: info.append({"title":title,"date_label":loc,"url":url,"status":"Past edition","description":txt(first(a,".//p")),"image":media.path(img.get("src")) if img is not None else ""})
    next_box=first(home,'//*['+cls('next')+']')
    if next_box is not None:
        date_label=txt(first(next_box,'.//*['+cls('k')+']'))
        status=txt(first(next_box,'.//small'))
        a=first(next_box,'.//a[@href]')
        info.insert(0,{"title":"Amman community gathering","date_label":date_label or "Amman","url":BASE+"/","status":status or "See organizer for details","join_url": link(a),"description":txt(first(next_box,".//p"))})
    for record in info:
        page = day if record["url"].rstrip("/") == BASE+"/day" else finance if record["url"].rstrip("/") == BASE+"/finance" else None
        if page is not None:
            record["recordings"]=recordings(page)
            speakers=[]
            for a in page.xpath('//a[contains(@href,"linkedin.com/in/")]'):
                card=first(a,'ancestor::*[./h3][1]')
                if card is not None:
                    name=txt(first(card,'./h3'))
                    if name and name not in [s["name"] for s in speakers]: speakers.append({"name":name,"url":link(a)})
            record["speakers"]=speakers
    return info
def main():
    robots=RobotFileParser(); robots.set_url(BASE+"/robots.txt")
    with urlopen(Request(BASE+"/robots.txt",headers={"User-Agent":AGENT}),timeout=20) as resp:
        robots.parse(resp.read().decode("utf-8").splitlines())
    pages={}
    for path in PATHS:
        pages[path]=fetch(path,robots)
        time.sleep(.25)
    media=Media()
    news=news_of(pages['/news'],media); highlights=build_items(pages['/builds']); event_list=events(pages['/'],pages['/day'],pages['/finance'],media)
    news_ar=news_of(pages['/ar/news'],media,'/ar/news')
    if len(news)<10 or not highlights or not event_list: raise RuntimeError("Unexpected source structure; existing snapshot retained.")
    old=json.loads(DEST.read_text()) if DEST.exists() else {}
    if len(news) < len(old.get("news",[]))*.60: raise RuntimeError("Unexpected archive size drop; existing snapshot retained.")
    data={"source":BASE,"source_updated":txt(first(pages["/news"],'//*['+cls('mast')+']//span')).split("Send us")[0].strip(),
        "checked_at":datetime.now(timezone.utc).isoformat(timespec="seconds"),"news":news,"news_ar":news_ar,"highlights":highlights,"events":event_list,
        "community":[{"title":"Membership applications","url":BASE+"/apply"},{"title":"The Sahra Series","url":"https://luma.com/SahraSeries"},{"title":"Jordan Innovation YouTube channel","url":"https://www.youtube.com/@JordanInnovation"},{"title":"Jordan Innovation LinkedIn","url":"https://www.linkedin.com/company/jordaninnovationday"},{"title":"Jordan Innovation Instagram","url":"https://www.instagram.com/jordaninnovation.ai/"}]}
    make_library(pages,media);write_manifest(media)
    tmp=DEST.with_suffix(".tmp"); tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n"); tmp.replace(DEST)
    print(f"Synced {len(news)} English and {len(news_ar)} Arabic news records, {len(highlights)} milestones, {len(event_list)} events, {len(media.manifest)} source image assets")
if __name__=="__main__":
    try: main()
    except Exception as e: print("Refresh failed:",e,file=sys.stderr); sys.exit(1)
