const themeBtn=document.getElementById('theme');
let theme='dark';try{theme=JSON.parse(localStorage.getItem('jo-theme'))||'dark'}catch{}
function choose(t){document.documentElement.dataset.theme=t;themeBtn.textContent=t==='dark'?'☀':'☾';themeBtn.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');try{localStorage.setItem('jo-theme',JSON.stringify(t))}catch{}}
choose(theme);themeBtn.onclick=()=>choose(document.documentElement.dataset.theme==='dark'?'light':'dark');
const nav=document.querySelector('header nav'),menu=document.createElement('button');
menu.className='icon-button mobile';menu.textContent='☰';menu.setAttribute('aria-label','Navigation');menu.setAttribute('aria-expanded','false');
const actions=document.createElement('div');actions.className='header-actions';themeBtn.parentNode.append(actions);actions.append(themeBtn,menu);
function toggle(open){nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(e.target!==menu)toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)});
const article=document.querySelector('.source-article');
const headings=[...article.querySelectorAll('h2')].filter(x=>x.textContent.trim());
if(headings.length>1&&!article.querySelector('.library-grid')){
 const select=document.createElement('select');select.setAttribute('aria-label','Jump to section');
 select.add(new Option(document.dir==='rtl'?'انتقل إلى القسم':'Jump to section',''));
 headings.forEach((h,i)=>{if(!h.id)h.id='section-'+i;select.add(new Option(h.textContent,h.id))});
 select.onchange=()=>{if(select.value)location.hash=select.value};
 article.before(select);
}
