# Garçom GO — contexto e diagnóstico do backend

## Implementação integrada

O onboarding cria o restaurante e o primeiro ADMIN em transação. O ADMIN provisiona credenciais de equipe e o JWT determina o escopo dos cadastros. O garçom altera os próprios pedidos e a cozinha inicia o preparo. As duas rotas de status aplicam a mesma matriz. Consulte as [três frentes e critérios de revisão](docs/FRENTES_BACKEND.md).

## Estado atual dos pedidos e eventos

O salão abre um RASCUNHO, adiciona itens e confirma o envio. A cozinha recebe o pedido completo após o commit. Ambas as rotas de status notificam o salão via SSE. O restaurante vem do JWT. A geração de IDs e a leitura das colunas de pedido também foram alinhadas para viabilizar o fluxo. O mapa dos módulos abaixo continua válido. Os achados e números da revisão inicial registram a versão anterior.

[Contrato HTTP/SSE](README.md#consumir-os-eventos) · [Pedido](src/modules/pedido/CONTEXTO.md) · [Cozinha](src/modules/cozinha/CONTEXTO.md)

## Diagnóstico histórico anterior à migração SSE

Revisão sobre o commit `0a9a8e1`, em 29/12/2026. Este documento descreve o código encontrado; os checklists são especificações propostas e **ainda não implementadas**. Regras de produto não determinadas pelo código estão identificadas como decisões pendentes.

## O que o sistema faz

API para operação de restaurantes: cadastros de restaurante, garçom, mesa e cardápio; abertura de pedidos; inclusão de itens e cálculo incremental do total; fila da cozinha; alteração de status e eventos em tempo real. Há persistência de administradores e login JWT, mas o cadastro inicial de administrador e a autenticação de funcionários estão incompletos.

Não foram encontrados pagamentos, fechamento financeiro, estoque, reservas com agenda, recuperação de senha, cadastro próprio de cozinheiro ou frontend neste repositório. `FINALIZADO` é um status, não uma implementação de pagamento.

## Arquitetura observada

- NestJS 11, TypeScript, Express, PostgreSQL via `pg`, Passport/JWT, bcrypt e Socket.IO.
- Organização em `presentation` → `application` → contratos/entidades de `domain` → repositórios `infrastructure`.
- Controllers também chamam repositórios diretamente em consultas, alterações e exclusões. A cozinha executa SQL nos casos de uso. As entidades são estruturas de dados, sem validação de invariantes.
- `ConfigModule` é global; `ValidationPipe` só é configurado no bootstrap HTTP.
- Sete módulos declaram seu próprio `DatabaseService`, criando pools e inicializações de schema separados.

```mermaid
flowchart LR
  HTTP[Cliente HTTP] --> API[Controllers + guards + DTOs]
  API --> UC[Casos de uso]
  API --> REP[Repositórios pg]
  UC --> REP
  UC --> DB[DatabaseService / PostgreSQL]
  REP --> DB
  UC --> GW[CozinhaGateway]
  GW --> WS[Clientes Socket.IO]
```

## Mapa dos módulos e contextos

| Módulo | Responsabilidade atual | Contexto e especificações |
| --- | --- | --- |
| App | Bootstrap, configuração, Swagger, rota `/` | [src/CONTEXTO.md](src/CONTEXTO.md) |
| Common | Banco, transações, hash, IDs, guards e decorators | [src/common/CONTEXTO.md](src/common/CONTEXTO.md) |
| Restaurante | Criar, listar, alterar e excluir restaurantes | [Restaurante](src/modules/restaurante/CONTEXTO.md) |
| Administrador | Salvar administrador e localizar por e-mail | [Administrador](src/modules/administrador/CONTEXTO.md) |
| Autenticação | Login de registro da tabela administrador; emissão e leitura JWT | [Autenticação](src/modules/autenticacao/CONTEXTO.md) |
| Garçom | Cadastro, listagem por restaurante, alteração e exclusão | [Garçom](src/modules/garcom/CONTEXTO.md) |
| Mesa | Cadastro, alteração e exclusão; consultas internas no repositório | [Mesa](src/modules/mesa/CONTEXTO.md) |
| Item | Cardápio por restaurante, cadastro, alteração e exclusão | [Item](src/modules/item/CONTEXTO.md) |
| Pedido | Abrir pedido, adicionar itens, alterar status e listar por restaurante | [Pedido](src/modules/pedido/CONTEXTO.md) |
| Cozinha | Fila, alteração de status/tempos e notificações Socket.IO | [Cozinha](src/modules/cozinha/CONTEXTO.md) |

## Modelo persistido

O DDL está em `src/common/infrastructure/database/database.service.ts`.

| Tabela | Dados e relações principais |
| --- | --- |
| `restaurante` | `id`, nome, CNPJ, endereço |
| `administrador` | e-mail único, hash, role, FK opcional para restaurante |
| `garcom` | e-mail único, role, FK obrigatória para restaurante; sem senha/hash |
| `mesa` | número, capacidade, status, FK restaurante |
| `item` | nome, descrição, preço `DECIMAL(10,2)`, categoria, FK restaurante |
| `pedido` | FKs mesa/garçom, status, total, tempos opcionais e criação |
| `pedido_item` | FKs pedido/item, quantidade, preço unitário histórico; ID UUID |

Restaurante → administradores, garçons, mesas e itens. Pedido → mesa e garçom; pedido_item → pedido e item. O restaurante do pedido é inferido pela mesa. As FKs verificam existência, mas não garantem que mesa, garçom e item pertençam ao mesmo restaurante. Não há migrations versionadas, índices explícitos para as consultas de negócio, CHECKs de domínio ou unicidade de CNPJ/número de mesa por restaurante.

## Fluxo atual e interrupções

1. `POST /restaurantes` cria somente o restaurante com NanoID.
2. Não existe endpoint/caso de uso ativo de onboarding do administrador. O DTO combinado existe, mas não é usado.
3. `POST /auth/login` consulta somente `administrador`, verifica bcrypt e emite JWT válido por um dia.
4. Cadastro de garçom, mesa e item exige `restauranteId` UUID: um ID produzido na etapa 1 é rejeitado pela validação.
5. Cadastro de garçom exige senha, mas descarta esse valor e não permite login de garçom.
6. Abertura de pedido também exige UUIDs incompatíveis com os IDs gerados. Quando chamado diretamente, grava pedido vazio e emite `novoPedido` antes de receber os itens.
7. A inclusão de item grava a linha e incrementa o total na mesma transação, um ponto positivo. Falta verificar restaurante, estado do pedido e autorização.
8. A fila da cozinha filtra restaurante pelo JWT e status `PENDENTE`/`PREPARANDO`; não inclui os itens que precisam ser preparados.
9. As rotas de cozinha exigem `COZINHEIRO`, mas não há provisionamento desse perfil. A alteração por ID não filtra restaurante.
10. Eventos são enviados globalmente, sem autenticação do socket ou sala por restaurante. A rota de status de pedidos não emite o evento que a rota de cozinha emite.

## Problemas priorizados

P0 = resolver antes de expor a dados reais; P1 = bloqueio funcional/integridade; P2 = manutenção e operação. “Reproduzido” usa código real com dependências simuladas, sem banco; “inspeção” descreve evidência estática, sem teste HTTP completo.

| ID | Prioridade | Achado e efeito | Evidência / validação |
| --- | --- | --- | --- |
| BK-01 | P0 | CRUD de restaurantes e mutações de garçons públicos | Controllers respectivos; inspeção |
| BK-02 | P0 | JWT nas demais rotas não restringe recursos ao restaurante do usuário; IDs do cliente controlam leituras/mutações | Controllers e SQL sem escopo; inspeção. GET da cozinha é exceção e usa o tenant do JWT |
| BK-03 | P0 | Socket sem autenticação e broadcast global de pedidos | `cozinha.gateway.ts:11,19`; emissão global reproduzida |
| BK-04 | P0 | JWT usa `default_secret` quando configuração falta; exemplo contém segredo literal | `autenticacao.module.ts`, `jwt.strategy.ts`, `.env.example`; inspeção |
| BK-05 | P1 | NanoID × `IsUUID` bloqueia referências entre cadastros | `gerador-id.util.ts` e cinco DTOs; reproduzido |
| BK-06 | P1 | Mappers ignoram snake_case; pedido retorna total 0 e perde mesa, garçom e data | Repositórios garçom/mesa/item/pedido; reproduzido |
| BK-07 | P1 | Onboarding, credenciais de garçom e perfil de cozinha incompletos | Login, DTO combinado sem uso, schema; inspeção |
| BK-08 | P1 | PUT com `any` e status extraído como string escapam da validação de domínio | Controllers; status inválido passa pelo pipe em reprodução |
| BK-09 | P1 | Sem transições de status, consistência de tenant ou restrição a itens em pedidos encerrados | Casos de uso/SQL pedido e cozinha; inspeção |
| BK-10 | P1 | Produção não inicia: `dist/main` não é gerado; saída é `dist/src/main.js` | Build e `npm run start:prod`; reproduzido |
| BK-11 | P1 | Cozinha recebe pedido vazio e fila sem itens; evento de inclusão ausente | CriarPedido, AdicionarItem e SELECT da fila; inspeção |
| BK-12 | P2 | Atualização inexistente pode gerar 500; exclusão dependente falha por FK sem tradução | Mappers e DELETEs; TypeError de restaurante reproduzido |
| BK-13 | P2 | Valores NUMERIC retornam string apesar dos tipos number | Mapper item; reproduzido com linha equivalente à resposta padrão do pg |
| BK-14 | P2 | Pools/DDL duplicados, ausência de migrations e PORT ignorada | Módulos, DatabaseService e main; inspeção |
| BK-15 | P1 | Cobertura de negócio ausente; E2E depende de banco e script manual apaga dados | `test`, `test-integration.ts:35`; E2E executado sem banco falhou |

SQL usa parâmetros para valores nos caminhos revisados, e a inclusão de itens é transacional. Esses pontos não resolvem as falhas de autorização e de regras de negócio acima.

## Ordem de implementação sugerida

- [ ] **Etapa 1 — proteção:** BK-01 a BK-04; definir matriz de permissões, contexto autenticado e isolamento HTTP/Socket.IO. Aceite: testes com dois restaurantes e cliente sem token, sem leitura, mutação ou evento cruzado.
- [ ] **Etapa 2 — fluxo executável:** BK-05 a BK-07 e BK-10; escolher formato de ID, corrigir mappers, implementar onboarding/credenciais e corrigir entrada de produção. Aceite: cadastrar restaurante → admin → funcionário → mesa → item → pedido usando IDs reais retornados.
- [ ] **Etapa 3 — operação consistente:** BK-08, BK-09, BK-11 a BK-13; DTOs completos, transições, dinheiro, detalhes de itens e eventos coerentes. Aceite: pedido com itens, total exato, atualização de cozinha autorizada e salão sincronizado.
- [ ] **Etapa 4 — manutenção:** BK-14 e BK-15; migrations, pool compartilhado, configuração validada, testes isolados e CI. Aceite: instalação limpa, migration em banco vazio/existente, build, testes e lint aprovados.

As etapas não substituem os critérios de aceite dos contextos por módulo. Decisões pendentes: NanoID ou UUID; identidade unificada ou por perfil; transições permitidas e papel do admin na cozinha; unidade/origem dos tempos; momento de enviar pedido à cozinha; política de exclusão e encerramento de mesa.

## Instalação e evidências

Dependências instaladas pelo lockfile com `npm ci`, sem alteração de `package.json`/`package-lock.json`. Build e teste unitário passaram; E2E, lint e start de produção apresentaram falhas descritas em [Validação do backend](docs/VALIDACAO_BACKEND.md).

Há um [diagnóstico reproduzível](docs/diagnostico-backend.cjs) com nove cenários, sem acesso ao PostgreSQL. Ele confirma os defeitos atuais: saída com sucesso **não** significa backend corrigido.

Esta entrega documenta e diagnostica; não altera regras da aplicação, não configura credenciais e não executa `test-integration.ts`, `add_columns.js` ou os geradores `build-clean*.js`.
