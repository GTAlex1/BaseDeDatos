/* Generación del relacional desde el ER: entidades (con multivalor, derivados y débiles), relaciones binarias (1:1, 1:N, N:M) y n-arias, con sus atributos propios. */
const multivalor=k=>k==='multi'||k==='multi-opt';
function buildRel(E){
 const mx=c=>c=='M'?'N':c,T=[],A=[],m={};let n=0;
 const mk=(name,rows)=>{const t={id:uid(),x:30+(n%3)*300,y:30+Math.floor(n/3)*230,name,rows};n++;T.push(t);return t};
 const pks=p=>{const r=[];p.rows.forEach((x,i)=>{if(x.k.includes('PK'))r.push(i)});return r.length?r:[0]};
 const fk=(c,p,ty,pk=false,min=null)=>{
  const group=uid();
  pks(p).forEach(pi=>{
   const r=p.rows[pi]||{n:'id',t:'INT'};
   let name=r.n;
   for(let suffix=2;c.rows.some(row=>row.n===name);suffix++)name=r.n+'_'+suffix;
   const keys=pk?['PK','FK']:['FK'];
   if(!pk&&min==='1')keys.push('NN');
   if(!pk&&min==='0')keys.push('NULL');
   c.rows.push({n:name,t:r.t,k:keys});
   A.push({id:uid(),fkGroup:group,f:[c.id,c.rows.length-1],t:[p.id,pi],ty});
  });
 };
 E.ents.forEach(e=>{m[e.id]=mk(e.name.toUpperCase(),e.attrs.filter(a=>!multivalor(a.k)&&a.k!='der').map(a=>({n:a.n,t:a.k=='key'?'INT':'VARCHAR(50)',k:a.k=='key'||a.k=='part'?['PK']:a.k=='alt'?['UQ','NN']:a.k=='opt'?['NULL']:['NN']})))});
 /* Entidades débiles: su clave primaria incluye la de la entidad propietaria (lado 1 de la relación identificadora). Se procesan en el orden de las relaciones, así una débil puede depender de otra débil */
 const handled=new Set(),isW=l=>(E.ents.find(e=>e.id==l.e)||{}).weak;
 E.rels.filter(r=>r.ident).forEach(r=>{const L=E.links.filter(l=>l.r==r.id&&m[l.e]),ws=L.filter(l=>isW(l)&&mx(l.c)!='1'),os=L.filter(l=>!ws.includes(l));if(!ws.length||!os.length)return;handled.add(r.id);
  ws.forEach(wl=>{const W=m[wl.e],list=[];os.forEach(ol=>{const P=m[ol.e];if(!P||P===W)return;pks(P).forEach(pi=>list.push({P,pi,r:P.rows[pi]||{n:'id',t:'INT'}}))});
   A.forEach(a=>{if(a.f[0]==W.id)a.f[1]+=list.length});
   const groups=new Map();
   W.rows.unshift(...list.map(x=>({n:x.r.n,t:x.r.t,k:['PK','FK']})));list.forEach((x,j)=>{if(!groups.has(x.P.id))groups.set(x.P.id,uid());A.push({id:uid(),fkGroup:groups.get(x.P.id),f:[W.id,j],t:[x.P.id,x.pi],ty:'1N'})})})});
 const addMulti=(parent,a)=>{
  const c=mk(parent.name+'_'+a.n.toUpperCase(),[]);fk(c,parent,'1N',true);
  let name=a.n;
  for(let suffix=2;c.rows.some(row=>row.n===name);suffix++)name=a.n+'_'+suffix;
  c.rows.push({n:name,t:'VARCHAR(50)',k:['PK']});
 };
 E.ents.forEach(e=>e.attrs.filter(a=>multivalor(a.k)).forEach(a=>addMulti(m[e.id],a)));
 E.rels.forEach(r=>{
  const list=r.attrs||[],multi=list.filter(a=>multivalor(a.k));
  if(handled.has(r.id)&&!multi.length)return;
  const L=E.links.filter(l=>l.r==r.id&&m[l.e]);if(L.length<2||L.some(l=>!l.c))return;
  const at=list.filter(a=>!multivalor(a.k)).map(a=>({n:a.n,t:'VARCHAR(50)',k:a.k=='opt'?['NULL']:['NN']})),mn=L.filter(l=>mx(l.c)!='1');
  if(multi.length){
   // A multivalue depends on a relationship occurrence, not on either entity alone.
   const c=mk(r.name.toUpperCase(),[]);
   const groups=L.map(l=>{const start=c.rows.length;fk(c,m[l.e],'1N',false,'1');return c.rows.slice(start).map((_,i)=>start+i)});
   // For each role with max 1, all other roles together identify the occurrence.
   const keys=L.flatMap((l,i)=>l.c==='1'?[groups.flatMap((cols,j)=>j===i?[]:cols)]:[]).sort((a,b)=>a.length-b.length);
   const pk=keys.shift()||groups.flat();
   pk.forEach(i=>{c.rows[i].k=['PK','FK']});
   if(keys.length)c.uniqueGroups=keys;
   c.rows.push(...at);
   multi.forEach(a=>addMulti(c,a));
   return;
  }
  if(L.length==2){const[a,b]=L,x=m[a.e],y=m[b.e];
   if(mn.length==2){const c=mk(r.name.toUpperCase(),[]);fk(c,x,'1N',1);fk(c,y,'1N',1);c.rows.push(...at)}
   else if(a.c=='1'&&mx(b.c)!='1'){fk(y,x,'1N',false,b.mn);y.rows.push(...at)}
   else if(b.c=='1'&&mx(a.c)!='1'){fk(x,y,'1N',false,a.mn);x.rows.push(...at)}
   else if(a.mn!=='1'&&b.mn==='1'){fk(y,x,'11',false,b.mn);y.rows.push(...at)}
   else{fk(x,y,'11',false,a.mn);x.rows.push(...at)}}
  else{const c=mk(r.name.toUpperCase(),[]);L.forEach(l=>fk(c,m[l.e],'1N',mn.length?mx(l.c)!='1':true));c.rows.push(...at)}});
 return{tabs:T,arrows:A}}
function gen(){
 const old=S.rel,next=buildRel(S.er);
 if(old.notes?.length)next.notes=old.notes.map(n=>{
  const name=old.tabs.find(t=>t.id===n.t)?.name;
  const matches=name?next.tabs.filter(t=>t.name===name):[];
  return {...n,t:matches.length===1?matches[0].id:null};
 });
 S.rel=next;S.tab='rel';draw()
}
if(typeof module!=='undefined')module.exports={buildRel};
