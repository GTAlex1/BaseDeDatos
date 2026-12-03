const assert = require('node:assert/strict');
const { test } = require('node:test');
const { buildRel } = require('../js/editor/generar.js');

let seq = 0;
global.uid = () => String(++seq);

const artista = {
 id: 'a', name: 'Artistas', attrs: [
  { n: 'codArtista', k: 'key' },
  { n: 'nombreArtistico', k: 'alt' },
  { n: 'alias', k: 'opt' },
  { n: 'idiomas', k: 'multi' },
  { n: 'redesSociales', k: 'multi-opt' }
 ]
};
const build = (ents, rels = [], links = []) => buildRel({ ents, rels, links });
const byName = (R, name) => R.tabs.find(t => t.name === name);

test('Un artista puede tener cero o varias redes sin un campo nulo en su tabla', () => {
 const R = build([artista]), main = byName(R, 'ARTISTAS');
 assert.deepEqual(main.rows.map(r => [r.n, r.k]), [
  ['codArtista', ['PK']], ['nombreArtistico', ['UQ', 'NN']], ['alias', ['NULL']]
 ]);
 for (const value of ['idiomas', 'redesSociales']) {
  const sub = byName(R, 'ARTISTAS_' + value.toUpperCase());
  assert.deepEqual(sub.rows.map(r => [r.n, r.k]), [['codArtista', ['PK', 'FK']], [value, ['PK']]]);
  assert.ok(R.arrows.some(a => a.f[0] === sub.id && a.t[0] === main.id));
 }
});

test('El multivalor de una relación reflexiva N:M referencia la relación completa', () => {
 const rels = [{ id: 'r', name: 'Colabora', attrs: [{ n: 'enlaces', k: 'multi-opt' }] }];
 const R = build([{ ...artista, attrs: artista.attrs.slice(0, 1) }], rels, [
  { e: 'a', r: 'r', c: 'N' }, { e: 'a', r: 'r', c: 'M' }
 ]);
 const parent = byName(R, 'COLABORA'), sub = byName(R, 'COLABORA_ENLACES');
 assert.deepEqual(parent.rows.map(r => r.n), ['codArtista', 'codArtista_2']);
 const arrows = R.arrows.filter(a => a.f[0] === sub.id && a.t[0] === parent.id);
 assert.equal(arrows.length, 2);
 assert.equal(arrows[0].fkGroup, arrows[1].fkGroup);
 assert.deepEqual(sub.rows.map(r => r.n), ['codArtista', 'codArtista_2', 'enlaces']);
});

test('Una relación 1:1 con multivalor mantiene ambas claves candidatas', () => {
 const R = build([artista, { id: 'b', name: 'Sellos', attrs: [{ n: 'codSello', k: 'key' }] }], [
  { id: 'r', name: 'Firma', attrs: [{ n: 'documentos', k: 'multi-opt' }] }
 ], [{ e: 'a', r: 'r', c: '1' }, { e: 'b', r: 'r', c: '1' }]);
 const parent = byName(R, 'FIRMA');
 assert.deepEqual(parent.rows.filter(r => r.k.includes('PK')).map(r => r.n), ['codSello']);
 assert.deepEqual(parent.uniqueGroups, [[0]]);
 assert.deepEqual(byName(R, 'FIRMA_DOCUMENTOS').rows.map(r => r.n), ['codSello', 'documentos']);
});
