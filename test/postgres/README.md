# Diagnóstico PostgreSQL

Medição na main em `81621ea`, com PostgreSQL 17.12 nativo e base nova. O daemon Docker do host recusou acesso ao socket. O Compose abaixo teve sua configuração validada. O teste usa SQL e os casos de uso compilados do projeto.

| Cenário | Resultado observado |
| --- | --- |
| Duas inicializações simultâneas em schema vazio | Uma concluiu. A outra recebeu SQLSTATE 23505 no índice interno pg_type_typname_nsp_index ao criar restaurante. Repetir a inicialização depois passou. |
| 20 inclusões concorrentes de um item de 2,50 | 20 linhas e total de 50,00. |
| 10 confirmações concorrentes do mesmo pedido | Um evento novoPedido. |
| Fila da cozinha com 1 e 100 pedidos | Uma consulta do backend em ambos os casos. O plano fez respectivamente 1 e 100 varreduras sequenciais em pedido_item. Com 100 pedidos e 119 linhas de item, descartou em média 118 linhas por varredura. |
| Isolamento | A consulta da fila retornou zero pedidos ao consultar o segundo restaurante. O catálogo mostrou RLS desabilitada, sem políticas, nas sete tabelas. O filtro da aplicação e a proteção do banco são mecanismos distintos. |

Prioridades sugeridas: aplicar migrations uma vez antes de subir réplicas; medir um índice em pedido_item(pedido_id) ou uma agregação por pedido com volume representativo; se o requisito for RLS, definir políticas de leitura/escrita por tabela, testar com um usuário de runtime sem privilégios de owner/BYPASSRLS e propagar o restaurante por transação no pool. As medições de fila cobrem a rota da cozinha, não todas as rotas da API. Concorrência depende do escalonamento das sessões, portanto o erro de inicialização pode variar entre execuções.

## Repetir com Docker

A partir da raiz do repositório, com acesso ao daemon Docker:

```bash
export PG_TEST_PASSWORD="$(openssl rand -hex 32)"
docker compose -f test/postgres/compose.yaml up -d --wait
npm run build
node test/postgres/diagnostico.cjs
docker compose -f test/postgres/compose.yaml down
unset PG_TEST_PASSWORD
```

A porta de loopback padrão é 55432 e pode ser substituída com PG_TEST_PORT. O banco garcom_diagnostico usa armazenamento temporário. O teste cria um schema exclusivo e o remove ao concluir. Não usa o DIRECT_URL do projeto.

Após a correção, o teste executa dois migradores simultâneos e repete a aplicação sobre o mesmo schema, antes de exercitar os pedidos.
