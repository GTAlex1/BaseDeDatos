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
