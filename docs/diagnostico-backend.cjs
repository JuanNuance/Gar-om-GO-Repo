/* Verificações dos mapeamentos e erros de domínio após a integração. */
const assert = require('node:assert/strict');
const path = require('node:path');
require('reflect-metadata');
const load = (file) => require(path.join(__dirname, '../dist/src', file));
const fakeDb = (row) => ({ query: async () => ({ rows: row ? [row] : [] }) });

async function main() {
  let count = 0;
  const check = async (name, work) => {
    await work();
    count++;
    console.log(`OK: ${name}`);
  };
  for (const [module, symbol, method] of [
    ['garcom', 'PgGarcomRepository', 'listarPorRestaurante'],
    ['mesa', 'PgMesaRepository', 'listarPorRestaurante'],
    ['item', 'PgItemRepository', 'listarPorRestaurante'],
  ]) {
    await check(`mapper de ${module} preserva restaurante_id`, async () => {
      const Repo = load(`modules/${module}/infrastructure/repositories/pg-${module}.repository.js`)[symbol];
      const repo = new Repo(fakeDb({ id: 'registro', restaurante_id: 'restaurante-real' }));
      const result = await repo[method]('restaurante-real');
      assert.equal(result[0].restauranteId, 'restaurante-real');
    });
  }
  await check('preço NUMERIC do pg chega como número na API', async () => {
    const { PgItemRepository } = load('modules/item/infrastructure/repositories/pg-item.repository.js');
    const item = await new PgItemRepository(fakeDb({ id: 'item', preco: '25.50' })).findById('item', 'restaurante-real');
    assert.equal(item.preco, 25.5);
  });
  await check('atualizar restaurante inexistente retorna 404', async () => {
    const { PgRestauranteRepository } = load('modules/restaurante/infrastructure/repositories/pg-restaurante.repository.js');
    await assert.rejects(new PgRestauranteRepository(fakeDb()).atualizar('inexistente', {}), error => error.getStatus() === 404);
  });
  console.log(`\n${count} verificações aprovadas; nenhum banco acessado.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
