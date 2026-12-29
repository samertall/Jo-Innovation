'use strict';
const $=id=>document.getElementById(id);
const ext=(label,url,className='')=>{const a=document.createElement('a');a.textContent=label;a.className=className;try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))throw Error();a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';}catch{a.href='https://jordaninnovation.ai/';}return a;};
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const stored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const saved=new Set(stored('jo-saved',[]));
let catalog=null,topic='',page=1,onlySaved=false;const perPage=15;
function setTheme(theme){document.documentElement.dataset.theme=theme;$('theme').textContent=theme==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',theme==='dark'?'Switch to light mode':'Switch to dark mode');save('jo-theme',theme);}
setTheme(stored('jo-theme','dark'));
$('theme').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
$('menu').addEventListener('click',()=>{let open=$('navigation').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open));});
document.querySelectorAll('#navigation a').forEach(a=>a.addEventListener('click',()=>{$('navigation').classList.remove('open');$('menu').setAttribute('aria-expanded','false');}));
function updateNav(){const hash=location.hash.slice(1)||'home';document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===hash;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');})}window.addEventListener('hashchange',updateNav);updateNav();
function showSaved(){onlySaved=!onlySaved;$('saved').setAttribute('aria-pressed',String(onlySaved));$('saved').title=onlySaved?'Show all stories':'Show saved stories';page=1;location.hash='news';renderNews();}
$('saved').addEventListener('click',showSaved);
function savedCount(){$('saved-count').textContent=saved.size;}
savedCount();
function fmtDate(s){if(!s)return 'Undated';const date=new Date(s+'T12:00:00Z');return Number.isNaN(date.valueOf())?s:new Intl.DateTimeFormat('en',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Amman'}).format(date);}
function sortDate(item){return item.date||/^[A-Z][a-z]+ \d{4}$/.test(item.period)&&new Date('1 '+item.period).toISOString().slice(0,10)||'';}
function renderEvents(){
 const root=$('events-grid');root.replaceChildren();
 catalog.events.forEach((item,i)=>{
  const card=el('article','event-card');
  if(item.image){let img=el('img','event-image');img.src=item.image;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();card.append(img);}
  card.append(el('p','event-status',item.status),el('h3','',item.title),el('p','event-date',item.date_label));
  if(item.recordings?.length||item.speakers?.length){const details=el('details');details.append(el('summary','','Recordings & speakers'));for(const [i,v] of (item.recordings||[]).entries()){details.append(ext(i===0?'Full evening on YouTube':v.title.replace('↗','').trim()+' ↗',v.url));}for(const s of item.speakers||[])details.append(ext(s.name+' ↗',s.url));card.append(details);}
  if(item.description)card.append(el('p','event-description',item.description));
  const path=new URL(item.url).pathname;const target=path==='/day'?'day':path==='/finance'?'finance':'overview';const a=el('a','textlink','View complete program →');a.href='/library/'+target+'.html'+(item.url.includes('#sahra')?'#sahra':'');card.append(a);if(item.join_url)card.append(ext('Official updates ↗',item.join_url,'textlink'));root.append(card);
 });
}
function renderFilters(){
 const root=$('filters');root.replaceChildren();
 const categories=['',...new Set(catalog.news.map(v=>v.category))]; categories.forEach(c=>{let b=el('button','filter',c||'All topics');b.type='button';b.classList.toggle('selected',topic===c);b.setAttribute('aria-pressed',String(topic===c));b.onclick=()=>{topic=c;page=1;renderFilters();renderNews()};root.append(b);});
}
function renderNews(){
 if(!catalog)return;
 const q=$('search').value.trim().toLowerCase(),period=$('period').value,order=$('sort').value;
 let items=catalog.news.filter(x=>(!onlySaved||saved.has(x.url))&&(!topic||x.category===topic)&&(!period||x.period===period)&&(!q||[x.title,x.category,x.publisher,x.period].join(' ').toLowerCase().includes(q)));
 items.sort((a,b)=>order==='title'?a.title.localeCompare(b.title):order==='oldest'?sortDate(a).localeCompare(sortDate(b)):sortDate(b).localeCompare(sortDate(a)));
 const pages=Math.max(1,Math.ceil(items.length/perPage));page=Math.min(page,pages);
 $('results-count').textContent=items.length+' '+(onlySaved?'saved ':'')+(items.length===1?'story':'stories')+(items.length?' · Showing '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,items.length):'');
 $('clear').hidden=!q&&!period&&!topic&&!onlySaved&&order==='recent';
 const root=$('news-grid');root.replaceChildren();
 if(!items.length){root.append(el('div','empty',onlySaved?'No saved stories match these filters. Save stories using the heart button.':'No matching stories. Try another keyword or topic.'));}
 for(const item of items.slice((page-1)*perPage,page*perPage)){
  const card=el('article','news-card');
  if(item.image){const image=el('img','news-image');image.src=item.image;image.alt='';image.loading='lazy';image.decoding='async';image.onerror=()=>image.remove();const imageLink=ext('',item.url,'news-image-link');imageLink.setAttribute('aria-label','Read '+item.title);imageLink.append(image);card.append(imageLink);}
  const top=el('div','card-top');const b=el('button','bookmark',saved.has(item.url)?'♥':'♡');b.type='button';b.setAttribute('aria-pressed',String(saved.has(item.url)));b.setAttribute('aria-label',(saved.has(item.url)?'Remove saved story: ':'Save story: ')+item.title);b.onclick=()=>{if(saved.has(item.url))saved.delete(item.url);else saved.add(item.url);save('jo-saved',[...saved]);savedCount();if(onlySaved)renderNews();else{b.textContent=saved.has(item.url)?'♥':'♡';b.setAttribute('aria-pressed',String(saved.has(item.url)));b.setAttribute('aria-label',(saved.has(item.url)?'Remove saved story: ':'Save story: ')+item.title);}};top.append(el('span','category',item.category),b);
  const title=el('h3');title.append(ext(item.title,item.url));const bottom=el('div','card-bottom');const meta=el('div');meta.append(el('span','publisher',item.publisher),el('span','',item.date?fmtDate(item.date):item.period));const go=ext('↗',item.url);go.setAttribute('aria-label','Open original story: '+item.title);bottom.append(meta,go);card.append(top,title);if(item.description)card.append(el("p","news-description",item.description));card.append(bottom);root.append(card);
 }
 $('pagination').hidden=pages<=1;$('page-label').textContent='Page '+page+' of '+pages;$('previous').disabled=page<=1;$('next').disabled=page>=pages;
}
function pageTo(n){page=n;renderNews();$('news').scrollIntoView({behavior:'smooth'});}
$('previous').onclick=()=>pageTo(page-1);$('next').onclick=()=>pageTo(page+1);
for(const id of ['search','period','sort'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=1;renderNews()});
$('clear').onclick=()=>{$('search').value='';$('period').value='';$('sort').value='recent';onlySaved=false;$('saved').setAttribute('aria-pressed','false');topic='';page=1;renderFilters();renderNews();};
function renderMilestones(){const root=$('milestones-grid');root.replaceChildren();catalog.highlights.forEach((item)=>{let card=el('article','milestone');card.append(el('span','label','2026 MILESTONE'),el('h3','',item.title));if(item.description)card.append(el('p','news-description',item.description));if(item.links.length){const a=item.links[0];card.append(ext(a.title,a.url));}else card.append(ext('Original retrospective ↗',item.source));root.append(card);});}
function renderCommunity(){const root=$('community-links');root.replaceChildren();catalog.community.forEach(x=>root.append(ext(x.title+'  ↗',x.url)));}
async function boot(){
 try{
   const res=await fetch('/catalog.json',{cache:'no-cache'});if(!res.ok)throw Error('Catalog unavailable.');catalog=await res.json();if(!Array.isArray(catalog.news)||!catalog.news.length)throw Error('Empty catalog.');
   $('news-count').textContent=catalog.news.length;$('event-count').textContent=catalog.events.length;$('highlight-count').textContent=catalog.highlights.length;
   const check=new Date(catalog.checked_at);$('sync-date').textContent=new Intl.DateTimeFormat('en',{month:'short',day:'numeric',timeZone:'Asia/Amman'}).format(check);
   const hours=(Date.now()-check.getTime())/3600000;$('source-status').textContent=hours>48?'Snapshot may be stale':'Source snapshot available';$('source-status').classList.toggle('ready',hours<=48);$('source-status').title='Last checked '+new Intl.DateTimeFormat('en',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Amman'}).format(check)+' Jordan time';
   const periods=[...new Set(catalog.news.map(x=>x.period))];for(const name of periods){const o=el('option','',name);o.value=name;$('period').append(o);}
   renderEvents();renderFilters();renderNews();renderMilestones();renderCommunity();
 }catch(e){$('events-grid').replaceChildren(el('p','empty error','Catalog could not load. Visit the original organizer for details.'));$('news-grid').replaceChildren(el('p','empty error','Catalog unavailable. Please retry shortly.'));$('source-status').textContent='Catalog unavailable';$('results-count').textContent='';console.error(e);}
}
boot();
