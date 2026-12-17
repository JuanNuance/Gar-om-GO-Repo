# Garçom GO

API de pedidos para restaurantes. O salão registra o pedido e seus itens; a cozinha consulta a fila e atualiza o status e os tempos de atendimento. O backend usa TypeScript, NestJS, PostgreSQL (`pg`) e Socket.IO.

## O que o projeto faz

- Cadastro de restaurantes, administradores, garçons, mesas e itens de cardápio.
- Registro de pedidos e atualização do total ao adicionar itens.
- Fila de cozinha com pedidos pendentes e em preparo, ordenada por criação e com o número da mesa.
- Notificações `novoPedido` e `statusPedidoAlterado` via Socket.IO.

Juan implementou o [módulo de cozinha e seus eventos](https://github.com/JuanNuance/Gar-om-GO-Repo/commit/da986462946a20d1b2e13dd6ecff6c03afc79742) e integrou a [refatoração que substituiu o Prisma por acesso direto ao PostgreSQL](https://github.com/JuanNuance/Gar-om-GO-Repo/pull/1).

## Executar localmente

Requisitos: Node.js 20+, npm 10+ e um PostgreSQL descartável, dedicado ao projeto.

```bash
npm ci
cp .env.example .env
```

Preencha `DIRECT_URL` com a conexão local, mantenha `DATABASE_URL` conforme o modelo e substitua `JWT_SECRET` por um valor próprio de desenvolvimento. Não versione o `.env`. O serviço de banco usa `DIRECT_URL` e cria tabelas ao iniciar.

```bash
npm run start:dev
```

Abra http://localhost:3000/api para consultar o Swagger. O login em `POST /auth/login` depende de um administrador cadastrado. Não há comando de carga inicial documentado; use apenas dados fictícios.

## Rotas principais

- `POST /pedidos`: registra um pedido.
- `POST /pedidos/item`: inclui um item e atualiza o total.
- `GET /cozinha/pedidos`: lista a fila de cozinha.
- `PATCH /cozinha/pedidos/:id/status`: atualiza o status e os tempos informados.

## Código e verificações

- `src/modules/pedido`: fluxo de pedidos e persistência.
- `src/modules/cozinha`: fila, atualização de status e eventos.
- `src/modules/autenticacao`: login e JWT.
- `src/common/infrastructure/database`: conexão, transações e criação de tabelas.

Use `npm run build` e `npm test` para as verificações do projeto. O E2E padrão inicializa o app e ainda verifica a rota de exemplo, não o fluxo de negócio. Os comandos acima não foram executados nesta revisão.

**Atenção:** `test-integration.ts` contém um cenário de cozinha, mas apaga dados de várias tabelas ao iniciar. Use como referência. Nunca o execute contra um banco existente ou compartilhado.
