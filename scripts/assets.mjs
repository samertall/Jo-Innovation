// Fetch only authorized source-hosted image assets, retaining existing local copies.
import fs from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve('public');
const manifest=JSON.parse(await fs.readFile(path.join(root,'media-manifest.json'),'utf8'));
await fs.mkdir(path.join(root,'media'),{recursive:true});
const entries=Object.entries(manifest);let copied=0,skipped=0,failed=[];
async function fetchOne([file,url]){
 if(!/^media\/[a-f0-9]{22}\.(jpg|jpeg|png|webp|gif|avif|svg)$/.test(file)||new URL(url).hostname!=='jordaninnovation.ai')throw Error('Invalid source asset');
 const out=path.join(root,file);
 try{const s=await fs.stat(out);if(s.size>0){skipped++;return;}}catch{}
 for(let i=0;i<3;i++){try{
   const r=await fetch(url,{headers:{'User-Agent':'JoInnovationDirectory/1.0 (+https://jo-innovation.samertall.com/)'},signal:AbortSignal.timeout(25000),redirect:'follow'});
   if(!r.ok||new URL(r.url).hostname!=='jordaninnovation.ai'||!r.headers.get('content-type')?.toLowerCase().startsWith('image/'))throw Error('HTTP '+r.status);
   const bytes=Buffer.from(await r.arrayBuffer());if(!bytes.length||bytes.length>15_000_000)throw Error('Unexpected asset size');
   await fs.writeFile(out+'.tmp',bytes);await fs.rename(out+'.tmp',out);copied++;return;
 }catch(e){if(i===2)failed.push(url+' '+e.message);else await new Promise(r=>setTimeout(r,700*(i+1)));}}
}
let cursor=0;await Promise.all(Array.from({length:4},async()=>{while(cursor<entries.length){const item=entries[cursor++];await fetchOne(item);await new Promise(r=>setTimeout(r,150));}}));
console.log({total:entries.length,copied,skipped,failed:failed.length});
if(failed.length){console.error(failed.join('\n'));process.exitCode=1}
