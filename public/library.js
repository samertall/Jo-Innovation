const themeBtn=document.getElementById('theme');
let theme='dark';try{theme=JSON.parse(localStorage.getItem('jo-theme'))||'dark'}catch{}
function choose(t){document.documentElement.dataset.theme=t;themeBtn.textContent=t==='dark'?'☀':'☾';themeBtn.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');try{localStorage.setItem('jo-theme',JSON.stringify(t))}catch{}}
choose(theme);themeBtn.onclick=()=>choose(document.documentElement.dataset.theme==='dark'?'light':'dark');
