const {test, expect} = require('@playwright/test');

for (const width of [390, 1420]) test('menú UML agrupado ('+width+' px)', async ({page,baseURL})=>{
  await page.setViewportSize({width,height:800});
  await page.route('**/*',route=>new URL(route.request().url()).origin===baseURL?route.continue():route.abort());
  await page.addInitScript(()=>{
    const data={v:1,type:'uml',els:[
      {id:'p',t:'class',name:'Persona',x:10,y:440,attrs:[],meths:[]},
      {id:'m',t:'class',name:'Mascota',x:220,y:440,attrs:[],meths:[]},
      {id:'ad',t:'class',name:'Adopción',x:30,y:580,attrs:[],meths:[]},
    ],rels:[{id:'r',t:'nav',a:'p',b:'m',lab:'',ma:'1',mb:'*',ra:'dueño',rb:'animal'}]};
    localStorage.setItem('ddb-docs',JSON.stringify({'l-uml-menu':{title:'UML',data}}));
  });
  await page.goto('/uml.html?id=l-uml-menu');
  const menu=page.locator('#menu'),button=name=>menu.getByRole('button',{name});
  const rightClick=async()=>{
    const pt=await page.locator('#cv [data-id="r"] path').first().evaluate(path=>{
      const s=path.getPointAtLength(path.getTotalLength()/2).matrixTransform(path.getScreenCTM());
      return {x:s.x,y:s.y};
    });
    await page.mouse.click(pt.x,pt.y,{button:'right'});
    await expect(menu).toBeVisible();
  };
  await rightClick();
  await expect(menu.getByRole('button')).toHaveCount(7);
  await expect(menu.locator('.ctx-title')).toHaveText('Persona → Mascota');
  await expect(button(/Tipo de relación/)).toContainText('Asociación dirigida');
  expect((await menu.boundingBox()).x+(await menu.boundingBox()).width).toBeLessThanOrEqual(width);
  await page.keyboard.press('ArrowRight');
  await expect(button(/Asociación dirigida/)).toHaveAttribute('aria-current','true');
  await page.keyboard.press('ArrowLeft');
  await expect(button(/Tipo de relación/)).toBeFocused();
  await button(/Tipo de relación/).click();
  await button(/Composición/).click();
  await rightClick();
  await expect(button(/Tipo de relación/)).toContainText('Composición');

  const edit=async(group,end,value)=>{
    await button(group).click();
    await button(end).click();
    await page.locator('#ai').fill(value);
    await page.getByRole('button',{name:'Aceptar',exact:true}).click();
    await rightClick();
  };
  await edit('Multiplicidades',/Destino · Mascota/,'0..*');
  await edit('Roles',/Origen · Persona/,'responsable');
  await button('Clase de asociación').click();
  await button('Adopción').click();
  await rightClick();
  await expect(button(/Clase de asociación/)).toContainText('Adopción');
  await button('Invertir sentido').click();
  await rightClick();
  await expect(menu.locator('.ctx-title')).toHaveText('Mascota → Persona');
  await button('Multiplicidades').click();
  await expect(button(/Origen · Mascota/)).toContainText('0..*');
  await button('Volver').click();
  await button('Roles').click();
  await expect(button(/Destino · Persona/)).toContainText('responsable');
  await page.keyboard.press('Escape');
  await button('Eliminar').click();
  await expect(page.locator('#cv [data-id="r"]')).toHaveCount(0);
  await page.getByRole('button',{name:'Deshacer',exact:true}).click();
  await expect(page.locator('#cv [data-k="rel"][data-id="r"]')).toHaveCount(1);
});
