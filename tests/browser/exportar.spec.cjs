const {test, expect} = require('@playwright/test');
const {readFile} = require('node:fs/promises');

for (const width of [390, 1420]) test('descarga SQL limpio desde el editor (' + width + ' px)', async ({page, baseURL}) => {
  await page.setViewportSize({width, height: 900});
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort()
  );
  await page.addInitScript(() => {
    const data = {er:{ents:[],rels:[],links:[],notes:[]}, rel:{arrows:[],tabs:[],notes:[]}, exc:[]};
    const filled = structuredClone(data);
    filled.rel.tabs.push({id:'c', name:'Canción', x:200, y:200, rows:[{n:'id',k:['PK'],t:'INT'}]});
    localStorage.setItem('ddb-docs', JSON.stringify({
      'l-dl-empty':{title:'Vacío',data},
      'l-dl-valid':{title:'Música: Playlist.sql',data:filled}
    }));
  });
  await page.goto('/editor.html?id=l-dl-empty');
  const menu = page.getByRole('button', {name:'Importar / exportar',exact:true});
  await expect(page.locator('#st')).toHaveText('Guardado en este navegador');
  await menu.click();
  const downloadButton = page.getByRole('button', {name:'Descargar .sql',exact:true});
  await expect(downloadButton).toBeDisabled();
  await page.goto('/editor.html?id=l-dl-valid');
  await expect(page.locator('#st')).toHaveText('Guardado en este navegador');
  await menu.click();
  const preview = page.locator('#ta');
  const contents = await preview.inputValue();
  const downloadPromise = page.waitForEvent('download');
  await downloadButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Música- Playlist.sql');
  const sql = await readFile(await download.path(), 'utf8');
  expect(sql).toBe('CREATE TABLE cancion (\n  id INT,\n  PRIMARY KEY (id)\n);\n');
  await expect(preview).toHaveValue(contents);
  await page.getByRole('button', {name:'SQL',exact:true}).click();
  await expect(preview).toHaveValue(sql.trimEnd());
});
