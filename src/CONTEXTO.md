# Contexto — AppModule e bootstrap

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../CONTEXTO_BACKEND.md)

## Responsabilidade e funcionamento atual

`app.module.ts` importa oito módulos de negócio e carrega `.env` via `ConfigModule.forRoot({ isGlobal: true })`. `main.ts` cria a aplicação, permite CORS, aplica `ValidationPipe` com whitelist/rejeição de extras/transformação e publica Swagger em `/api`. Escuta sempre a porta 3000. `GET /` é público e devolve `Hello World!`.

Arquivos: `main.ts`, `app.module.ts`, `app.controller.ts`, `app.service.ts`; configuração de build na raiz. O teste unitário cobre somente a mensagem da rota raiz. O E2E importa AppModule, mas não aplica o bootstrap/pipe de `main.ts`.

## Problemas encontrados

- **BK-10/P1:** `tsconfig.build.json` inclui `test-integration.ts` na raiz. O build resulta em `dist/src/main.js`; `start:prod` executa `node dist/main` e falha com módulo inexistente.
- **BK-14/P2:** variável `PORT` do exemplo não é usada; configuração não tem validação central de ambiente. Conexão exige `DIRECT_URL`; `DATABASE_URL` não é consumida pelo serviço.
- CORS HTTP e Socket.IO permissivos; faltam origens configuráveis. Swagger tem descrição provisória e não registra `.addBearerAuth()`, apesar do decorator de cozinha.
- Não há endpoints próprios de liveness/readiness, shutdown hooks habilitados ou tratamento explícito da rejeição de `bootstrap()`.
- Metadados de `package.json` ainda são do starter; ESLint usa regras tipadas, mas TypeScript não ativa `strict`.
- `build-clean.js` e `build-clean2.js` são geradores legados que sobrescrevem fontes e referenciam Prisma, não passos seguros de build. Não foram executados.

## Especificações a implementar

- [x] **APP-01/P1 — artefato executável:** excluir scripts avulsos do build de produção e alinhar `rootDir`/`outDir`/`start:prod`. Aceite: checkout limpo → npm ci → build → start:prod inicia com configuração de teste válida; nenhum script de limpeza de banco entra no artefato.
- [x] **APP-02/P1 — ambiente:** validar `DIRECT_URL`, `JWT_SECRET`, `PORT` e origens antes de iniciar; remover ambiguidade de `DATABASE_URL`. Aceite: configuração ausente/inválida falha com mensagem identificando a variável, sem imprimir credenciais; porta configurada é respeitada.
- [ ] **APP-03/P2 — bootstrap reutilizável:** extrair configuração de pipes/CORS para função usada pelo app e testes HTTP. Aceite: E2E aplica as mesmas regras de validação da aplicação real.
- [ ] **APP-04/P2 — operação:** habilitar shutdown hooks, fechamento dos pools e readiness do banco com timeout; separar liveness de readiness. Aceite: indisponibilidade do banco afeta readiness e encerramento não deixa conexões abertas.
- [ ] **APP-05/P2 — contrato:** registrar bearer auth, DTOs de entrada/saída, códigos 400/401/403/404/409 e exemplos no Swagger; atualizar metadados do projeto. Aceite: chamadas protegidas podem ser autenticadas pelo Swagger.
- [ ] **APP-06/P2 — qualidade:** criar CI para instalação pelo lockfile, build, lint sem mutação e testes unitários/integrados isolados. Arquivar/remover geradores legados após verificar utilidade; ampliar tipagem gradualmente.

## Validação exigida

Smoke test do artefato; configuração inválida; porta alternativa; DTO inválido em HTTP; fechamento gracioso. O E2E atual falha sem `DIRECT_URL`, e seu teardown chama `app.close()` mesmo quando a criação falha. Tratar esse caso e fornecer banco descartável ou substituir o provider quando o teste não exigir persistência.

O build de produção compila src em dist. Use npm run build e npm run start:prod (dist/main.js).

A inicialização valida DIRECT_URL, JWT_SECRET, PORT e CORS_ORIGINS antes de abrir a porta. Consulte o exemplo de ambiente e o README para configurar os valores.
