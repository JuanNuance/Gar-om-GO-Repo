# Contexto — ItemModule (cardápio)

## Implementação nesta branch

ADMIN administra itens do próprio restaurante. ADMIN, GARCOM e COZINHEIRO podem consultar o cardápio no seu restaurante. As consultas e mutações de itens usam o tenant no SQL. A resposta mapeia restaurante_id e o preço do PostgreSQL para os campos da API.

## Registro da revisão inicial

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../../CONTEXTO_BACKEND.md)

## O que faz

Cria e gerencia itens de cardápio: nome, descrição opcional, preço, categoria (BEBIDAS/PRATOS/SOBREMESAS) e restauranteId. `CriarItemUseCase` gera ID e usa descrição nula se ausente/vazia. `PgItemRepository` cria, lista por restaurante, busca por ID, atualiza e exclui. Exporta ITEM_REPOSITORY para PedidoModule, que busca o preço do item ao adicioná-lo ao pedido.

POST `/itens`, GET `/itens/restaurante/:id`, PUT `/itens/:id` e DELETE `/itens/:id` exigem JWT, sem checagem de papel/tenant.

## Problemas encontrados

- **BK-02/P0:** consultas e mutações podem atingir outro restaurante. UPDATE permite trocar restauranteId.
- **BK-05/BK-06/P1:** UUID exigido para restaurante versus NanoID; mapper perde `restaurante_id`.
- **BK-13/P2:** `preco` é NUMERIC no PostgreSQL e chega como string padrão do pg; entidade declara number e mapper não converte. Confirmado com linha equivalente ao retorno do driver. Multiplicação em pedido converte implicitamente, sem resolver contrato monetário/precisão.
- Validação atual de preço só exige número >= 0, sem escala máxima de duas casas nem limite compatível com DECIMAL(10,2). PUT sem DTO contorna até essas regras.
- `COALESCE` no UPDATE impede limpar descrição enviando null. UPDATE inexistente gera erro no mapper. Item usado em pedido não pode ser removido por causa da FK sem política explícita.
- Não há disponibilidade/inativação de item nem regra para evitar venda de item desativado.

## Especificações a implementar

- [ ] **ITE-01/P0 — autorização:** limitar administração do cardápio ao papel autorizado no tenant e consultas ao escopo permitido. Aceite: usuário A não edita nem usa preço de item B em pedido A.
- [ ] **ITE-02/P1 — identidade/mapeamento:** corrigir `restaurante_id` e alinhar formato de IDs. Aceite: item recém-criado mantém vínculo e pode ser adicionado usando IDs reais retornados.
- [ ] **ITE-03/P1 — dinheiro:** definir centavos inteiros ou decimal exato para API/persistência/cálculo; validar escala, faixa e arredondamento. Aceite: 0,10 + 0,20 e quantidades múltiplas têm total exato conforme contrato, sem string/number ambíguo.
- [ ] **ITE-04/P1 — atualização:** DTO explícito, enum de categoria, limites e semântica para limpar descrição; responder 404/409 previsíveis. Aceite: preço negativo/categoria arbitrária/tenant trocado são rejeitados.
- [ ] **ITE-05/P2 — disponibilidade e histórico:** definir item ativo/inativo; manter preço unitário histórico em pedido_item; bloquear novas inclusões de indisponíveis. Aceite: alteração de preço não muda pedido já lançado e inativação preserva histórico.
- [ ] **ITE-06/P2 — consultas:** paginação/filtros por categoria e disponibilidade dentro do tenant, conforme necessidade do cliente. Aceite: resultados não incluem itens fora do escopo.

## Testes necessários

Round-trip com NUMERIC real; escala/faixa de preço; subtotal exato; alteração de preço após inclusão; descrição nula; categoria inválida; item inexistente; histórico e isolamento de restaurantes.
