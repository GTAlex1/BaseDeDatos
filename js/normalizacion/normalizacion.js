/* Normalización: pantalla de trabajo. Usa NZ (normalizacion-core.js) y se engancha al editor de app.js. */
(()=>{
 const g=id=>document.getElementById(id),set=a=>'{'+a.join(', ')+'}',LB=['1FN','2FN','3FN','FNBC'];
 const EJ=[
  {label:'Préstamo de biblioteca',name:'PRESTAMO',attrs:'id_socio, ISBN, fecha, nombre_socio, titulo',fds:'id_socio -> nombre_socio\nISBN -> titulo'},
  {label:'Líneas de pedido',name:'LINEA_PEDIDO',attrs:'id_pedido, id_producto, cantidad, precio_acordado',fds:'id_pedido, id_producto -> cantidad, precio_acordado'},
  {label:'Alumnos y grupos',name:'ALUMNO_GRUPO',attrs:'id_alumno, id_grupo, aula',fds:'id_alumno -> id_grupo\nid_grupo -> aula'}
 ];
 const normFields=[['nn','name'],['na','attrs'],['nd0','fds'],['nk','keys'],['nfs','nfs'],['nd','dec'],['nc','cl']];
 S.norm=Object.assign({name:'R',attrs:'',fds:'',keys:'',nfs:'',dec:'',cl:''},S.norm||{});
 function parse(){const n=S.norm,U=[...new Set(NZ.sp(n.attrs))],known=new Set(U);
  const {F,invalid}=NZ.parseDependencies(n.fds);
  const bad=new Set(F.flat(2).filter(a=>!known.has(a)));
  const lines=invalid.slice(0,8).join(', ')+(invalid.length>8?' y '+(invalid.length-8)+' más':'');
  const depError=invalid.length?(invalid.length===1?'Línea ':'Líneas ')+lines+': escribe una dependencia con el formato A -> B.':
   U.length&&bad.size?'Atributos que no están en la relación: '+[...bad].join(', ')+'.':'';
  return{U,F,depError,err:depError||(!U.length?'Escribe los atributos de la relación.':'')}}
 const decOf=U=>S.norm.dec.split('\n').map(l=>{const m=l.match(/\(([^)]*)\)/);return NZ.sp(m?m[1]:l)}).filter(r=>r.length);
 const workerUrl=new URL('normalizacion-worker.js',document.currentScript.src);
 workerUrl.search=new URL(document.currentScript.src).search;
 const workKey=(message)=>JSON.stringify(message);
 let analysis=null,worker=null,debounce=null,deadline=null;
 const limited='El cálculo automático alcanzó su límite. Puedes seguir editando o usar la calculadora de cierre.';
 const unavailable='No se pudo iniciar el cálculo automático. La calculadora de cierre sigue disponible.';
 const working='Calculando en segundo plano…';
 function stopWork(){clearTimeout(debounce);clearTimeout(deadline);worker?.terminate();worker=null}
 const workMessage=({U,F},level)=>{
  const mode=level==='auto'?'auto':'verify';
  const D=mode==='verify'?decOf(U):[];
  return {U,F,D:D.length&&U.every(a=>D.some(r=>r.includes(a)))&&D.every(r=>r.every(a=>U.includes(a)))?D:[],mode};
 };
 function requestWork(message){
  const key=workKey(message);
  if(analysis?.key===key)return;
  stopWork();
  const current=analysis={key,done:false};
  const finish=error=>{
   if(analysis!==current)return;
   current.done=true;current.error=error;
   stopWork();renderAnalysis();
  };
  debounce=setTimeout(()=>{
   try{
    worker=new Worker(workerUrl);
    worker.onmessage=({data})=>{
     if(analysis!==current)return;
     Object.assign(current,data);
     if(data.done)finish(data.error);else renderAnalysis();
    };
    worker.onerror=()=>finish('worker');
    deadline=setTimeout(()=>finish('limit'),3200);
    worker.postMessage(message);
   }catch{finish('worker')}
  },160);
 }
 const messageFor=a=>a?.error==='worker'?unavailable:a?.error==='limit'?limited:working;
 const kk=ks=>ks.map(k=>[...k].sort().join(',')).sort().join('|');
 /* Verificación en el panel lateral (modos Verificar y Pistas) */
 function normChecks(){
  if(S.level=='practice'||S.level=='auto')return[];
  const{U,F,err}=parse();if(err)return[[false,err,'Revisa los atributos y las dependencias.']];
  const current=analysis?.key===workKey(workMessage({U,F},S.level))?analysis:null;
  const I=current?.info,n=S.norm,o=[];
  if(!I)return [[false,messageFor(current),'']];
  const uk=n.keys.split(/[;\n]/).map(NZ.sp).filter(k=>k.length);
  if(!uk.length)o.push([false,'Claves candidatas: pendientes','Calcula el cierre de los atributos que no aparecen a la derecha de ninguna dependencia.']);
  else{const ok=kk(uk)==kk(I.ks);o.push([ok,ok?'Claves candidatas: correctas':'Claves candidatas: no coinciden',uk.length<I.ks.length?'Hay más claves de las que has indicado.':uk.length>I.ks.length?'Has indicado alguna clave de más, o no es mínima.':'Comprueba que el cierre de cada clave cubre todos los atributos y que no sobra ninguno.'])}
  if(n.nfs==='')o.push([false,'Forma normal: pendiente','Mira si algún atributo no primo depende de una parte de la clave (2FN) o de otro atributo no primo (3FN).']);
  else{const v=+n.nfs,ok=v==I.nf;o.push([ok,ok?'Forma normal: correcta':'Forma normal: no es la correcta',v<I.nf?'Quizá has contado una violación que no lo es: revisa si el determinante es superclave o si el atributo es primo.':'Revisa las dependencias parciales y las transitivas.'])}
  const D=decOf(U);
  if(D.length){const cov=U.every(a=>D.some(r=>r.includes(a))),unk=D.some(r=>r.some(a=>!U.includes(a)));
   o.push([cov&&!unk,cov&&!unk?'Descomposición: cubre todos los atributos':'Descomposición: no cubre bien los atributos','Cada atributo debe aparecer en alguna relación y no puede haber atributos nuevos.']);
   if(cov&&!unk&&current.checks){const {ll,pp,mn}=current.checks;
    o.push([ll,ll?'Sin pérdida de información':'Pierde información (join con pérdida)','La intersección de dos relaciones debe ser clave de al menos una de ellas.']);
    o.push([pp,pp?'Conserva las dependencias':'No conserva todas las dependencias','Cada dependencia debería poder comprobarse dentro de una sola relación.']);
    o.push([mn>=2,'La peor relación está en '+LB[mn],'Busca en cada relación dependencias cuyo determinante no sea superclave.'])}
   else if(cov&&!unk)o.push([false,messageFor(current),''])}
  else o.push([false,'Descomposición: pendiente','Escribe una relación por línea, por ejemplo R1(A, B).']);
  return o}
 /* Solución explicada paso a paso (modo Automático) */
 const li=(l,a)=>esc(l.join(', '))+' → '+esc(a);
 function props(D,{ll,pp,mn,rows}){
  const t=(ok,s)=>`<span class="tg ${ok?'ok':'no'}">${ok?'Sí':'No'}</span> ${s}`;
  return`<ul>${D.map((r,i)=>`<li><b>R${i+1}</b>${esc('('+r.join(', ')+')')}, clave: ${esc(rows[i].keys.map(set).join(' o '))}</li>`).join('')}</ul><p>${t(ll,'Sin pérdida de información')} ${t(pp,'Conserva las dependencias')} ${t(mn>=2,'Todas en '+LB[mn]+' o mejor')}</p>`}
 function solution(U,data){const I=data.info,G=data.cover,np=U.filter(a=>!I.prime.has(a));
  const row=(nm,list,why)=>`<li><span class="tg ${list.length?'no':'ok'}">${list.length?'No cumple':'Cumple'}</span> <b>${nm}</b>${list.length?'<ul>'+list.map(([l,a])=>'<li>'+li(l,a)+': '+why(l,a)+'</li>').join('')+'</ul>':''}</li>`;
  let h=`<div class="nb"><h3>1. Cobertura mínima</h3><ul>${G.map(([l,r])=>'<li>'+li(l,r[0])+'</li>').join('')||'<li>No hay dependencias.</li>'}</ul><p class="mu">Se deja un solo atributo a la derecha, se quitan los atributos sobrantes del determinante y las dependencias que ya se deducen de las demás.</p></div>`;
  h+=`<div class="nb"><h3>2. Claves candidatas</h3><ul>${I.ks.map(k=>`<li><b>${esc(set(k))}</b>: su cierre es ${esc(set(U))}, todos los atributos, y no sobra ninguno.</li>`).join('')}</ul><p class="mu">Primos: ${esc(set(U.filter(a=>I.prime.has(a))))}. No primos: ${esc(set(np))}.</p></div>`;
  h+=`<div class="nb"><h3>3. Formas normales</h3><ul><li><span class="tg ok">Se asume</span> <b>1FN</b>: atributos atómicos.</li>${row('2FN',I.part,(l,a)=>esc(a)+' depende solo de una parte de la clave')}${row('3FN',I.tr,(l,a)=>esc(set(l))+' no es superclave y '+esc(a)+' no es primo')}${row('FNBC',I.bc,l=>esc(set(l))+' no es superclave')}</ul><p><b>La relación está en ${LB[I.nf]}.</b></p></div>`;
  const {d3,p3,db,pb}=data;
  if(d3)h+=`<div class="nb"><h3>4. Descomposición en 3FN (síntesis)</h3><p class="mu">Una relación por cada determinante de la cobertura mínima, y otra con una clave si ninguna la contiene.</p>${props(d3,p3)}</div>`;
  if(db)h+=`<div class="nb"><h3>5. Descomposición en FNBC</h3><p class="mu">Se parte la relación por cada dependencia cuyo determinante no es superclave.</p>${props(db,pb)}</div>`;
  return h}
 function cierre(){const{U,F,err}=parse(),r=g('ncr'),X=NZ.sp(S.norm.cl);
  if(err||!X.length){r.textContent='';return}
  if(X.some(a=>!U.includes(a))){r.textContent='Hay atributos que no están en la relación.';return}
  const{c,st}=NZ.csteps(X,NZ.sing(F));
  r.innerHTML=`<ul>${st.map(([l,a])=>'<li>'+esc(set(l))+' ⊆ cierre, añadimos '+esc(a.join(', '))+'</li>').join('')}</ul><p><b>${esc(set(X))}⁺ = ${esc(set(U.filter(a=>c.includes(a))))}</b>${c.length>=U.length?' (es superclave)':''}</p>`}
 let built=false;
 function build(o){
  o.innerHTML=`<div class="nw"><h2>Normalización</h2>
<div class="nb"><label>Nombre de la relación<input id="nn" maxlength="60"></label><label>Atributos (separados por comas)<input id="na" placeholder="A, B, C, D"></label>
<label>Dependencias funcionales (una por línea)<textarea id="nd0" spellcheck="false" placeholder="A, B -> C" aria-describedby="nfd-error"></textarea></label><p class="nfd-error" id="nfd-error" role="status" hidden></p><div class="nexamples"><label>Ejemplo de práctica<select id="nex">${EJ.map((e,i)=>`<option value="${i}">${e.label}</option>`).join('')}</select></label><button class="btn" id="nej">Cargar un ejemplo</button></div></div>
<div class="nb" id="nans"><h3>Tu respuesta</h3><label>Claves candidatas (separa con ; )<input id="nk" placeholder="A,B ; C"></label>
<label>Forma normal de la relación<select id="nfs"><option value="">Elige…</option>${LB.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></label>
<label>Descomposición (una relación por línea)<textarea id="nd" spellcheck="false" placeholder="R1(A, B)"></textarea></label></div>
<div class="nb" id="ncw"><h3>Calculadora de cierre</h3><label>Conjunto de atributos<input id="nc" placeholder="A, B"></label><div id="ncr"></div></div>
<div id="nr"></div></div>`;
  normFields.forEach(([id,f])=>{const e=g(id);e.value=S.norm[f];
   e.oninput=()=>{S.norm[f]=e.value;save();calc()}});
  g('nej').onclick=()=>{
   const example=EJ[+g('nex').value];
   if(!example)return;
   // Captura también lo escrito justo antes de cargar, sin esperar al debounce del historial.
   snap();
   const {name,attrs,fds}=example;
   Object.assign(S.norm,{name,attrs,fds,keys:'',nfs:'',dec:'',cl:''});
   normFields.forEach(([id,f])=>{g(id).value=S.norm[f]});
   save();calc()
  }}
 function renderAnalysis(){
  if(S.tab!=='norm')return;
  const {U,err,depError}=parse(),L=S.level,r=g('nr');
  if(L==='practice')r.innerHTML='<p class="mu">Modo práctica: aquí no se comprueba nada. Resuélvelo tú.</p>';
  else if(L==='auto'){
   const content=!err&&analysis?.info?solution(U,analysis):'';
   const status=depError?'':err||(!analysis?.done||analysis?.error?messageFor(analysis):'');
   r.innerHTML=content+(status?'<p class="mu" role="status">'+esc(status)+'</p>':'');
  }else r.innerHTML='';
  side();
 }
 function calc(){
  const p=parse(),L=S.level,field=g('nd0'),error=g('nfd-error');
  field.setAttribute('aria-invalid',p.depError?'true':'false');
  if(error.textContent!==p.depError)error.textContent=p.depError;
  error.hidden=!p.depError;
  g('nans').style.display=L==='verify'||L==='hints'?'':'none';
  g('ncw').style.display=L==='practice'?'none':'';
  if(L==='practice'||p.err){stopWork();analysis=null}
  else requestWork(workMessage(p,L));
  if(L!=='practice')cierre();
  renderAnalysis();
 }
 const draw0=draw;
 draw=function(r){draw0(r);const o=g('nrm')||(()=>{const d=document.createElement('div');d.id='nrm';g('cw').appendChild(d);return d})();
  if(S.tab!='norm'){o.style.display='none';built=false;if(analysis&&!analysis.done){stopWork();analysis=null}return}
  o.style.display='block';if(!built){build(o);built=true}calc()};
 const checks0=checks;checks=function(){return S.tab=='norm'?normChecks():checks0()};
 draw();
})();
