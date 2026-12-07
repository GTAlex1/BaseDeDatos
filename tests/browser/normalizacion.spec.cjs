const { test, expect } = require('@playwright/test');

test.use({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});

test('valida las líneas en móvil antes de calcular y reanuda tras corregirlas', async ({page, baseURL}) => {
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort()
  );
  await page.addInitScript(diagram => {
    localStorage.setItem('ddb-docs', JSON.stringify({'l-norm-validation': diagram}));
    localStorage.setItem('ddb-view-v1:l-norm-validation:tab', 'norm');
  }, {
    title: 'Prueba de normalización',
    data: {
      level: 'auto',
      er: {ents: [], rels: [], links: [], notes: []},
      rel: {tabs: [], arrows: []},
      norm: {name: 'R', attrs: 'A,B,C', fds: 'A -> B\n\nB => C'},
    },
  });
  await page.goto('/editor.html?id=l-norm-validation');
  const input = page.getByLabel('Dependencias funcionales (una por línea)');
  const error = page.locator('#nfd-error');
  const result = page.locator('#nr');
  await expect(error).toBeVisible();
  await expect(error).toContainText('Línea 3: escribe una dependencia con el formato A -> B.');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(result.getByText('Claves candidatas')).toHaveCount(0);

  await input.fill('A -> B\n\nB → C');
  await expect(error).toBeHidden();
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  await expect(result.getByText('2. Claves candidatas')).toBeVisible();
  await page.locator('#nc').fill('A');
  await expect(page.locator('#ncr')).toContainText('{A, B, C}');

  await input.fill('A -> B\nB -> D');
  await expect(error).toContainText('Atributos que no están en la relación: D.');
  await expect(result.getByText('2. Claves candidatas')).toHaveCount(0);
  await expect(page.locator('#ncr')).toBeEmpty();
});

for (const mobile of [false,true]) test.describe(mobile?'móvil':'escritorio',()=>{
  test.use(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1430,height:900},isMobile:false,hasTouch:false});
  test('elige ejemplos sin respuestas en Práctica y conserva la última edición',async({page,baseURL})=>{
    await page.route('**/*',route=>new URL(route.request().url()).origin===baseURL?route.continue():route.abort());
    await page.addInitScript(diagram=>{
      localStorage.setItem('ddb-docs',JSON.stringify({'l-norm-examples':diagram}));
      localStorage.setItem('ddb-view-v1:l-norm-examples:tab','norm');
    },{
      title:'Prueba de ejemplos',
      data:{level:'practice',er:{ents:[],rels:[],links:[],notes:[]},rel:{tabs:[],arrows:[]},norm:{name:'MI_RELACION',attrs:'A,B',fds:'A -> B',keys:'A',nfs:'3',dec:'R1(A,B)',cl:'A'}}
    });
    await page.goto('/editor.html?id=l-norm-examples');
    const select=page.getByLabel('Ejemplo de práctica');
    const load=()=>page.getByRole('button',{name:'Cargar un ejemplo'}).click();
    const solution=page.locator('#nr');
    const input=page.locator('#nd0');
    await expect(select.locator('option')).toHaveText(['Préstamo de biblioteca','Líneas de pedido','Alumnos y grupos']);
    await select.selectOption('1');
    await input.evaluate(el=>{
      el.value='B -> A';el.dispatchEvent(new Event('input',{bubbles:true}));
      document.getElementById('nej').click();
    });
    await expect(page.locator('#nn')).toHaveValue('LINEA_PEDIDO');
    await expect(page.locator('#nk')).toHaveValue('');
    await expect(page.locator('#nfs')).toHaveValue('');
    await expect(page.locator('#nd')).toHaveValue('');
    await expect(page.locator('#nc')).toHaveValue('');
    await expect(solution).not.toContainText('Claves candidatas');
    await page.keyboard.press('Control+z');
    await expect(page.locator('#nn')).toHaveValue('MI_RELACION');
    await expect(input).toHaveValue('B -> A');
    await expect(page.locator('#nk')).toHaveValue('A');
    await page.keyboard.press('Control+Shift+z');
    await expect(page.locator('#nn')).toHaveValue('LINEA_PEDIDO');
    await expect(solution).not.toContainText('Claves candidatas');
    await page.getByRole('button',{name:'Automático',exact:true}).click();
    await expect(solution.getByText('{id_pedido, id_producto}',{exact:true}).first()).toBeVisible();
    await expect(solution).toContainText('La relación está en FNBC.');
    await page.getByRole('button',{name:'Práctica',exact:true}).click();
    await select.selectOption('2');
    await load();
    await expect(input).toHaveValue('id_alumno -> id_grupo\nid_grupo -> aula');
    await expect(solution).not.toContainText('Claves candidatas');
    await page.getByRole('button',{name:'Automático',exact:true}).click();
    await expect(solution.getByText('{id_alumno}',{exact:true}).first()).toBeVisible();
    await expect(solution).toContainText('La relación está en 2FN.');
    await select.selectOption('0');
    await load();
    await expect(page.locator('#nn')).toHaveValue('PRESTAMO');
    await expect(input).toHaveValue('id_socio -> nombre_socio\nISBN -> titulo');
  });
});
