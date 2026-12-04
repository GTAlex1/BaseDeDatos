const {test, expect} = require('@playwright/test');

const entity = (id, name, x, y) => ({id, name, x, y, attrs: []});
const relation = '[data-k=rel][data-id=inventario]';
const left = '[data-k=ent][data-id=izquierda]';
const right = '[data-k=ent][data-id=derecha]';

test.beforeEach(async ({page, baseURL}) => {
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort()
  );
  await page.addInitScript(diagram => {
    localStorage.setItem('ddb-docs', JSON.stringify({'l-cardinalidades': diagram}));
  }, {
    title: 'Prueba de cardinalidades',
    data: {
      level: 'verify',
      er: {
        // El orden de creación no coincide con la posición de las entidades.
        ents: [
          entity('lejana', 'Lejana', 925, 160),
          entity('derecha', 'Derecha', 680, 380),
          entity('izquierda', 'Izquierda', 265, 380),
        ],
        rels: [entity('inventario', 'Inventario', 480, 380)],
        links: [
          {id: 'card-derecha', e: 'derecha', r: 'inventario', mn: '1', c: '1'},
          {id: 'card-izquierda', e: 'izquierda', r: 'inventario', mn: '0', c: 'N'},
        ],
        notes: [],
      },
      rel: {tabs: [], arrows: []},
      exc: [],
    },
  });
  await page.goto('/editor.html?id=l-cardinalidades');
});

async function dragEntity(page, selector, dx, dy) {
  const box = await page.locator(selector + ' rect').boundingBox();
  if (!box) throw new Error('No aparece la entidad ' + selector);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, {steps: 12});
  await page.mouse.up();
}

async function openCardinalities(page) {
  await page.locator(relation).click({button: 'right'});
  const menu = page.locator('#menu');
  await menu.getByRole('button', {name: 'Cardinalidades'}).click();
  return menu;
}

test('al mover las entidades cambia el orden del menú, no qué cardinalidad pertenece a cada enlace', async ({page}) => {
  let menu = await openCardinalities(page);
  await expect(menu.locator('button .ctx-label')).toHaveText(['Volver', /Izquierda.*\(0,n\)/, /Derecha.*\(1,1\)/]);
  // Acciones de ratón reales: izquierda pasa abajo y derecha pasa arriba.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await dragEntity(page, right, -185, -175);
  await dragEntity(page, left, 195, 190);

  menu = await openCardinalities(page);
  await expect(menu.locator('button .ctx-label')).toHaveText(['Volver', /Derecha.*\(1,1\)/, /Izquierda.*\(0,n\)/]);
  await menu.getByRole('button', {name: /Derecha/}).click();
  await menu.getByRole('button', {name: /\(1,n\)/}).click();

  await expect(page.locator('g[data-k=card][data-id=card-derecha] text')).toHaveText('(1,n)');
  await expect(page.locator('g[data-k=card][data-id=card-izquierda] text')).toHaveText('(0,n)');
});

test('Asociar con ordena por cercanía, favoreciendo ligeramente la izquierda', async ({page}) => {
  await page.locator(relation).click({button: 'right'});
  const menu = page.locator('#menu');
  await menu.getByRole('button', {name: 'Asociar con'}).click();
  await expect(menu.locator('button .ctx-label')).toHaveText([
    'Volver', /Izquierda/, /Derecha/, 'Lejana',
  ]);
});
