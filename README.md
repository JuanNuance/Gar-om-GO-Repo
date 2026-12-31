# Garçom GO

API de pedidos para restaurantes. O salão registra o pedido e seus itens; a cozinha consulta a fila e atualiza o status e os tempos de atendimento. O backend usa TypeScript, NestJS, PostgreSQL (`pg`) e Server-Sent Events (SSE).

## Mapeamento e especificações do backend

Consulte o [contexto geral do backend](CONTEXTO_BACKEND.md) para arquitetura, fluxo atual, problemas priorizados e links para o `CONTEXTO.md` de cada módulo. As [evidências de validação](docs/VALIDACAO_BACKEND.md) registram instalação, build, testes e limitações da análise. Os checklists dos contextos descrevem trabalho pendente, não funcionalidades já entregues.

As três frentes de implementação, suas branches e os critérios de revisão estão no [guia das worktrees](docs/FRENTES_BACKEND.md).

## O que o projeto faz

- Cadastro de restaurantes, administradores, garçons, mesas e itens de cardápio.
- Registro de pedidos e atualização do total ao adicionar itens.
- Fila de cozinha com pedidos pendentes e em preparo, ordenada por criação e com o número da mesa.
- Notificações `novoPedido` e `statusPedidoAlterado` via SSE.

Juan implementou o [módulo de cozinha e seus eventos](https://github.com/JuanNuance/Gar-om-GO-Repo/commit/da986462946a20d1b2e13dd6ecff6c03afc79742) e integrou a [refatoração que substituiu o Prisma por acesso direto ao PostgreSQL](https://github.com/JuanNuance/Gar-om-GO-Repo/pull/1).

## Executar localmente

Requisitos: Node.js 20+, npm 10+ e um PostgreSQL descartável, dedicado ao projeto.

```bash
npm ci
cp .env.example .env
```

Configure `DIRECT_URL` com a URL PostgreSQL e gere `JWT_SECRET` com `openssl rand -hex 32`. A porta padrão é 3000. Defina `PORT` para alterá-la e `CORS_ORIGINS` com as origens HTTP(S) dos frontends separadas por vírgula. O valor vazio permite o uso na mesma origem. Não versione o `.env`. Antes de iniciar as réplicas, execute `npm run db:migrate` com MIGRATION_URL apontando para a conexão de implantação (ou DIRECT_URL no desenvolvimento). Inclua scripts/ e migrations/ no pacote de implantação. O processo HTTP não executa DDL.

```bash
npm run start:dev
```

Abra http://localhost:3000/api para consultar o Swagger. Comece com `POST /auth/onboarding` para criar o restaurante e o primeiro administrador. Use `POST /auth/login` para obter o JWT. O administrador cadastra o garçom em `POST /garcom` e provisiona credenciais com `POST /auth/garcons` e `POST /auth/cozinheiros`. Consulte o [contrato de identidade](src/modules/autenticacao/CONTEXTO.md).

## Rotas principais

- `POST /pedidos`: abre um rascunho.
- `POST /pedidos/item`: inclui um item e atualiza o total.
- `POST /pedidos/:id/enviar`: confirma o pedido com itens e avisa a cozinha.
- `GET /cozinha/eventos`: abre o stream SSE autenticado.
- `GET /cozinha/pedidos`: lista a fila de cozinha.
- `PATCH /cozinha/pedidos/:id/status`: atualiza o status e os tempos informados.

## Consumir os eventos

Abra `GET /cozinha/eventos` com `Authorization: Bearer <JWT>` e `Accept: text/event-stream`. No navegador, use um cliente SSE baseado em fetch que aceite cabeçalhos. Para inspecionar um stream local com um token já emitido:

```bash
curl -N -H "Authorization: Bearer ${TOKEN}" -H 'Accept: text/event-stream' http://localhost:3000/cozinha/eventos
```

O servidor seleciona o restaurante pelo JWT. COZINHEIRO recebe `novoPedido` com o pedido, número da mesa e a lista `itens` (itemId, nome, quantidade e precoUnitario). GARCOM recebe `statusPedidoAlterado` com os campos persistidos do pedido, incluindo id, status, garcom_id e tempos. Todos os garçons do restaurante acompanham as mudanças. ADMIN acompanha ambos os eventos.

Abra o stream e sincronize a tela com `GET /cozinha/pedidos` (cozinha) ou `GET /pedidos/restaurante/:id` (salão). Ao desconectar, reabra com um JWT válido e repita a consulta. O stream encerra ao expirar o token. A entrega ao vivo funciona em uma instância da API, sem replay. Múltiplas réplicas precisam de um distribuidor de eventos compartilhado.

## Código e verificações

- `src/modules/pedido`: fluxo de pedidos e persistência.
- `src/modules/cozinha`: fila, atualização de status e eventos.
- `src/modules/autenticacao`: login e JWT.
- `src/common/infrastructure/database`: conexão, transações e criação de tabelas.

Use `npm run build` e `npm test` para as verificações do projeto. O E2E padrão inicializa o app e ainda verifica a rota de exemplo, não o fluxo de negócio.

**Atenção:** `test-integration.ts` contém um cenário de cozinha, mas apaga dados de várias tabelas ao iniciar. Use como referência. Nunca o execute contra um banco existente ou compartilhado.
