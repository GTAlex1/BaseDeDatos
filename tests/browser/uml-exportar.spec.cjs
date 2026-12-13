const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');

const data={v:1,type:'uml',els:[
  {id:'system',t:'sys',x:120,y:140,w:480,h:400,name:'Biblioteca'},
  {id:'reader',t:'actor',x:40,y:220,name:'Lector'},
  {id:'loan',t:'uc',x:280,y:230,name:'Prestar libro'},
  {id:'book',t:'class',x:310,y:350,name:'Libro',st:'entity',attrs:['- título: String'],meths:['+ prestar(): void']},
],rels:[
  {id:'uses',t:'assoc',a:'reader',b:'loan',lab:'Solicita',ma:'1',mb:'0..*',ra:'lector',rb:'préstamo',ac:'book'},
]};

for(const width of [390,1420]) test('UML: JSON editable, PNG y SVG ('+width+' px)', async ({page,baseURL})=>{
  await page.setViewportSize({width,height:900});
  await page.route('**/*',route=>new URL(route.request().url()).origin===baseURL?route.continue():route.abort());
  await page.addInitScript(({data})=>{
    if(!localStorage.getItem('ddb-docs'))localStorage.setItem('ddb-docs',JSON.stringify({
      'l-uml-export':{title:'Biblioteca',data},
      'l-uml-target':{title:'Prueba',data:{v:1,type:'uml',els:[],rels:[]}},
    }));
  },{data});
  const io=page.getByRole('button',{name:'Importar / exportar',exact:true});
  const open=page.getByRole('button',{name:'Importar',exact:true});
  const field=page.getByRole('textbox',{name:'JSON del diagrama UML'});
  const download=async name=>{
    const pending=page.waitForEvent('download');
    await page.getByRole('button',{name,exact:true}).click();
    const d=await pending;
    return {name:d.suggestedFilename(),content:await readFile(await d.path())};
  };
  await page.goto('/uml.html?id=l-uml-export');
  await io.click();
  const file=await download('Descargar JSON');
  expect(file.name).toBe('Biblioteca-uml.json');
  const json=JSON.parse(file.content);
  expect(json).toMatchObject(data);
  await page.keyboard.press('Escape');
  await expect(io).toBeFocused();
  const svg=await download('SVG');
  expect(svg.name).toBe('Biblioteca-uml.svg');
  expect(svg.content.toString()).toContain('Prestar libro');
  const png=await download('PNG');
  expect(png.name).toBe('Biblioteca-uml.png');
  expect(png.content.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
  await page.goto('/uml.html?id=l-uml-target');
  await io.click();
  await page.getByLabel('Abrir archivo JSON').setInputFiles({name:file.name,mimeType:'application/json',buffer:file.content});
  await expect(field).toHaveValue(file.content.toString());
  await open.click();
  await expect(page.locator('#cv [data-k="el"]')).toHaveCount(4);
  await expect(page.locator('#cv [data-k="rel"]')).toHaveCount(1);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ddb-docs'))['l-uml-target'].data)).toEqual(json);
  await io.click();
  await field.fill(JSON.stringify({...data,rels:[{...data.rels[0],a:'missing'}]}));
  await open.click();
  await expect(page.getByRole('status')).toContainText('formato UML');
  await expect(page.locator('#cv [data-k="el"]')).toHaveCount(4);
  await field.fill(JSON.stringify({v:1,type:'uml',els:[],rels:[]}));
  page.once('dialog',d=>d.dismiss());
  await open.click();
  await expect(field).toBeVisible();
  await expect(page.locator('#cv [data-k="el"]')).toHaveCount(4);
  await page.getByRole('button',{name:'Cerrar',exact:true}).click();
  await page.getByRole('button',{name:'Deshacer',exact:true}).click();
  await expect(page.locator('#cv [data-k="el"]')).toHaveCount(0);
});
