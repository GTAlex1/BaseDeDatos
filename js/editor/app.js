const $=q=>document.querySelector(q),X='http://www.w3.org/2000/svg',KEY='ddb-v1',W=250;
let S={level:'verify',tab:'er',sel:null,er:{ents:[],rels:[],links:[],notes:[]},rel:{tabs:[],arrows:[]},exc:[]};
try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.er&&j.rel)S=Object.assign(S,j)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function el(t,a,p,tx){const e=document.createElementNS(X,t);for(const k in a)e.setAttribute(k,a[k]);if(tx!=null)e.textContent=tx;if(p)p.appendChild(e);return e}
const LV=[['practice','Práctica'],['verify','Verificar'],['hints','Pistas'],['auto','Automático']],TB=[['er','Entidad-relación'],['rel','Relacional'],['norm','Normalización']];
const AT=[['attr','Atributo simple'],['multi','Multivalor']];
const AK=[['key','Clave primaria'],['alt','Clave alternativa'],...AT];
const canvasNotes=()=>S.tab==='rel'?(S.rel.notes||[]):S.er.notes;
const find=(k,id)=>k=='ent'?S.er.ents.find(n=>n.id==id):k=='rel'?S.er.rels.find(n=>n.id==id):k=='note'?canvasNotes().find(n=>n.id==id):S.rel.tabs.find(n=>n.id==id);
function addNote(x,y,attached=null){
 const area=S.tab==='rel'?S.rel:S.er;
 ask('Texto de la nota','',text=>{(area.notes??=[]).push({id:uid(),x,y,text,t:attached});draw()});
}
const spot=n=>({x:Math.round(VB.x+$('#cw').clientWidth/2/VB.k+((n*47)%200)-100),y:Math.round(VB.y+$('#cw').clientHeight/2/VB.k+((n*61)%160)-100)});
function ask(t,v,cb,limit){const d=$('#dlg');d.innerHTML='<div class="box"><p class="lbl" id="at"></p><input id="ai"><div class="row"><button class="btn" id="c">Cancelar</button><button class="btn pri" id="o">Aceptar</button></div></div>';d.style.display='flex';$('#at').textContent=t;const i=$('#ai');if(limit)i.maxLength=limit;i.value=v;i.focus();i.select();const ok=()=>{const x=i.value.trim();if(limit&&x.length>limit){i.setCustomValidity('Usa como máximo '+limit+' caracteres.');i.reportValidity();i.setCustomValidity('');return}d.style.display='none';if(x)cb(x)};$('#o').onclick=ok;$('#c').onclick=()=>d.style.display='none';i.onkeydown=e=>{if(e.key=='Enter')ok();if(e.key=='Escape')d.style.display='none'}}
const askNombre=(label,value,save)=>ask(label,value,save,48);
function textoAjustado(attrs,parent,value,width,suffix=''){
 const text=el('text',attrs,parent,value+suffix);
 if(text.getComputedTextLength()<=width)return text;
 const chars=Array.from(String(value));
 let min=0,max=chars.length;
 while(min<max){
  const mid=Math.ceil((min+max)/2);
  text.textContent=chars.slice(0,mid).join('')+'…'+suffix;
  if(text.getComputedTextLength()<=width)min=mid;
  else max=mid-1;
 }
 text.textContent=chars.slice(0,min).join('')+'…'+suffix;
 el('title',{},text,value+suffix);
 return text;
}
function menu(x,y,it,title=''){
 const m=$('#menu'),screens=[];
 const place=()=>{
  const edge=6,b=m.getBoundingClientRect();
  m.style.left=Math.max(edge,Math.min(x,innerWidth-b.width-edge))+'px';
  m.style.top=Math.max(edge,Math.min(y,innerHeight-b.height-edge))+'px';
 };
 const focusButton=b=>{if(b){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest'})}};
 const render=(items,label,active=0,back=false)=>{
  m.replaceChildren();
  const heading=document.createElement('div');heading.className='ctx-title';heading.textContent=label;
  if(label)m.appendChild(heading);
  const buttons=[];
  const row=(text,action,{icon='',detail='',danger=false,selected=false,sub=false}={})=>{
   const b=document.createElement('button');b.type='button';
   if(danger)b.classList.add('dg');
   if(selected){b.classList.add('ctx-selected');b.setAttribute('aria-current','true')}
   const sign=document.createElement('span');sign.className='ctx-icon';sign.textContent=selected?'✓':icon;sign.setAttribute('aria-hidden','true');
   const body=document.createElement('span');body.className='ctx-label';body.textContent=text;
   if(detail){const hint=document.createElement('small');hint.textContent=detail;body.appendChild(hint)}
   b.append(sign,body);
   if(sub){const arrow=document.createElement('span');arrow.className='ctx-chevron';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');b.appendChild(arrow)}
   b.onclick=action;m.appendChild(b);buttons.push(b);
  };
  if(back)row('Volver',()=>backward(),{icon:'‹'});
  let dangerSeen=false;
  items.forEach(item=>{
   if(item.heading){const section=document.createElement('div');section.className='ctx-section';section.textContent=item.heading;m.appendChild(section);return}
   const [label,action,danger]=item,labelPlain=label.replace(/^✓ /,''),selected=labelPlain!==label;
   if(danger&&!dangerSeen){const line=document.createElement('div');line.className='ctx-divider';line.setAttribute('role','separator');m.appendChild(line);dangerSeen=true}
   const sub=Array.isArray(action),i=buttons.length;
   row(labelPlain,sub?()=>{screens.push({items,label:heading.textContent,active:i,back});render(action,labelPlain,0,true)}:
     ()=>{closeMenu();action()}, {danger,selected,sub,icon:item[3]?.icon,detail:item[3]?.detail});
  });
  m.style.display='block';m.scrollTop=0;place();
  focusButton(buttons[active]);
  m.onkeydown=e=>{
   const i=buttons.indexOf(document.activeElement);
   if(e.key==='Escape'||e.key==='ArrowLeft'&&back){e.preventDefault();e.stopPropagation();backward()}
   else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&buttons.length){
    e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
    focusButton(buttons[n]);
   }else if(e.key==='ArrowRight'&&i>=0&&buttons[i].querySelector('.ctx-chevron')){e.preventDefault();buttons[i].click()}
  };
 };
 const backward=()=>{const parent=screens.pop();if(parent)render(parent.items,parent.label,parent.active,parent.back);else closeMenu()};
 render(it,title);
}
const closeMenu=()=>{$('#menu').style.display='none'};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu'))closeMenu()},true);
addEventListener('resize',closeMenu);
const baseAttributeType=k=>k==='opt'?'attr':k==='multi-opt'?'multi':k;
const isOptionalAttribute=k=>k==='opt'||k==='multi-opt';
function askAttribute(k,value,optional,apply){
 if(k!=='attr'&&k!=='multi')return askNombre('Nombre del atributo',value,n=>apply(n,k));
 let check;
 askNombre('Nombre del atributo',value,n=>apply(n,check.checked?(k==='multi'?'multi-opt':'opt'):k));
 check=document.createElement('input');check.type='checkbox';check.id='attr-optional';check.checked=optional;
 check.style.cssText='width:18px;height:18px;margin:0;accent-color:var(--ac)';
 const label=document.createElement('label');
 label.style.cssText='display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px';
 const caption=document.createElement('span');caption.id='attr-optional-label';caption.textContent='Opcional';
 const hint=document.createElement('span');hint.className='mu';hint.id='attr-cardinality';
 check.setAttribute('aria-labelledby',caption.id);check.setAttribute('aria-describedby',hint.id);
 const update=()=>{hint.textContent=k==='multi'?(check.checked?'(0,n) · 0 o más valores':'(1,n) · 1 o más valores'):(check.checked?'(0,1) · 0 o 1 valor':'(1,1) · 1 valor')};
 check.onchange=update;update();
 check.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();$('#o').click()}
  else if(e.key==='Escape'){e.preventDefault();$('#c').click()}
 };
 label.append(check,caption,hint);$('#dlg .row').before(label);
}
function attributeChoices(types,apply,current){
 const choices=[],groups=[
  ['Claves',['key','alt','part']],['Atributos',['attr','multi']],['Cálculo',['der']]
 ],range={attr:'Un solo valor',multi:'Varios valores'};
 for(const [heading,kinds] of groups){
  const list=types.filter(([k])=>kinds.includes(k));
  if(!list.length)continue;
  choices.push({heading},...list.map(([k,label])=>[(k===current?'✓ ':'')+label,()=>apply(k),false,{detail:range[k]}]));
 }
 return choices;
}
function changeAttributeType(a,types){
 const k=baseAttributeType(a.k),optional=isOptionalAttribute(a.k),label=types.find(([key])=>key===k)?.[1];
 const apply=(n,code)=>{a.n=n;a.k=code;draw()};
 return ['Cambiar tipo',attributeChoices(types,type=>{
  if(type==='attr'||type==='multi')askAttribute(type,a.n,optional,apply);
  else apply(a.n,type);
 },k),false,{icon:'≡',detail:label&&label+(optional?' · Opcional':'')}];
}
function addAttribute(owner,types){
 return ['Añadir atributo',attributeChoices(types,k=>askAttribute(k,'',false,(n,code)=>{(owner.attrs??=[]).push({n,k:code});draw()})),false,{icon:'+'}];
}
function wrap(s,n){const o=[];let l='';s.split(/\s+/).forEach(w=>{if((l+' '+w).trim().length>n){o.push(l);l=w}else l=(l+' '+w).trim()});o.push(l);return o}
const marcaAtributo=k=>k==='opt'?' (0,1)':k==='multi-opt'?' (0,n)':k==='multi'?' (1,n)':'';
const esMultivalor=k=>k==='multi'||k==='multi-opt';
function circ(g,cx,cy,k,r){r=r||8;if(k=='key')return el('circle',{cx,cy,r,class:'fl'},g);el('circle',{cx,cy,r:esMultivalor(k)?r+1:r,class:'sh'},g);if(k=='alt')el('path',{d:`M${cx} ${cy-r}A${r} ${r} 0 0 0 ${cx} ${cy+r}z`,class:'fl'},g);if(esMultivalor(k))el('circle',{cx,cy,r:r-2.5,class:'ln'},g)}
function drawER(g){const E=S.er,by={};E.ents.concat(E.rels).forEach(n=>by[n.id]=n);
 E.links.forEach(l=>{const a=by[l.e],b=by[l.r];if(a&&b)el('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,'data-k':'card','data-id':l.id,class:'ln er-association'},g)});
 E.notes.forEach(n=>{const t=by[n.t];if(t)el('line',{x1:n.x+95,y1:n.y+20,x2:t.x,y2:t.y,class:'ln','stroke-dasharray':'4 3'},g)});
 E.ents.forEach(n=>{const q=el('g',{'data-k':'ent','data-id':n.id,class:'nd'+(S.sel==n.id?' sel':'')},g);
  n.attrs.forEach((a,i,A)=>{const o=i-(A.length-1)/2,cx=n.x+o*38,cy=n.y+66,w=el('g',{'data-k':'attr','data-id':n.id,'data-i':i,class:'hit'},g);
   el('path',{d:`M${n.x+o*24} ${n.y+24}L${cx} ${cy-8}`,class:'ln'},w);circ(w,cx,cy,a.k);
   textoAjustado({transform:`translate(${cx+4} ${cy+(esMultivalor(a.k)?20:18)}) rotate(-45)`,'text-anchor':'end',class:a.k=='key'?'u':''},w,a.n,140,marcaAtributo(a.k))});
  el('rect',{x:n.x-60,y:n.y-24,width:120,height:48,class:'sh'},q);textoAjustado({x:n.x,y:n.y+5,'text-anchor':'middle',class:'b'},q,n.name,106)});
 E.rels.forEach(n=>{const q=el('g',{'data-k':'rel','data-id':n.id,class:'nd'+(S.sel==n.id?' sel':'')},g);
  el('polygon',{points:`${n.x},${n.y-34} ${n.x+58},${n.y} ${n.x},${n.y+34} ${n.x-58},${n.y}`,class:'sh'},q);textoAjustado({x:n.x,y:n.y+5,'text-anchor':'middle'},q,n.name,76)});
 E.links.forEach(l=>{const a=by[l.e],b=by[l.r];if(!a||!b)return;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,t=Math.min(86,d/2-20);
  const c=el('g',{'data-k':'card','data-id':l.id,class:'hit',transform:`translate(${a.x+dx/d*t} ${a.y+dy/d*t})`},g);
  el('rect',{x:-17,y:-12,width:34,height:24,rx:12,class:'cd'+(l.c?'':' ph')},c);el('text',{class:'ct','text-anchor':'middle',y:5},c,l.c||'?')});
 E.notes.forEach(n=>drawNote(g,n));
 if(!E.ents.length&&!E.rels.length)el('text',{x:40,y:60},g,'Empieza con «Entidad» en la barra. Clic derecho sobre un elemento para añadir atributos o asociarlo.')}
function drawNote(g,n){
 const ls=wrap(n.text,26),q=el('g',{'data-k':'note','data-id':n.id,class:'nd'},g);
 el('rect',{x:n.x,y:n.y,width:190,height:ls.length*16+16,rx:4,class:'nt'},q);
 ls.forEach((s,i)=>el('text',{x:n.x+10,y:n.y+22+i*16,class:'nl'},q,s));
}
// Deja dos distintivos por línea y comparte la altura con los extremos de las flechas.
const KEY_COLS=2,BADGE_STEP_Y=20;
const rowHeight=r=>26+BADGE_STEP_Y*(Math.max(1,Math.ceil((r?.k?.length||0)/KEY_COLS))-1);
const rowsHeight=rows=>rows.reduce((h,r)=>h+rowHeight(r),0);
const tableHeight=t=>52+rowsHeight(t.rows)+26;
const rowY=(t,i)=>t.y+52+rowsHeight(t.rows.slice(0,i))+rowHeight(t.rows[i])/2,tab=id=>S.rel.tabs.find(t=>t.id==id);
function sym(g,x,y,d,k,c){const p=k=='one'?`M${x+d*9} ${y-7}v14M${x+d*14} ${y-7}v14`:`M${x+d*14} ${y}L${x} ${y-7}M${x+d*14} ${y}L${x} ${y+7}`;el('path',{d:p,fill:'none',stroke:c,'stroke-width':1.8},g)}
function relArrowGeometry(a){
 const f=tab(a.f[0]),t=tab(a.t[0]);if(!f||!t)return null;
 const sy=rowY(f,a.f[1]),ey=rowY(t,a.t[1]);
 let sd=1,ed=-1;
 if(f===t){
  const sx=f.x+W,pad=50,right=sx+pad,r=9;
  if(sy===ey){
   // La misma fila sale por la derecha y vuelve por la izquierda: los símbolos no se pisan.
   const ex=f.x,left=ex-pad,by=f.y+tableHeight(f)+34;
   const d=`M${sx} ${sy}H${right-r}Q${right} ${sy} ${right} ${sy+r}V${by-r}Q${right} ${by} ${right-r} ${by}H${left+r}Q${left} ${by} ${left} ${by-r}V${ey+r}Q${left} ${ey} ${left+r} ${ey}H${ex}`;
   return {f,t,sd,ed,sx,ex,sy,ey,d,mx:f.x+W/2,my:by};
  }
  const dir=Math.sign(ey-sy),ex=sx;ed=1;
  const d=`M${sx} ${sy}H${right-r}Q${right} ${sy} ${right} ${sy+dir*r}V${ey-dir*r}Q${right} ${ey} ${right-r} ${ey}H${ex}`;
  return {f,t,sd,ed,sx,ex,sy,ey,d,mx:right,my:(sy+ey)/2};
 }
 if(t.x+W+30<=f.x){sd=-1;ed=1}else if(f.x+W+30>t.x){ed=1}
 const sx=sd>0?f.x+W:f.x,ex=ed>0?t.x+W:t.x;
 const mx=sd!==ed?(sx+ex)/2:Math.max(sx,ex)+34;
 return {f,t,sd,ed,sx,ex,sy,ey,mx,my:(sy+ey)/2,d:`M${sx} ${sy}H${mx}V${ey}H${ex}`};
}
function drawREL(g){const R=S.rel;
 R.arrows.forEach(a=>{
  const o=relArrowGeometry(a);if(!o)return;
  const {sd,ed,sx,ex,sy,ey,d,mx,my}=o,q=el('g',{'data-k':'arrow','data-id':a.id,class:'hit'},g),c='var(--ac)';
  el('path',{d,fill:'none',stroke:'transparent','stroke-width':14},q);el('path',{d,class:'ar'+(a.ty?'':' ph')},q);el('circle',{cx:sx,cy:sy,r:3.5,class:'fl'},q);
  if(a.ty){sym(q,ex,ey,ed,a.ty=='NM'?'many':'one',c);sym(q,sx,sy,sd,a.ty=='11'?'one':'many',c)}
  else{el('path',{d:`M${ex} ${ey}l${-ed*9} -5v10z`,fill:c},q);const p=el('g',{transform:`translate(${mx} ${my})`},q);el('rect',{x:-17,y:-12,width:34,height:24,rx:12,class:'cd ph'},p);el('text',{class:'ct','text-anchor':'middle',y:5},p,'?')}
 });
 (R.notes||[]).forEach(n=>{
  const t=tab(n.t);
  if(t)el('line',{x1:n.x+95,y1:n.y+20,x2:t.x+W/2,y2:t.y+15,class:'ln','stroke-dasharray':'4 3'},g);
 });
 R.tabs.forEach(t=>{let y=t.y+52;const H=tableHeight(t),q=el('g',{},g);el('rect',{x:t.x,y:t.y,width:W,height:H,rx:6,class:'tb'},q);
  const h=el('g',{'data-k':'tbl','data-id':t.id,class:'hit nd'+(S.sel==t.id?' sel':'')},q);el('rect',{x:t.x,y:t.y,width:W,height:30,rx:6,class:'th'},h);textoAjustado({x:t.x+12,y:t.y+20,class:'b'},h,t.name,W-24);
  const column={name:12,type:98,key:188};
  el('rect',{x:t.x+1,y:t.y+30,width:W-2,height:22,fill:'var(--bg)'},q);[['Campo',column.name],['Tipo',column.type],['Clave',column.key]].forEach(([s,o])=>el('text',{x:t.x+o,y:t.y+45,class:'cn'},q,s));
  t.rows.forEach((r,i)=>{
   const height=rowHeight(r),cy=y+height/2,a={'data-id':t.id,'data-i':i,class:'hit'};
   el('rect',Object.assign({x:t.x+1,y,width:W-2,height,fill:'transparent'},a,{'data-k':'ncell',class:'hit kbd-row'}),q);
   textoAjustado(Object.assign({x:t.x+column.name,y:cy+4,'data-k':'ncell'},a,{class:'hit'+(r.k.includes('PK')?' u':'')}),q,r.n,column.type-column.name-7);
   textoAjustado(Object.assign({x:t.x+column.type,y:cy+4,'data-k':'tcell',fill:'var(--mu)'},a),q,r.t,column.key-column.type-6);
   const kc=el('g',Object.assign({'data-k':'kcell'},a),q);
   const badges=r.k.length?r.k:['+'];
   badges.forEach((k,j)=>{
    const x=t.x+column.key+28*(j%KEY_COLS),top=y+5+BADGE_STEP_Y*Math.floor(j/KEY_COLS);
    const rect=el('rect',{x,y:top,width:26,height:16,rx:4,class:'ky'+(k==='PK'?'':' f')},kc);
    if(k==='+')rect.setAttribute('stroke-dasharray','3 2');
    const label=el('text',{x:x+13,y:top+12,'text-anchor':'middle',class:'kt'},kc,k);
    if(label.getComputedTextLength()>22){label.setAttribute('textLength',22);label.setAttribute('lengthAdjust','spacingAndGlyphs')}
   });
   if(r.k.includes('FK')){
    const handle=el('g',{'data-k':'fkh','data-id':t.id,'data-i':i,class:'fk-handle'},q);
    el('rect',{x:t.x+W-5,y:cy-11,width:22,height:22,fill:'transparent'},handle);
    el('circle',{cx:t.x+W,cy,r:6,class:'fl'},handle);
   }
   y+=height;
  });
  el('text',{x:t.x+12,y:y+17,fill:'var(--ac)','data-k':'addrow','data-id':t.id,class:'hit'},q,'+ campo')});
 (R.notes||[]).forEach(n=>drawNote(g,n));
}
function drawNorm(g){['Normalización: próximamente.','Aquí irán las dependencias funcionales, las claves candidatas y las formas normales.'].forEach((s,i)=>el('text',{x:40,y:60+i*24},g,s))}
function draw(r){const g=$('#cv');g.innerHTML='';({er:drawER,rel:drawREL,norm:drawNorm})[S.tab](g);
 $('#tabs').innerHTML=TB.map(([k,n])=>`<button data-a="tab" data-v="${k}" class="${S.tab==k?'on':''}">${n}</button>`).join('');
 $('#lv').innerHTML=LV.map(([k,n])=>`<button data-a="lv" data-v="${k}" class="${S.level==k?'on':''}">${n}</button>`).join('');
 $('#bar').innerHTML='<button class="btn" data-a="undo">Deshacer</button><button class="btn" data-a="redo">Rehacer</button>'+(S.tab=='er'?'<button class="btn" data-a="ent">+ Entidad</button><button class="btn" data-a="rel">+ Relación</button><button class="btn" data-a="note">+ Nota</button>':S.tab=='rel'?'<button class="btn" data-a="tbl">+ Tabla</button><button class="btn" data-a="note">+ Nota</button>':'')+(S.level=='auto'&&S.tab!='norm'?'<button class="btn pri" data-a="gen">Generar relacional desde el ER</button>':'')+'<span class="mu">'+(S.tab=='rel'?'Arrastra desde el punto de la FK y suelta en la fila PK. F2: renombrar · Supr: eliminar.':S.tab=='er'?'Clic derecho para más opciones. F2: renombrar · Supr: eliminar.':'')+'</span>';
 paintSelection();side();save();if(!r&&!D)snap()}
function checks(){const o=[],E=S.er,R=S.rel;
 if(S.tab=='er'){E.ents.forEach(e=>{const k=e.attrs.some(a=>a.k=='key');o.push([k,e.name+(k?': tiene clave primaria':': falta la clave primaria'),'Añade un atributo de tipo clave primaria (círculo negro).'])});
  E.rels.forEach(r=>{const n=E.links.filter(l=>l.r==r.id).length;o.push([n>=2,r.name+(n>=2?': asociada a '+n+' entidades':': necesita al menos dos entidades'),'Clic derecho en una entidad y elige «Asociar con».'])});
  E.links.forEach(l=>{const e=E.ents.find(x=>x.id==l.e),r=E.rels.find(x=>x.id==l.r);if(e&&r&&!l.c)o.push([false,e.name+'–'+r.name+': falta la cardinalidad','Pulsa el signo ? y elige 1, N o M.'])})}
 else if(S.tab=='rel'){R.tabs.forEach(t=>{const k=t.rows.some(r=>r.k.includes('PK'));o.push([k,t.name+(k?': tiene PK':': falta la clave primaria'),'Marca un campo como PK en la columna Clave.']);
   t.rows.forEach((r,i)=>{if(r.k.includes('FK')&&!R.arrows.some(a=>a.f[0]==t.id&&a.f[1]==i))o.push([false,t.name+'.'+r.n+': FK sin flecha','Arrastra desde el punto de la FK hasta su PK.'])})});
  R.arrows.forEach(a=>{if(!a.ty)o.push([false,'Hay una flecha sin tipo','Clic derecho en la flecha y elige 1:1, 1:N o N:M.'])})}
 return o}
function excepcionRepetida(excepciones,nueva){
 const normalizar=texto=>String(texto??'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('es');
 const texto=normalizar(nueva.text);
 return excepciones.some(anterior=>{
  const mismoElemento=Object.hasOwn(anterior,'elementId')
   ? anterior.elementId===nueva.elementId
   : normalizar(anterior.tag)===normalizar(nueva.tag);
  return mismoElemento&&normalizar(anterior.text)===texto;
 });
}
function selName(){const n=find('ent',S.sel)||find('rel',S.sel)||find('tbl',S.sel);return n?n.name:'General'}
function side(){let h='<p class="lbl" style="margin:0">Verificación</p>';
 if(S.level=='practice')h+='<p class="mu">Modo práctica: el lienzo no valida nada. Tú haces todo.</p>';
 else{const c=checks();if(!c.length&&S.tab!='norm')h+='<p class="mu">Aún no hay nada que comprobar.</p>';c.forEach(([ok,m,hi])=>{h+=`<span class="fb ${ok?'ok':'wn'}"><b>${esc(m)}</b>${!ok&&(S.level=='hints'||S.level=='auto')?'<i>Pista: '+esc(hi)+'</i>':''}</span>`})}
 h+='<div style="flex:1"></div><div style="border-top:1px solid var(--ln);padding-top:12px;display:flex;flex-direction:column;gap:8px"><div class="lbl" style="margin:0">Excepciones ('+S.exc.length+')</div>';
 S.exc.forEach((x,i)=>{h+=`<div class="ex"><span><span class="tag">${esc(x.tag)}</span>${esc(x.text)}</span><button class="x" data-a="xd" data-v="${i}" aria-label="Quitar excepción">×</button></div>`});
 $('#side').innerHTML=h+'<button class="btn" data-a="xa">Añadir excepción</button></div>'}
let D=null,J=false,LP=0,H=[],HI=-1,VB={x:0,y:0,k:1};
function snap(){const s=JSON.stringify({er:S.er,rel:S.rel,exc:S.exc});if(H[HI]===s)return;H=H.slice(0,HI+1);H.push(s);if(H.length>80)H.shift();HI=H.length-1}
function hist(d){const i=HI+d;if(i<0||i>=H.length)return;HI=i;const j=JSON.parse(H[i]);S.er=j.er;S.rel=j.rel;S.exc=j.exc;S.sel=null;draw(true)}
const pt=e=>{const r=$('#cv').getBoundingClientRect();return[VB.x+(e.clientX-r.left)/VB.k,VB.y+(e.clientY-r.top)/VB.k]};
const cv=$('#cv');
let picked=null,duplicateMenu=null;
const pickKind=k=>['tcell','kcell','fkh'].includes(k)?'ncell':k;
function lookupPick(k,id,i){
 if(S.tab==='er'){
  if(k==='attr'||k==='rattr')return find(k==='attr'?'ent':'rel',id)?.attrs?.[i];
  if(k==='card')return S.er.links.find(l=>l.id==id);
  if(['ent','rel','note'].includes(k))return find(k,id);
 }
 if(S.tab==='rel'){
  if(k==='ncell')return tab(id)?.rows[i];
  if(k==='arrow')return S.rel.arrows.find(a=>a.id==id);
  if(k==='tbl'||k==='note')return find(k,id);
 }
}
function pickedElement(t){
 return picked&&lookupPick(picked.k,picked.id,picked.i)===picked.value&&
  pickKind(t.dataset.k)===picked.k&&t.dataset.id===picked.id&&
  (!['attr','rattr','ncell'].includes(picked.k)||+t.dataset.i===picked.i);
}
function paintSelection(){
 if(picked&&lookupPick(picked.k,picked.id,picked.i)!==picked.value)picked=null;
 cv.querySelectorAll('[data-k]').forEach(t=>t.classList.toggle('kbd-picked',!!pickedElement(t)));
}
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('#menu'))return;
 const t=e.button===0&&cv.contains(e.target)?e.target.closest('[data-k]'):null;
 if(t){const k=pickKind(t.dataset.k),id=t.dataset.id,i=+t.dataset.i,value=lookupPick(k,id,i);
  picked=value?{k,id,i,value}:null;
  if(picked&&!['ent','rel','tbl','note'].includes(k)){S.sel=null;cv.querySelectorAll('.sel').forEach(t=>t.classList.remove('sel'));side()}
 }else picked=null;
 paintSelection();
},true);
document.addEventListener('keydown',e=>{
 if(!['F2','Delete'].includes(e.key)||e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!picked||D)return;
 if(e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false])')||$('#dlg').style.display==='flex')return;
 if(lookupPick(picked.k,picked.id,picked.i)!==picked.value){picked=null;paintSelection();return}
 const bounds=cv.getBoundingClientRect();
 const visible=[...cv.querySelectorAll('.kbd-picked')].some(t=>{const b=t.getBoundingClientRect();return b.right>Math.max(0,bounds.left)&&b.left<Math.min(innerWidth,bounds.right)&&b.bottom>Math.max(0,bounds.top)&&b.top<Math.min(innerHeight,bounds.bottom)});
 if(!visible)return;
 const {k,id,i}=picked,action=e.key==='F2'?renameElement:deleteElement;
 if(e.key==='F2'&&!['ent','rel','attr','rattr','note','tbl','ncell'].includes(k))return;
 e.preventDefault();closeMenu();action(k,id,i);
});
function fkDrop(e,d){
 const x=e.clientX,y=e.clientY,hit=document.elementFromPoint(x,y);
 if(!hit||!cv.contains(hit))return null;
 const row=hit.closest('[data-i]'),other=hit.closest('[data-k]');
 const valid=(id,i)=>{
  const t=tab(id);
  return t?.rows[i]?.k.includes('PK')&&!(id===d.tid&&i===d.ri)&&
   !S.rel.arrows.some(a=>a.f[0]===d.tid&&a.f[1]===d.ri&&a.t[0]===id&&a.t[1]===i);
 };
 // Una fila concreta gana siempre. Una que no sea PK no atrae a otra por accidente.
 if(row){const id=row.dataset.id,i=+row.dataset.i;return valid(id,i)?{id,i}:null}
 if(other&&other.dataset.k!=='arrow')return null;
 const touch=e.pointerType==='touch',side=touch?35:25,end=touch?12:8;
 let best=null,dist=Infinity;
 for(const r of cv.querySelectorAll('.kbd-row')){
  const id=r.dataset.id,i=+r.dataset.i;
  if(!valid(id,i))continue;
  const b=r.getBoundingClientRect(),dx=Math.max(b.left-x,x-b.right,0),dy=Math.max(b.top-y,y-b.bottom,0);
  const score=Math.hypot(dx,dy*2);
  if(dx<=side&&dy<=end&&score<dist){best={id,i};dist=score}
 }
 return best;
}
function fkPreview(e,d){
 const target=fkDrop(e,d),f=tab(d.tid);
 if(!f)return;
 if(!d.line?.isConnected)d.line=el('line',{x1:f.x+W,y1:rowY(f,d.ri),class:'ar ph fk-preview','pointer-events':'none'},cv);
 d.highlight?.classList.remove('fk-target');d.highlight=null;
 const [x,y]=pt(e),t=target&&tab(target.id);
 if(t){
  d.highlight=[...cv.querySelectorAll('.kbd-row')].find(r=>r.dataset.id===target.id&&+r.dataset.i===target.i);
  d.highlight?.classList.add('fk-target');
 }
 d.line.setAttribute('x2',t?(x<t.x+W/2?t.x:t.x+W):x);
 d.line.setAttribute('y2',t?rowY(t,target.i):y);
}
function clearFkPreview(d){d.line?.remove();d.highlight?.classList.remove('fk-target')}

cv.addEventListener('pointerdown',e=>{if(e.button||D?.m==='fk')return;const t=e.target.closest('[data-k]');if(!t){if(S.sel){S.sel=null;draw()}return}
 const k=t.dataset.k,id=t.dataset.id;clearTimeout(LP);
 if(k=='fkh'){D={m:'fk',tid:id,ri:+t.dataset.i,sx:e.clientX,sy:e.clientY,pointer:e.pointerId,moved:0};cv.setPointerCapture(e.pointerId);return}
 if(e.pointerType!='mouse')LP=setTimeout(()=>{D=null;ctx(t,e.clientX,e.clientY)},550);
 if(['ent','rel','note','tbl'].includes(k)){const n=find(k,id);D={m:'mv',n,sx:e.clientX,sy:e.clientY,ox:n.x,oy:n.y,moved:0};S.sel=id;cv.setPointerCapture(e.pointerId);draw()}});
cv.addEventListener('pointermove',e=>{if(!D||D.m==='fk'&&D.pointer!==e.pointerId)return;D.moved=Math.max(D.moved,Math.hypot(e.clientX-D.sx,e.clientY-D.sy));if(D.moved>6)clearTimeout(LP);
 if(D.m=='mv'){D.n.x=D.ox+(e.clientX-D.sx)/VB.k;D.n.y=D.oy+(e.clientY-D.sy)/VB.k;draw()}
 else if(D.moved>4)fkPreview(e,D)});
cv.addEventListener('pointerup',e=>{clearTimeout(LP);if(!D||D.m==='fk'&&D.pointer!==e.pointerId)return;const d=D;D=null;J=d.moved>(d.m==='fk'?4:5);setTimeout(()=>J=false,0);
 if(d.m==='fk'){
  const target=J?fkDrop(e,d):null;clearFkPreview(d);
  if(target)S.rel.arrows.push({id:uid(),f:[d.tid,d.ri],t:[target.id,target.i],ty:null});
 }
 draw();
});
function cancelFk(e){if(D?.m==='fk'&&D.pointer===e.pointerId){clearFkPreview(D);D=null}}
cv.addEventListener('pointercancel',cancelFk);
cv.addEventListener('lostpointercapture',cancelFk);
cv.addEventListener('click',e=>{if(J)return;const t=e.target.closest('[data-k]');if(!t)return;const k=t.dataset.k,id=t.dataset.id,i=+t.dataset.i;
 if(k=='card'){const l=S.er.links.find(x=>x.id==id),o=[null,'1','N','M'];l.c=o[(o.indexOf(l.c)+1)%4];draw()}
 else if(k=='tcell'){const r=tab(id).rows[i];ask('Tipo de dato',r.t,v=>{r.t=v;draw()})}
 else if(k=='kcell')ctx(t,e.clientX,e.clientY);else if(k=='arrow')ctx(t,e.clientX,e.clientY);
 else if(k=='addrow'){tab(id).rows.push({n:'campo',t:'VARCHAR(50)',k:[]});draw()}});
function renameElement(k,id,i){
 const n=lookupPick(k,id,i);if(!n)return;
 if(k==='note')ask('Texto de la nota',n.text,v=>{n.text=v;draw()});
 else if(k==='attr'||k==='rattr'||k==='ncell')askNombre(k==='ncell'?'Nombre del campo':'Nombre del atributo',n.n,v=>{n.n=v;draw()});
 else if(['ent','rel','tbl'].includes(k))askNombre('Nombre',n.name,v=>{n.name=v;draw()});
}
function deleteElement(k,id,i){
 if(!lookupPick(k,id,i))return;
 const E=S.er,R=S.rel;
 if(k==='ent'||k==='rel'){
  if(k==='ent')E.ents=E.ents.filter(a=>a.id!=id);else E.rels=E.rels.filter(a=>a.id!=id);
  E.links=E.links.filter(l=>l[k==='ent'?'e':'r']!=id);E.notes=E.notes.filter(a=>a.t!=id);
 }else if(k==='attr'||k==='rattr')find(k==='attr'?'ent':'rel',id).attrs.splice(i,1);
 else if(k==='note'){const area=S.tab==='rel'?R:E;area.notes=canvasNotes().filter(a=>a.id!=id)}
 else if(k==='card')E.links=E.links.filter(a=>a.id!=id);
 else if(k==='tbl'){R.tabs=R.tabs.filter(a=>a.id!=id);R.arrows=R.arrows.filter(a=>a.f[0]!=id&&a.t[0]!=id);for(const n of R.notes||[])if(n.t==id)n.t=null}
 else if(k==='ncell'){
  const tb=tab(id);tb.rows.splice(i,1);
  if(tb.uniqueGroups)tb.uniqueGroups=tb.uniqueGroups.filter(g=>!g.includes(i)).map(g=>g.map(j=>j>i?j-1:j));
  R.arrows=R.arrows.filter(a=>!((a.f[0]==id&&a.f[1]==i)||(a.t[0]==id&&a.t[1]==i))).map(a=>{[a.f,a.t].forEach(p=>{if(p[0]==id&&p[1]>i)p[1]--});return a});
 }else if(k==='arrow')R.arrows=R.arrows.filter(a=>a.id!=id);
 picked=null;if(S.sel==id)S.sel=null;draw();
}
cv.addEventListener('dblclick',e=>{const t=(document.elementFromPoint(e.clientX,e.clientY)||e.target).closest('[data-k]');if(!t||!['ent','rel','tbl','attr','rattr','ncell','note'].includes(t.dataset.k))return;
 renameElement(t.dataset.k,t.dataset.id,+t.dataset.i)});
// Usa las coordenadas del diagrama, no las del cursor ni las de la pantalla.
function associationTargets(origin,targets,preferLeft){
 return targets.map(node=>{
  const dx=node.x-origin.x,dy=node.y-origin.y;
  // Un 8 % de ventaja en horizontal desempata sin adelantar a entidades lejanas.
  return {node,score:Math.hypot(dx,dy)*(preferLeft&&dx<0 ? .92 : 1),dx,dy};
 }).sort((a,b)=>a.score-b.score||a.dx-b.dx||a.dy-b.dy).map(entry=>entry.node);
}
function readingOrder(items,point){
 const positions=items.map((item,index)=>{const {x,y}=point(item);return {item,index,x,y}});
 const span=k=>positions.reduce(([lo,hi],p)=>[Math.min(lo,p[k]),Math.max(hi,p[k])],[Infinity,-Infinity]);
 const [x0,x1]=span('x'),[y0,y1]=span('y'),horizontal=x1-x0>=y1-y0;
 const [main,cross]=horizontal?['x','y']:['y','x'];
 return positions.sort((a,b)=>a[main]-b[main]||a[cross]-b[cross]||a.index-b.index).map(p=>p.item);
}
let relationCardinalityMenu=null;
cv.addEventListener('contextmenu',e=>{e.preventDefault();const t=e.target.closest('[data-k]');if(t)ctx(t,e.clientX,e.clientY)});
function ctx(t,x,y){const k=t.dataset.k,id=t.dataset.id,i=+t.dataset.i,E=S.er,R=S.rel,it=[],del=(label='Eliminar')=>it.push([label,()=>deleteElement(pickKind(k),id,i),1]);let title='';
 const rn=()=>it.push(['Renombrar',()=>renameElement(pickKind(k),id,i),false,{icon:'✎'}]);
 const nt=tg=>it.push(['Añadir nota',()=>{
  const p=find(tg.k,tg.id);
  if(p)addNote(p.x+(tg.k==='tbl'?W+40:90),p.y+(tg.k==='ent'?150:60),tg.id);
 },false,{icon:'▤'}]);
 if(k=='ent'||k=='rel'){
  const n=find(k,id),isEntity=k==='ent',special=isEntity?'weak':'ident';
  title=(isEntity?'Entidad · ':'Relación · ')+n.name;
  it.push(addAttribute(n,isEntity?AK:AT));
  const links=associationTargets(n,isEntity?E.rels:E.ents,!isEntity).flatMap(target=>{
   const e=isEntity?id:target.id,r=isEntity?target.id:id,count=E.links.filter(l=>l.e===e&&l.r===r).length;
   if(count>=2)return[];
   return [[target.name,()=>{E.links.push({id:uid(),e,r,c:null});draw()},false,{detail:count?'Segunda asociación · reflexiva':undefined}]];
  });
  if(links.length)it.push(['Asociar con',links,false,{icon:'↔'}]);
  const cardinalities=!isEntity&&relationCardinalityMenu?.(n);
  if(cardinalities?.length)it.push(['Cardinalidades',cardinalities,false,{icon:'↔'}]);
  rn(n);nt({k,id});
  const flag=isEntity?'Entidad débil':'Relación identificadora';
  it.push([(n[special]?'✓ ':'')+flag,()=>{n[special]=!n[special];draw()},false,{icon:'◇',detail:n[special]?'Activada · pulsa para quitarla':undefined}]);
  del();
 }
 else if(k=='attr'||k=='rattr'){
  const owner=find(k==='attr'?'ent':'rel',id),a=owner?.attrs?.[i];if(!a)return;
  title='Atributo · '+a.n;
  it.push(changeAttributeType(a,k==='attr'?AK:AT));rn();del();
 }
 else if(k=='note'){it.push(['Editar texto',()=>renameElement(k,id,i)]);del()}
 else if(k=='card'){const l=E.links.find(a=>a.id==id);['1','N','M'].forEach(c=>it.push([(l.c==c?'✓ ':'')+'Cardinalidad '+c,()=>{l.c=c;draw()}]));it.push(['Sin elegir',()=>{l.c=null;draw()}]);del('Eliminar asociación')}
 else if(k=='tbl'){rn();nt({k,id});del()}
 else if(k=='ncell'||k=='tcell'||k=='kcell'){const tb=tab(id),r=tb.rows[i];if(k=='kcell')[['PK','Clave primaria'],['FK','Clave foránea'],['UQ','Clave alternativa'],...(!r.k.includes('PK')?[['NULL','Atributo opcional'],['NN','Atributo obligatorio']]:[])].forEach(([c,nm])=>it.push([(r.k.includes(c)?'✓ ':'')+nm+' ('+c+')',()=>{r.k=r.k.includes(c)?r.k.filter(z=>z!=c):r.k.filter(z=>!((c==='PK'||c==='NN')&&z==='NULL'||c==='NULL'&&z==='NN')).concat(c);draw()}]));
  del('Eliminar campo')}
 else if(k=='arrow'){const a=R.arrows.find(z=>z.id==id);[['11','1:1 · uno a uno'],['1N','1:N · uno a muchos'],['NM','N:M · muchos a muchos']].forEach(([c,nm])=>it.push([(a.ty==c?'✓ ':'')+nm,()=>{a.ty=c;draw()}]));del('Eliminar flecha')}

 const dupe=duplicateMenu?.(pickKind(k),id,i);
 if(dupe){const danger=it.findIndex(item=>item[2]);it.splice(danger<0?it.length:danger,0,dupe)}
 if(it.length)menu(x,y,it,title)}
// La implementación se carga desde generar.js.
function gen(){}
function sql(){
 const id=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\W+/g,'_').toLowerCase();
 const tables=S.rel.tabs,groups=new Map();
 for(const arrow of S.rel.arrows){
  const from=tab(arrow.f[0]),to=tab(arrow.t[0]);
  if(!from?.rows[arrow.f[1]]||!to?.rows[arrow.t[1]])continue;
  const key=arrow.fkGroup?JSON.stringify([arrow.fkGroup,from.id,to.id]):arrow;
  if(!groups.has(key))groups.set(key,{from,to,arrows:[]});
  groups.get(key).arrows.push(arrow);
 }
 const unique=new Map(),foreign=[];
 for(const {from,to,arrows} of groups.values()){
  const source=arrows.map(a=>id(from.rows[a.f[1]].n)).join(', ');
  const target=arrows.map(a=>id(to.rows[a.t[1]].n)).join(', ');
  if(arrows.every(a=>a.ty==='11')){
   if(!unique.has(from.id))unique.set(from.id,new Set());
   unique.get(from.id).add(source);
  }
  foreign.push('ALTER TABLE '+id(from.name)+' ADD FOREIGN KEY ('+source+') REFERENCES '+id(to.name)+' ('+target+');');
 }
 const create=tables.map(t=>{
  const pk=t.rows.filter(r=>r.k.includes('PK')).map(r=>id(r.n));
  const lines=t.rows.map(r=>'  '+id(r.n)+' '+r.t+
   (r.k.includes('NN')?' NOT NULL':r.k.includes('NULL')&&!r.k.includes('PK')?' NULL':'')+
   (r.k.includes('UQ')?' UNIQUE':''));
  if(pk.length)lines.push('  PRIMARY KEY ('+pk.join(', ')+')');
  const keys=new Set(unique.get(t.id)||[]);
  for(const group of t.uniqueGroups||[]){
   if(Array.isArray(group)&&group.length&&group.every(i=>Number.isInteger(i)&&t.rows[i]))keys.add(group.map(i=>id(t.rows[i].n)).join(', '));
  }
  for(const fields of keys){
   if(fields!==pk.join(', ')&&!t.rows.some(r=>id(r.n)===fields&&r.k.includes('UQ')))lines.push('  UNIQUE ('+fields+')');
  }
  return 'CREATE TABLE '+id(t.name)+' (\n'+lines.join(',\n')+'\n);';
 });
 return create.concat(foreign).join('\n\n')||'-- Aún no hay tablas en el esquema relacional.';
}
function io(){const d=$('#dlg');d.innerHTML='<div class="box"><p class="lbl">Importar / exportar (JSON)</p><textarea id="ta" spellcheck="false"></textarea><input type="file" id="fi" accept=".json,application/json"><div class="row"><button class="btn" id="cp">Copiar</button><button class="btn" id="js">JSON</button><button class="btn" id="sq">SQL</button><button class="btn pri" id="ap">Importar</button><button class="btn" id="cl">Cerrar</button></div><p class="mu" id="ms"></p></div>';d.style.display='flex';
 const ta=$('#ta');ta.value=JSON.stringify({v:1,level:S.level,er:S.er,rel:S.rel,exc:S.exc},null,1);$('#cl').onclick=()=>d.style.display='none';$('#sq').onclick=()=>{ta.value=sql();$('#ms').textContent='SQL generado desde el esquema relacional.'};$('#js').onclick=()=>{ta.value=JSON.stringify({v:1,level:S.level,er:S.er,rel:S.rel,exc:S.exc},null,1);$('#ms').textContent=''};
 $('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(ta.value);$('#ms').textContent='Copiado.'}catch(e){ta.select();$('#ms').textContent='Selecciona y copia manualmente.'}};
 $('#fi').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>ta.value=r.result;r.readAsText(f)};
 $('#ap').onclick=()=>{try{const j=JSON.parse(ta.value),E=j.er,R=j.rel;if(!E||!R||!Array.isArray(E.ents)||!Array.isArray(E.rels)||!Array.isArray(E.links)||!Array.isArray(R.tabs)||!Array.isArray(R.arrows))throw 0;E.notes=Array.isArray(E.notes)?E.notes:[];S.er=E;S.rel=R;S.exc=Array.isArray(j.exc)?j.exc:[];S.sel=null;d.style.display='none';draw()}catch(e){$('#ms').textContent='El archivo no tiene el formato esperado.'}}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;const a=t.dataset.a,v=t.dataset.v,c=spot(S.er.ents.length+S.er.rels.length+S.rel.tabs.length+canvasNotes().length);
 if(a=='tab'){S.tab=v;S.sel=null;picked=null;draw()}else if(a=='lv'){S.level=v;draw()}
 else if(a=='ent')askNombre('Nombre de la entidad','Entidad',n=>{S.er.ents.push({id:uid(),x:c.x,y:c.y,name:n,attrs:[]});draw()});
 else if(a=='rel')askNombre('Nombre de la relación','Relación',n=>{S.er.rels.push({id:uid(),x:c.x,y:c.y,name:n});draw()});
 else if(a=='note'&&S.tab!=='norm')addNote(c.x,c.y,S.sel&&(S.tab==='rel'?tab(S.sel):find('ent',S.sel)||find('rel',S.sel))?S.sel:null);
 else if(a=='tbl')askNombre('Nombre de la tabla','TABLA',n=>{S.rel.tabs.push({id:uid(),x:c.x-100,y:c.y-60,name:n,rows:[{n:'id',t:'INT',k:['PK']}]});draw()});
 else if(a=='gen'){if(S.rel.tabs.length)ask('Ya hay tablas. Escribe «sí» para reemplazarlas','',x=>{if(/^s[ií]/i.test(x))gen()});else gen()}
 else if(a=='undo')hist(-1);else if(a=='redo')hist(1);else if(a=='io')io();else if(a=='xd'){S.exc.splice(+v,1);draw()}
 else if(a=='xa'){
  const tag=selName(),elementId=S.sel??null;
  ask('Excepción (se asocia a: '+tag+')','',text=>{
   if(excepcionRepetida(S.exc,{tag,elementId,text})){
    alert('Esta excepción ya existe para '+tag+'.');
    return;
   }
   S.exc.push({tag,elementId,text});draw();
  });
 }});
document.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&(k=='z'||k=='y')){e.preventDefault();hist(k=='y'||e.shiftKey?1:-1)}});
draw();
