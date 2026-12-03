/* Carga el diagrama pedido en la URL, arranca el editor (app.js) y lo guarda solo. */
(async()=>{
 const q=s=>document.querySelector(s),params=new URLSearchParams(location.search),id=params.get('id');
 if(!id){location.replace('index.html');return}
 await DB.ready;
 let doc=null;try{doc=await DB.get(id)}catch(e){}
 const d=doc&&doc.data;
 if(!doc||!d||!d.er||!d.rel){document.body.innerHTML='<p class="mu" style="padding:24px">No se encontró este diagrama o no tienes acceso. <a href="index.html">Volver a mis diagramas</a></p>';return}
 q('#ttl').value=doc.title;document.title=doc.title+' · DiagramaDB';
 // La vista es una preferencia local por diagrama, no parte del JSON ni del guardado en la nube.
 const key='ddb-view-v1:'+encodeURIComponent(id)+':',tabs=['er','rel','norm'];
 const read=k=>{try{return localStorage.getItem(key+k)}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(key+k,v)}catch{/* Se puede usar el editor aunque el navegador no guarde la vista. */}};
 const previous=read('tab'),initialTab=tabs.includes(previous)?previous:'er';
 const readCamera=tab=>{
  try{
   const v=JSON.parse(read(tab));
   if(v&&[v.x,v.y,v.k].every(Number.isFinite)&&v.k>=.2&&v.k<=3)return {x:v.x,y:v.y,k:v.k};
  }catch{/* Ignora una preferencia inválida de versiones anteriores. */}
  return null;
 };
 window.DDBView={
  readCamera,
  saveCamera:(tab,{x,y,k})=>{if(tab==='er'||tab==='rel')write(tab,JSON.stringify({x,y,k}))},
  saveTab:tab=>{if(tabs.includes(tab))write('tab',tab)}
 };
 const fitNew=params.get('fit')==='1'&&!previous&&!readCamera('er');
 /* app.js arranca leyendo esta copia de trabajo */
 localStorage.setItem('ddb-v1',JSON.stringify({level:d.level||'verify',tab:initialTab,sel:null,er:d.er,rel:d.rel,exc:d.exc||[],norm:d.norm}));
 const cur=()=>JSON.stringify({level:S.level,er:S.er,rel:S.rel,exc:S.exc,norm:S.norm}),st=t=>{q('#st').textContent=t},ok=()=>st(DB.isLocal(id)?'Guardado en este navegador':'Guardado en la nube');
 let last='',busy=false;
 async function flush(){
  if(typeof S==='undefined')return;
  while(busy)await new Promise(r=>setTimeout(r,50));
  const c=cur();if(c===last)return;
  busy=true;st('Guardando…');
  try{await DB.save(id,q('#ttl').value.trim()||'Sin título',Object.assign({v:1},JSON.parse(c)));last=c;ok()}catch(e){st('No se pudo guardar')}
  busy=false}
 q('#ttl').onchange=async()=>{const t=q('#ttl').value.trim()||'Sin título';q('#ttl').value=t;document.title=t+' · DiagramaDB';st('Guardando…');try{await DB.rename(id,t);ok()}catch(e){st('No se pudo guardar')}};
 q('#bk').onclick=async e=>{e.preventDefault();await flush();location.href='index.html'};
 addEventListener('pagehide',flush);
 /* ?v= cambia cada minuto: así el navegador no se queda con una versión vieja de los scripts tras una actualización. Las rutas son relativas a editor.html */
 const V=Math.floor(Date.now()/60000),add=src=>new Promise(r=>{const e=document.createElement('script');e.src=src+'?v='+V;e.onload=r;e.onerror=r;document.body.appendChild(e)});
 await add('js/editor/app.js');
 await add('js/normalizacion/normalizacion-core.js');
 await add('js/normalizacion/normalizacion.js');
 await add('js/editor/historial.js');
 await add('js/editor/exportar.js');
 await add('js/editor/exportar-imagen.js');
 await add('js/editor/generar.js');
 await add('js/editor/cardinalidad.js');
 await add('js/editor/reflexiva.js');
 await add('js/editor/erext.js');
 await add('js/editor/lienzo.js');
 await add('js/editor/zoom.js');
 await add('js/editor/duplicar.js');
 if(fitNew&&S.tab==='er')q('[data-z=fit]')?.click();
 last=cur();ok();setInterval(flush,1200);
})();
