'use strict';
const $=id=>document.getElementById(id);
const ext=(label,url,className='')=>{const a=document.createElement('a');a.textContent=label;a.className=className;try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))throw Error();a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';}catch{a.href='https://jordaninnovation.ai/';}return a;};
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;};
const stored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const saved=new Set(stored('jo-saved',[]));
let catalog=null,topic='',page=1,onlySaved=false;let ar=false,slide=0;const perPage=9;
function setTheme(theme){document.documentElement.dataset.theme=theme;$('theme').textContent=theme==='dark'?'☀':'☾';$('theme').setAttribute('aria-label',theme==='dark'?'Switch to light mode':'Switch to dark mode');save('jo-theme',theme);}
setTheme(stored('jo-theme','dark'));
$('theme').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
$('menu').addEventListener('click',()=>{let open=$('navigation').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(open));});
document.querySelectorAll('#navigation a').forEach(a=>a.addEventListener('click',()=>{$('navigation').classList.remove('open');$('menu').setAttribute('aria-expanded','false');}));
function updateNav(){const hash=location.hash.slice(1)||'home';document.querySelectorAll('[data-nav]').forEach(a=>{const active=a.dataset.nav===hash;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');})}window.addEventListener('hashchange',updateNav);updateNav();
function showSaved(){if(!onlySaved){topic="";$("period").value="";$("search").value="";renderFilters()}onlySaved=!onlySaved;$('saved').setAttribute('aria-pressed',String(onlySaved));$('saved').title=onlySaved?'Show all stories':'Show saved stories';page=1;location.hash='news';$('news').scrollIntoView();renderNews();}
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
  const path=new URL(item.url).pathname;const target=path==='/day'?'day':path==='/finance'?'finance':'overview';const a=el('a','textlink',item.join_url?'Event overview →':item.url.includes('#sahra')?'About the series →':'View program →');a.href='/library/'+target+'.html'+(item.url.includes('#sahra')?'#sahra':'');card.append(a);if(item.join_url)card.append(ext('Official updates ↗',item.join_url,'textlink'));root.append(card);
 });
}
function renderFilters(){
 const root=$('filters');root.replaceChildren();
 const categories=['',...new Set(stories().map(v=>v.category))]; categories.forEach(c=>{let b=el('button','filter',c||(ar?'كل المواضيع':'All topics'));b.type='button';b.classList.toggle('selected',topic===c);b.setAttribute('aria-pressed',String(topic===c));b.onclick=()=>{topic=c;page=1;renderFilters();renderNews()};root.append(b);});
}
function renderNews(){
 if(!catalog)return;
 const q=$('search').value.trim().toLowerCase(),period=$('period').value,order=$('sort').value;
 let items=stories().filter(x=>(!onlySaved||saved.has(x.url))&&(!topic||x.category===topic)&&(!period||x.period===period)&&(!q||[x.title,x.category,x.publisher,x.period,x.description].join(' ').toLowerCase().includes(q)));
 items.sort((a,b)=>order==='title'?a.title.localeCompare(b.title):order==='oldest'?sortDate(a).localeCompare(sortDate(b)):sortDate(b).localeCompare(sortDate(a)));
 $('news-title').textContent=onlySaved?(ar?'المحفوظات':'Saved stories'):(ar?'آخر الأخبار':'Latest stories');
 const pages=Math.max(1,Math.ceil(items.length/perPage));page=Math.min(page,pages);
 $('results-count').textContent=items.length+' '+(onlySaved?'saved ':'')+(items.length===1?'story':'stories')+(items.length?' · Showing '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,items.length):'');
 if(ar)$('results-count').textContent=items.length+' نتيجة'+(items.length?' · '+((page-1)*perPage+1)+'–'+Math.min(page*perPage,items.length):'');
 $('clear').hidden=!q&&!period&&!topic&&!onlySaved&&order==='recent';
 const root=$('news-grid');root.replaceChildren();
 if(!items.length){root.append(el('div','empty',ar?'لا توجد نتائج. جرّب تغيير الفلاتر.':onlySaved?'No saved stories match these filters. Save stories using the heart button.':'No matching stories. Try another keyword or topic.'));}
 for(const item of items.slice((page-1)*perPage,page*perPage)){
  const card=el('article','news-card');
  if(item.image){const image=el('img','news-image');image.src=item.image;image.alt='';image.loading='lazy';image.decoding='async';image.onerror=()=>image.remove();const imageLink=ext('',item.url,'news-image-link');imageLink.setAttribute('aria-label','Read '+item.title);imageLink.append(image);card.append(imageLink);}
  const top=el('div','card-top');const b=el('button','bookmark',saved.has(item.url)?'♥':'♡');b.type='button';b.setAttribute('aria-pressed',String(saved.has(item.url)));b.setAttribute('aria-label',(saved.has(item.url)?'Remove saved story: ':'Save story: ')+item.title);b.onclick=()=>{if(saved.has(item.url))saved.delete(item.url);else saved.add(item.url);save('jo-saved',[...saved]);savedCount();if(onlySaved)renderNews();else{b.textContent=saved.has(item.url)?'♥':'♡';b.setAttribute('aria-pressed',String(saved.has(item.url)));b.setAttribute('aria-label',(saved.has(item.url)?'Remove saved story: ':'Save story: ')+item.title);}};top.append(el('span','category',item.category),b);
  const title=el('h3');title.append(ext(item.title,item.url));const bottom=el('div','card-bottom');const meta=el('div');meta.append(el('span','publisher',item.publisher),el('span','',item.date?(ar?new Date(item.date+'T12:00:00Z').toLocaleDateString('ar-JO'):fmtDate(item.date)):item.period));const go=ext('↗',item.url);go.setAttribute('aria-label','Open original story: '+item.title);bottom.append(meta,go);card.append(top,title);if(item.description)card.append(el("p","news-description",item.description));card.append(bottom);root.append(card);
 }
 $('pagination').hidden=pages<=1;$('page-label').textContent=ar?'صفحة '+page+' من '+pages:'Page '+page+' of '+pages;$('previous').disabled=page<=1;$('next').disabled=page>=pages;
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
   const check=new Date(catalog.checked_at);
   $('updated').textContent='Checked '+new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Amman'}).format(check)+' · Amman time';
   renderFeature();setLanguage(false);renderEvents();renderMilestones();renderCommunity();
 }catch(e){$('events-grid').replaceChildren(el('p','empty error','Catalog could not load. Visit the original organizer for details.'));$('news-grid').replaceChildren(el('p','empty error','Catalog unavailable. Please retry shortly.'));$('updated').textContent='Catalog unavailable';$('results-count').textContent='';console.error(e);}
}

function stories(){return ar?catalog.news_ar:catalog.news}
function setLanguage(value){
 if(!catalog)return;
 ar=value;topic='';page=1;
 $('english').setAttribute('aria-pressed',!ar);$('arabic').setAttribute('aria-pressed',ar);
 $('news').lang=ar?'ar':'en';$('news').dir=ar?'rtl':'ltr';
 $('search').value='';$('search').placeholder=ar?'ابحث في الأخبار والشركات والمصادر':'Search stories, companies or publishers';
 $('period').replaceChildren(new Option(ar?'كل الأشهر':'All months',''));
 for(const name of new Set(stories().map(x=>x.period)))$('period').add(new Option(name,name));
 [...$('sort').options].forEach((o,i)=>o.textContent=(ar?['الأحدث','الأقدم','العنوان']:['Newest first','Oldest first','Title A–Z'])[i]);
 $('clear').textContent=ar?'مسح الفلاتر':'Clear filters';
 $('previous').textContent=ar?'السابق →':'← Previous';$('next').textContent=ar?'← التالي':'Next →';
 $('updated').textContent=new Intl.DateTimeFormat(ar?'ar-JO':'en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Amman'}).format(new Date(catalog.checked_at))+(ar?' · آخر فحص بتوقيت عمّان':' · Last checked in Amman');
 renderFilters();renderNews();
}
$('english').onclick=()=>setLanguage(false);$('arabic').onclick=()=>setLanguage(true);
function renderFeature(){
 const events=catalog.events;
 const entries=[
  [events.find(e=>e.url.endsWith('/finance')),'Financing the AI era','How Jordanian investors and founders are turning AI infrastructure into products people use.','finance'],
  [events.find(e=>e.url.endsWith('/day')),'Jordanian engineers building AI','Meet the researchers and founders who took the stage at House of AI in San Francisco.','day'],
  [events.find(e=>e.url.includes('#sahra')),'The Sahra Series','Meet the hosts bringing Jordanians together over dinner in New York.','overview']
 ].filter(x=>x[0]);
 if(!entries.length){$('home').hidden=true;return}
 slide=(slide+entries.length)%entries.length;
 const [event,title,description,target]=entries[slide];
 const bg=el('img','cover');bg.src=event.image||'/assets/amman.jpg';bg.alt='';bg.fetchPriority='high';
 const copy=el('div','lead'),actions=el('div','hero-actions');
 copy.append(el('div','eyeline',event.recordings?.length?'Featured talk':'Community'),el('h1','',title),el('p','',description));
 const program=el('a','button '+(event.recordings?.length?'secondary':'primary'),event.recordings?.length?'View program':'Explore the series →');
 program.href='/library/'+target+'.html'+(target==='overview'?'#sahra':'');
 if(event.recordings?.length)actions.append(ext('Watch on YouTube ↗',event.recordings[0].url,'button primary'));
 actions.append(program);copy.append(actions);
 $('feature').replaceChildren(bg,copy,el('span','venue-label',event.date_label+' 2026'));
 $('positions').replaceChildren(...entries.map(([e],i)=>{const btn=el('button');btn.setAttribute('aria-label',e.title);btn.setAttribute('aria-pressed',i===slide);btn.onclick=()=>{slide=i;renderFeature();$('positions').children[i].focus({preventScroll:true})};return btn}));
}
$('back').onclick=()=>{if(catalog){slide--;renderFeature()}};$('forward').onclick=()=>{if(catalog){slide++;renderFeature()}};
function closeNav(){$('navigation').classList.remove('open');$('menu').setAttribute('aria-expanded','false')}
document.addEventListener('click',e=>{if(!e.target.closest('#menu,#navigation'))closeNav()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav();if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='INPUT'){e.preventDefault();$('search').focus();$('news').scrollIntoView()}});
window.addEventListener('scroll',()=>{const active=[...document.querySelectorAll('main>section')].filter(s=>s.getBoundingClientRect().top<=180).pop();if(active)document.querySelectorAll('[data-nav]').forEach(a=>{const current=a.dataset.nav===active.id;a.classList.toggle('active',current);if(current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})},{passive:true});
boot();
