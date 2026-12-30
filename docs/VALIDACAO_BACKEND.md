# Evidências da revisão do backend

## Integração das três worktrees

O build passou. A suíte integrada passou com 50 testes em sete suítes. Um teste adicional com banco PGlite descartável e HTTP em loopback percorreu onboarding de dois restaurantes, login dos três perfis, cadastros de mesa, item e garçom, montagem, envio e finalização do pedido. A cozinha recebeu o evento com os itens e o salão recebeu a mudança para PREPARANDO. As cinco verificações locais de mapeamento e erros também passaram. Após as correções de tipagem e formatação, o ESLint passou com zero erros e zero avisos usando --max-warnings=0. O build, as sete suítes Jest e o fluxo integrado com PGlite foram executados novamente e passaram.

## Registro anterior à integração

O build e os dois testes Jest passaram após a migração. O novo teste verifica restaurante, perfil e expiração do stream. O script de diagnóstico foi reduzido aos defeitos que continuam aplicáveis.

Um teste HTTP local com NestJS, JWTs de dois restaurantes e PostgreSQL embutido temporário (PGlite) confirmou a conexão SSE, a rejeição de token inválido, a fila vazia antes do envio, a entrega do pedido com itens e o evento de status pelas duas rotas. Também verificou envio vazio, alteração entre restaurantes e inclusão após envio. O script manual que limpa tabelas não foi executado.

## Diagnóstico histórico anterior à migração SSE

Base: commit `0a9a8e1`; execução em 29/12/2026. [Contexto geral](../CONTEXTO_BACKEND.md).

## Ambiente e instalação

- Node `v26.13.0`, npm `11.20.0`; projeto declara Node >=20 e npm >=10.
- `npm ci --no-audit --no-fund --cache /tmp/garcom-go-npm-cache --fetch-retries=0 --fetch-timeout=30000` instalou **892 pacotes**, código de saída 0. Primeira tentativa no sandbox foi interrompida após falhas DNS `EAI_AGAIN`; a segunda usou acesso de rede autorizado.
- `npm ls --depth=0` passou, sem dependências de topo faltantes/inválidas.
- npm reportou scripts de instalação ainda não aprovados para cinco pacotes; não foi feita aprovação global. Smoke test real de `bcrypt.hash/compare` passou com senha fictícia.
- `package.json` e `package-lock.json` não foram alterados. Nenhuma versão foi atualizada e não foi executado `npm audit fix`. Não foi feita auditoria de CVEs; este diagnóstico não afirma ausência de vulnerabilidades nas dependências.
- Não há `.env` local nem conexão de banco fornecida. Não foi criado arquivo de credenciais. Não havia executável PostgreSQL local disponível e a consulta inicial ao Docker encontrou bloqueio de permissão; não foi usado banco compartilhado.

## Verificações executadas

| Comando | Resultado | Limite da conclusão |
| --- | --- | --- |
| `npm run build` | Passou | Compila, mas gera entrada em dist/src/main.js |
| `npm test -- --runInBand` | 1 suíte, 1 teste passou | Somente AppController/Hello World; nenhum fluxo de negócio |
| `./node_modules/.bin/eslint 'src/**/*.ts' 'test/**/*.ts' --format json --output-file /tmp/garcom-go-eslint.json` | Falhou: 141 erros, 35 avisos; 34 dos 71 arquivos com apontamentos | Sem `--fix`; fontes preservadas |
| `env -u DIRECT_URL -u DATABASE_URL -u JWT_SECRET npm run test:e2e -- --runInBand` | Falhou: DIRECT_URL obrigatória ausente | Não valida fluxo com banco; teardown também falha ao chamar close em app indefinido |
| `node docs/diagnostico-backend.cjs` | Nove cenários de defeitos reproduzidos | Usa código compilado e doubles, sem servidor HTTP/PostgreSQL |
| `npm run start:prod` | Falhou por dist/main inexistente | Falha antes da conexão com banco |

O ESLint aponta 77 ocorrências de formatação, 48 acessos inseguros a membros, 34 argumentos inseguros, 8 atribuições inseguras, 3 retornos inseguros, 2 chamadas inseguras, 2 imports/variáveis sem uso, 1 require-await e 1 promessa sem tratamento. Erros de estilo não devem ser confundidos com a severidade dos problemas de autorização/dados documentados.

## Diagnóstico reproduzível sem banco

```bash
npm run build
node docs/diagnostico-backend.cjs
```

O script confirma o comportamento **incorreto atual**. Não é uma suíte que comprova correção e deve ser transformado em regressões com expectativas corretas ao implementar os ajustes.

1. Gerador NanoID rejeitado em todos os cinco DTOs com referências UUID.
2. Mapper de garçom perde restaurante_id.
3. Mapper de mesa perde restaurante_id.
4. Mapper de item perde restaurante_id.
5. Mapper de pedido perde valor_total, mesa_id, garcom_id e created_at; total vira 0.
6. Mapper de item conserva string NUMERIC apesar de tipo number.
7. Atualizar restaurante ausente lança TypeError.
8. ValidationPipe com metatype String aceita status fora do enum.
9. Gateway emite novoPedido globalmente sem sala.

## Verificações ainda necessárias

- PostgreSQL descartável: migrations/schema, constraints, serialização real do pg, transações/rollback e concorrência. Os mappers foram testados com linhas simulando os nomes/tipos retornados, sem afirmar teste integrado real.
- HTTP completo: onboarding → login por perfil → mesas/cardápio → pedido com itens → cozinha → encerramento, usando IDs retornados e pipe real do bootstrap.
- Autorização com dois restaurantes e matriz de papéis, incluindo todas as mutações, leitura de listagens e WebSocket.
- Entrega/reconexão de eventos com clientes Socket.IO reais e recuperação de estado.
- Smoke test de produção após corrigir artefato e configurar ambiente local válido.
- Compatibilidade com a versão de Node escolhida para deploy; validação desta revisão ocorreu somente na versão acima.

`test-integration.ts` **não foi executado**: faz TRUNCATE CASCADE em todas as tabelas do negócio. `add_columns.js` altera schema; `build-clean*.js` sobrescrevem fontes com geração legada. Esses scripts foram apenas lidos. Não houve alteração de aplicação nem de banco nesta entrega.
