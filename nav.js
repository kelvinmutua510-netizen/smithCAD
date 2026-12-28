// One navigation bar for every page, plus small helpers
const $=id=>document.getElementById(id);
const PAGES=[['index.html','Home'],['services.html','Services'],['draw.html','Draw'],['watch.html','Watch'],['studio.html','Animate'],['making.html','Making a character'],['work.html','Work'],['about.html','About']];
{const here=location.pathname.split('/').pop()||'index.html',n=document.createElement('nav');n.className='top';
 n.innerHTML='<strong>smithasylumsekers CAD</strong>'+PAGES.map(([h,t])=>`<a href="${h}"${h===here?' aria-current="page"':''}>${t}</a>`).join('');
 document.body.prepend(n)}
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function download(name,data){const a=document.createElement('a');a.href=typeof data==='string'&&data.startsWith('data:')?data:URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=name;a.click()}
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(console.warn);
addEventListener('pointermove',e=>{const c=e.target.closest?.('a.card');if(!c)return;const r=c.getBoundingClientRect();
 c.style.setProperty('--rx',((e.clientX-r.left)/r.width-.5)*10);c.style.setProperty('--ry',(.5-(e.clientY-r.top)/r.height)*10)});
