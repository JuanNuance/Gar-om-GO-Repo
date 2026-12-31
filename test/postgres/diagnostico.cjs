// Execute após npm run build. Usa apenas o banco local dedicado ao diagnóstico.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { Pool } = require('pg');
const {
  DatabaseService,
} = require('../../dist/common/infrastructure/database/database.service');
const {
  PgPedidoRepository,
} = require('../../dist/modules/pedido/infrastructure/repositories/pg-pedido.repository');
const {
  EnviarPedidoUseCase,
} = require('../../dist/modules/cozinha/application/enviar-pedido.use-case');
const {
  VisualizarPedidosCozinhaUseCase,
} = require('../../dist/modules/cozinha/application/visualizar-pedidos-cozinha.use-case');

async function diagnostico() {
  const url = new URL('postgresql://garcom_teste@127.0.0.1/garcom_diagnostico');
  url.password = process.env.PG_TEST_PASSWORD || '';
  url.port = process.env.PG_TEST_PORT || '55432';
  const admin = new Pool({ connectionString: url.href });
  const schema = 'teste_' + randomUUID().replaceAll('-', '');
  await admin.query('CREATE SCHEMA ' + schema);
  url.searchParams.set(
    'options',
    '-c search_path=' + schema + ' -c statement_timeout=30000',
  );
  process.env.DIRECT_URL = url.href;
  const db = new DatabaseService();
  const segundo = new DatabaseService();
  try {
    console.log('PostgreSQL', (await db.query('SHOW server_version')).rows);
    const { migrate } = require('../../scripts/migrate.cjs');
    await Promise.all([migrate(url.href), migrate(url.href)]);
    await migrate(url.href);
    assert.equal((await db.query('SELECT count(*)::int AS n FROM schema_migrations')).rows[0].n > 0, true);
    await db.query(`
      INSERT INTO restaurante VALUES ('a','A','01','Rua'),('b','B','02','Rua');
      INSERT INTO garcom(id,nome,email,restaurante_id) VALUES ('g','G','g@example.org','a');
      INSERT INTO mesa(id,numero,capacidade,restaurante_id) VALUES ('m',1,2,'a');
      INSERT INTO item VALUES ('i','Sopa',NULL,2.50,'PRATOS','a');
      INSERT INTO pedido(id,mesa_id,garcom_id,status) VALUES ('p','m','g','RASCUNHO');
    `);
    const repositorio = new PgPedidoRepository(db);
    const operador = { usuarioId: 'g', restauranteId: 'a', role: 'GARCOM' };
    await Promise.all(
      Array.from({ length: 20 }, () =>
        repositorio.adicionarItem('p', 'i', 1, operador),
      ),
    );
    const total = (
      await db.query(
        "SELECT valor_total, (SELECT COUNT(*)::int FROM pedido_item) AS linhas FROM pedido WHERE id='p'",
      )
    ).rows[0];
    assert.equal(total.linhas, 20);
    assert.equal(Number(total.valor_total), 50);
    let eventos = 0;
    const envio = new EnviarPedidoUseCase(db, {
      publicar() {
        eventos++;
      },
    });
    await Promise.all(
      Array.from({ length: 10 }, () => envio.executar('p', operador)),
    );
    assert.equal(eventos, 1);
    console.log(
      '20 inclusões concorrentes:',
      total,
      'eventos em 10 envios:',
      eventos,
    );

    let consultas = [];
    const fila = new VisualizarPedidosCozinhaUseCase({
      query(sql, params) {
        consultas.push(sql);
        return db.query(sql, params);
      },
    });
    for (const tamanho of [1, 100]) {
      if (tamanho > 1)
        await db.query(`
        INSERT INTO pedido(id,mesa_id,garcom_id) SELECT 'p'||n,'m','g' FROM generate_series(2,100) n;
        INSERT INTO pedido_item(pedido_id,item_id,quantidade,preco_unitario)
          SELECT 'p'||n,'i',1,2.50 FROM generate_series(2,100) n;
        ANALYZE pedido; ANALYZE pedido_item; ANALYZE mesa; ANALYZE item;
      `);
      consultas = [];
      assert.equal((await fila.executar('a')).length, tamanho);
      console.log('Pedidos:', tamanho, 'consultas:', consultas.length);
      assert.equal(consultas.length, 1);
      const plano = (
        await db.query(
          'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' + consultas[0],
          ['a'],
        )
      ).rows[0]['QUERY PLAN'][0].Plan;
      function resumir(no) {
        if (no['Relation Name'] === 'pedido_item')
          console.log(
            'pedido_item:',
            no['Node Type'],
            'loops:',
            no['Actual Loops'],
            'linhas removidas por loop:',
            no['Rows Removed by Filter'],
          );
        if (no['Relation Name'] === 'pedido_item' && no['Node Type'] === 'Seq Scan') assert(no['Actual Loops'] <= 1, 'Varredura integral repetida por pedido');
        (no.Plans || []).forEach(resumir);
      }
      resumir(plano);
    }
    assert.equal((await fila.executar('b')).length, 0);
    const rls =
      await db.query(`SELECT c.relname AS tabela, c.relrowsecurity AS rls, c.relforcerowsecurity AS forcada,
      (SELECT COUNT(*)::int FROM pg_policy p WHERE p.polrelid=c.oid) AS politicas
      FROM pg_class c WHERE c.relnamespace=current_schema()::regnamespace AND c.relkind='r' ORDER BY 1`);
    console.table(rls.rows);
  } finally {
    await Promise.all([db.onModuleDestroy(), segundo.onModuleDestroy()]);
    try {
      await admin.query('DROP SCHEMA ' + schema + ' CASCADE');
    } finally {
      await admin.end();
    }
  }
}
diagnostico().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
