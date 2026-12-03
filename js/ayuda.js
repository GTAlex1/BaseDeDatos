/* La guía carga una copia local: no usa una sesión ni escribe en la nube. */
(()=>{
 const sample=()=>{
  const d=DB.blank();
  d.er={
   ents:[
    {id:'playlist',x:200,y:285,name:'Playlist',attrs:[{n:'idPlaylist',k:'key'},{n:'nombre',k:'attr'}]},
    {id:'cancion',x:628,y:285,name:'Cancion',attrs:[{n:'idCancion',k:'key'},{n:'titulo',k:'attr'}]}
   ],
   rels:[{id:'contiene',x:414,y:285,name:'Contiene',attrs:[{n:'fecha',k:'attr'},{n:'posicion',k:'attr'}]}],
   links:[
    {id:'pl-contiene',e:'playlist',r:'contiene',mn:'0',c:'N'},
    {id:'ca-contiene',e:'cancion',r:'contiene',mn:'0',c:'N'}
   ],
   notes:[]
  };
  return d;
 };
 const buttons=[...document.querySelectorAll('[data-example]')];
 buttons.forEach((button,i)=>button.addEventListener('click',async()=>{
  const status=document.querySelectorAll('[data-status]')[i];
  buttons.forEach(b=>b.disabled=true);
  try{
   status.textContent='Creando una copia local…';
   const id=await DB.create('Ejemplo · Playlist y canciones',sample(),true);
   location.assign('editor.html?id='+encodeURIComponent(id)+'&fit=1');
  }catch{
   status.textContent='No se pudo crear la copia en este navegador. Comprueba que permite guardar datos del sitio.';
   buttons.forEach(b=>b.disabled=false);
  }
 }));
 addEventListener('pageshow',()=>{
  buttons.forEach(b=>b.disabled=false);
  document.querySelectorAll('[data-status]').forEach(s=>s.textContent='');
 });
})();
