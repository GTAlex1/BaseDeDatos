/* Cardinalidades con mínimo y máximo (solo 1 o N): en el ER, (0,n) en cada línea entidad–relación y el tipo (1:1, 1:N, N:M) sobre el rombo; en el relacional, cada extremo de la flecha tiene su propio (mín,máx) con símbolos de pata de gallo. En modo Práctica no hay nada automático: el tipo de la relación sale como ? y se elige a mano, y al fijar un extremo de una flecha el otro no se rellena. También coloca las tablas generadas bajo la barra flotante. */
(()=>{
 const mx=c=>c=='M'?'N':c,prac=()=>/^pr/i.test(S.level||'');
 const extremo=c=>String(mx(c)||'?').toLowerCase();
 const lab=l=>l.c||l.mn?'('+(l.mn||'?')+','+extremo(l.c)+')':'?';
 const kind=(E,r)=>{const L=E.links.filter(l=>l.r==r.id);if(L.length!=2||L.some(l=>!l.c))return '';const a=L[0].c=='1',b=L[1].c=='1';return a&&b?'1:1':a||b?'1:N':'N:M'};
 const PR=[['0','1','como mucho uno'],['1','1','exactamente uno'],['0','N','cualquier número'],['1','N','al menos uno']];
 /* Relacional: extremos de cada flecha. Las flechas antiguas (solo con tipo) se interpretan como FK (0,N) → PK (1,1), 1:1 como (1,1)–(1,1) y N:M como (0,N)–(0,N) */
 const ends=a=>{if(a.fm&&a.fc&&a.tm&&a.tc)return{f:[a.fm,mx(a.fc)],t:[a.tm,mx(a.tc)]};if(!a.ty)return null;return a.ty=='11'?{f:['1','1'],t:['1','1']}:a.ty=='NM'?{f:['0','N'],t:['0','N']}:{f:['0','N'],t:['1','1']}};
 const raw=a=>ends(a)||{f:a.fm&&a.fc?[a.fm,mx(a.fc)]:null,t:a.tm&&a.tc?[a.tm,mx(a.tc)]:null};
 /* Zona del máximo: barra (1) o pata de gallo (N) junto a la tabla; más allá, el mínimo: barra (1) o círculo (0) */
 const endSym=(g,x,y,d,mn,c)=>{const P=k=>x+d*k;let p=c=='1'?`M${P(7)} ${y-7}v14`:`M${P(14)} ${y}L${x} ${y-7}M${P(14)} ${y}L${x} ${y+7}`;if(mn=='1')p+=`M${P(22)} ${y-7}v14`;
  el('path',{d:p,fill:'none',stroke:'var(--ac)','stroke-width':1.8},g);if(mn=='0')el('circle',{cx:P(23),cy:y,r:4.5,fill:'var(--bg)',stroke:'var(--ac)','stroke-width':1.8},g)};
 /* Se quita el puntito blanco del origen de la flecha; los símbolos de cada extremo se redibujan con (mín,máx) */
 const arrows=cv=>cv.querySelectorAll('[data-k=arrow]').forEach(q=>{q.querySelectorAll('circle').forEach(c=>c.remove());
  const a=S.rel.arrows.find(z=>z.id==q.dataset.id),o=a&&relArrowGeometry(a);if(!o)return;const e=raw(a);if(!e.f&&!e.t)return;
  q.querySelectorAll('path[stroke-width="1.8"]').forEach(p=>p.remove());
  if(e.f)endSym(q,o.sx,o.sy,o.sd,e.f[0],e.f[1]);if(e.t)endSym(q,o.ex,o.ey,o.ed,e.t[0],e.t[1])});
 /* Ofrecer ambos extremos siempre: no depende de la posición, el zoom ni el giro de la flecha. */
 function arrowMenu(t,x,y){
  const a=S.rel.arrows.find(z=>z.id==t.dataset.id),o=a&&relArrowGeometry(a);if(!o)return;
  const cur=raw(a),base=prac()?cur:{f:cur.f||['0','N'],t:cur.t||['1','1']};
  const label=pair=>pair?'('+pair[0]+','+extremo(pair[1])+')':'Sin elegir';
  const options=side=>PR.map(([mn,c,nm])=>[
   (cur[side]?.[0]===mn&&cur[side]?.[1]===c?'✓ ':'')+label([mn,c])+' · '+nm,
   ()=>{
    const f=side==='f'?[mn,c]:base.f,t=side==='t'?[mn,c]:base.t;
    [a.fm,a.fc]=f||[null,null];[a.tm,a.tc]=t||[null,null];
    a.ty=f&&t?(f[1]==='1'&&t[1]==='1'?'11':f[1]!=='1'&&t[1]!=='1'?'NM':'1N'):null;
    draw();
   }
  ]);
  const entry=(side,kind,table,index)=>[
   'Extremo '+kind+' · '+table.name,options(side),false,
   {detail:label(cur[side])+(table.rows[index]?' · '+table.rows[index].n:'')}
  ];
  const ordered=readingOrder([
   {item:entry('f','FK',o.f,a.f[1]),table:o.f,x:o.sx,y:o.sy},
   {item:entry('t','PK',o.t,a.t[1]),table:o.t,x:o.ex,y:o.ey}
  ],end=>o.f===o.t?end:end.table);
  menu(x,y,[...ordered.map(end=>end.item),['Eliminar flecha',()=>deleteElement('arrow',a.id),1]],'Cardinalidad de la flecha');
 }
 // La posición solo ordena el menú: nunca permuta los enlaces ni sus roles guardados.
 relationCardinalityMenu=r=>{
  const E=S.er,entities=new Map(E.ents.map(e=>[e.id,e])),participants=E.links
   .filter(l=>l.r===r.id&&entities.has(l.e)).map(l=>({l,e:entities.get(l.e)}));
  const counts=new Map();
  for(const {e} of participants)counts.set(e.id,(counts.get(e.id)||0)+1);
  const badges=new Map([...cv.querySelectorAll('g[data-k=card]')].map(g=>[g.dataset.id,g]));
  const ordered=readingOrder(participants,({l,e})=>{
   if(counts.get(e.id)===1)return e;
   const svgTransform=badges.get(l.id)?.transform.baseVal;
   const shift=svgTransform?.numberOfItems?svgTransform.getItem(0).matrix:null;
   return shift?{x:shift.e,y:shift.f}:e;
  });
  const roles=new Map();
  // Numeración estable para las dos participaciones sin rol de una reflexiva.
  const numbers=new Map(participants.map(({l,e})=>{
   const n=(roles.get(e.id)||0)+1;roles.set(e.id,n);return [l.id,n];
  }));
  return ordered.map(({l,e})=>[
   e.name+(l.rol?' · '+l.rol:counts.get(e.id)>1?' · Participación '+numbers.get(l.id):''),
   cardOptions(l),false,{detail:l.mn&&l.c?lab(l):'Sin elegir'}
  ]);
 };
 /* Tipo automático, salvo en Práctica; el menú también permite elegir cada participación. */
 function typeMenu(id,x,y){
  const r=S.er.rels.find(z=>z.id==id);if(!r)return;
  const it=[];
  if(prac()){
   it.push({heading:'Tipo de relación'},...[
    ['1:1','uno a uno'],['1:N','uno a muchos'],['N:M','muchos a muchos']
   ].map(([k,nm])=>[(r.k==k?'✓ ':'')+k+' · '+nm,()=>{r.k=k;draw()}]),
   ['Sin elegir',()=>{r.k=null;draw()}]);
  }
  const ends=relationCardinalityMenu(r);
  if(ends.length)it.push({heading:'Cardinalidades por entidad'},...ends);
  if(it.length)menu(x,y,it,'Cardinalidad · '+r.name);
 }
 const dr=draw;
 draw=function(x){dr(x);const E=S.er,cv=document.getElementById('cv');if(S.tab=='rel'){arrows(cv);return}if(S.tab!='er')return;const pr=prac();
  cv.querySelectorAll('g[data-k=card]').forEach(g=>{const l=E.links.find(z=>z.id==g.dataset.id);if(!l)return;const rc=g.querySelector('rect');rc.setAttribute('x',-27);rc.setAttribute('width',54);rc.classList.toggle('ph',!(l.c&&l.mn));g.querySelector('text').textContent=lab(l)});
  E.rels.forEach(r=>{const t=pr?(r.k||'?'):kind(E,r);if(!t)return;const n=el('text',{x:r.x,y:r.y-42,'text-anchor':'middle',class:'ct rtp','data-k':'er-type','data-id':r.id,style:'font-weight:700;cursor:pointer'},cv,t);if(pr&&!r.k)n.style.opacity='.6'})};
 function cardOptions(l){
  const it=PR.map(([mn,c,nm])=>[(l.mn==mn&&mx(l.c)==c?'✓ ':'')+'('+mn+','+extremo(c)+') · '+nm,()=>{l.mn=mn;l.c=c;draw()}]);
  it.push(['Rol: '+(l.rol||'sin nombre'),()=>ask('Rol de esta participación (por ejemplo, jefe)',l.rol||'',v=>{l.rol=v;draw()})]);if(l.rol)it.push(['Quitar rol',()=>{l.rol=null;draw()}]);
  it.push(['Sin elegir',()=>{l.mn=null;l.c=null;draw()}]);it.push(['Eliminar asociación',()=>deleteElement('card',l.id),1]);return it}
 function cardMenu(t,x,y){const l=S.er.links.find(z=>z.id==t.dataset.id);if(l)menu(x,y,cardOptions(l))}
 /* Un clic en la cardinalidad o en el tipo de la relación abre su menú (antes la cardinalidad giraba entre 1, N y M) */
 document.getElementById('cv').addEventListener('click',e=>{const q=e.target.closest('.rtp');if(q){e.stopImmediatePropagation();typeMenu(q.dataset.id,e.clientX,e.clientY);return}
  const t=e.target.closest('[data-k=card]');if(!t)return;e.stopImmediatePropagation();cardMenu(t,e.clientX,e.clientY)},true);
 const ctx0=ctx;ctx=function(t,x,y){if(t.dataset.k=='er-type')return typeMenu(t.dataset.id,x,y);if(t.dataset.k=='card')return cardMenu(t,x,y);if(t.dataset.k=='arrow')return arrowMenu(t,x,y);ctx0(t,x,y)};
 const ck=checks;checks=function(){const o=ck();if(S.tab=='er')S.er.links.forEach(l=>{const e=S.er.ents.find(x=>x.id==l.e),r=S.er.rels.find(x=>x.id==l.r);if(e&&r&&l.c&&!l.mn)o.push([false,e.name+'–'+r.name+': falta el mínimo','Pulsa la cardinalidad y elige (0,…) o (1,…).'])});return o};
 /* Las tablas generadas nacen en y=30, justo bajo la barra flotante: se bajan y el cambio cuenta como un solo paso del historial */
 const gen0=gen;gen=function(){const s0=H[HI];gen0();if(S.tab!='rel'||!S.rel.tabs.length)return;if(H[HI]!==s0&&H.length>1){H.pop();HI=H.length-1}S.rel.tabs.forEach(t=>{t.y+=80});draw()};
 draw();
})();
