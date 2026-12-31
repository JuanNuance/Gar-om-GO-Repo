require('dotenv/config');
const { Client } = require('pg');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');

async function migrate(connectionString) {
  if (!connectionString) throw new Error('Configure MIGRATION_URL ou DIRECT_URL');
  const client = new Client({ connectionString });
  const directory = path.join(__dirname, '../migrations');
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(177322, 1)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (nome text PRIMARY KEY, checksum text NOT NULL, aplicada_em timestamptz NOT NULL DEFAULT now())');
    const applied = new Map((await client.query('SELECT nome, checksum FROM schema_migrations ORDER BY nome')).rows.map(row => [row.nome, row.checksum]));
    const files = (await fs.readdir(directory)).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
    if ([...applied.keys()].some((name, index) => files[index] !== name)) throw new Error('Histórico de migrations divergente');
    for (const name of files) {
      const sql = await fs.readFile(path.join(directory, name), 'utf8');
      const hash = createHash('sha256').update(sql).digest('hex');
      if (applied.has(name)) {
        if (applied.get(name) !== hash) throw new Error('Migration já aplicada foi alterada: '+name);
        continue;
      }
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations(nome,checksum) VALUES ($1,$2)',[name,hash]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}
module.exports = { migrate };
if (require.main === module) migrate(process.env.MIGRATION_URL || process.env.DIRECT_URL).catch(error => {console.error(error.message);process.exitCode=1;});
