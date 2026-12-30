# Contexto — GarcomModule

## Implementação nesta branch

As rotas de cadastro e gestão de garçom exigem ADMIN do restaurante. POST /garcom aceita nome e email. O restaurante vem do JWT. Para criar credenciais, use POST /auth/garcons após o cadastro, com a frente de identidade integrada. Atualizar o nome ou e-mail sincroniza a credencial existente na mesma transação.

## Registro da revisão inicial

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../../CONTEXTO_BACKEND.md)

## O que faz

Cria garçom com role GARCOM via `CriarGarcomUseCase` e gerador de ID. Repositório permite cadastrar, listar por restaurante, atualizar e excluir. Entidade tem id, nome, e-mail, restauranteId e role. Depende do DatabaseService.

| Rota | Proteção atual |
| --- | --- |
| POST /garcom | Pública |
| GET /garcom/restaurante/:id | JWT, sem vínculo com o restaurante pedido |
| PUT /garcom/:id | Pública, body any |
| DELETE /garcom/:id | Pública |

## Problemas encontrados

- **BK-01/BK-02/P0:** mutações públicas e listagem sem isolamento. UPDATE aceita `restauranteId` e `role` enviados pelo cliente, sem política de autorização. Alterar role aqui não concede automaticamente login, pois o login não consulta garçom; continua sendo corrupção de dados/permissões do cadastro.
- **BK-05/P1:** DTO exige restauranteId UUID, incompatível com restaurante criado por NanoID.
- **BK-06/P1:** mapper usa `restauranteid || restauranteId`, mas SQL retorna `restaurante_id`; resultado perde o vínculo. Reproduzido com linha do formato PostgreSQL.
- **BK-07/P1:** DTO exige `senha`, mas caso de uso a descarta; não há hash na entidade/tabela e import bcrypt está sem uso. Garçom cadastrado não autentica no login atual.
- UPDATE inexistente falha no mapper e DELETE com pedidos pode violar FK. E-mail não tem política de normalização, e conflito não é traduzido.

## Especificações a implementar

- [ ] **GAR-01/P0 — administração do quadro:** exigir papel autorizado e mesmo restaurante nas quatro rotas; derivar tenant do contexto autenticado e impedir alteração livre de role/tenant. Aceite: garçom/anônimo não administra equipe, e admin A não altera B.
- [ ] **GAR-02/P1 — identidade funcional:** implementar credencial via modelo decidido em AUTH-02/ADM-02, com hash e vínculo único ao operador. Aceite: cadastro autorizado produz funcionário que consegue login com a senha definida; senha/hash nunca voltam na resposta.
- [ ] **GAR-03/P1 — persistência:** ler `restaurante_id`, alinhar IDs e usar tipos SQL explícitos. Aceite: criação/listagem/alteração preservam restauranteId verdadeiro.
- [ ] **GAR-04/P1 — contratos:** DTO de atualização, validação/normalização de e-mail e limites; traduzir inexistência/duplicidade para 404/409. Aceite: alteração de papel não prevista e tenant arbitrário são rejeitados.
- [ ] **GAR-05/P2 — desligamento:** definir inativação em vez de exclusão quando houver pedidos, preservando autoria/histórico. Aceite: desligar funcionário não remove pedidos nem permite nova autenticação.

## Testes necessários

Cadastro e login de garçom, mapper snake_case, referências com IDs reais, e-mail duplicado, alteração/exclusão inexistente, funcionário com histórico, dois restaurantes e matriz de papéis.
