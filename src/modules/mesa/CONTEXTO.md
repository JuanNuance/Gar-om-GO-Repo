# Contexto — MesaModule

## Implementação nesta branch

ADMIN administra mesas e o salão pode consultá-las com GET /mesas e GET /mesas/:id. O banco restringe cada leitura ou alteração ao restaurante do JWT. O DTO de edição valida os campos permitidos e impede a transferência da mesa.

## Registro da revisão inicial

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../../CONTEXTO_BACKEND.md)

## O que faz

`CriarMesaUseCase` cria mesa DISPONIVEL com número/capacidade inteiros positivos e restauranteId. Estados declarados: DISPONIVEL, OCUPADA e RESERVADA. Repositório tem criar, listarTodas, buscarPorId, alterarStatus, atualizar e deletar. Somente POST/PUT/DELETE são expostos em `/mesas`, todos com JwtAuthGuard. Não existe GET HTTP de mesas.

## Problemas encontrados

- **BK-02/P0:** JWT sem checagem de tenant/papel; body pode apontar outro restaurante e PUT pode trocar o vínculo.
- **BK-05/BK-06/P1:** restauranteId UUID no DTO versus NanoID do produtor; mapper não lê `restaurante_id`.
- PUT com any permite capacidade/número negativos e status arbitrário; schema não tem CHECKs. Não há unicidade `(restaurante_id, numero)`.
- `listarTodas()` retorna todos os restaurantes e não recebe escopo. Ainda não é rota, mas não deve ser exposto sem revisão.
- Pedido não ocupa/libera mesa, e não há caso de uso para reserva ou regra de pedidos simultâneos por mesa. Estados declarados não equivalem a fluxo implementado.
- Alterações inexistentes podem gerar TypeError, e exclusão com pedidos falha por FK.

## Especificações a implementar

- [ ] **MES-01/P0 — acesso e escopo:** derivar tenant do usuário e verificar papel em mutações/consultas. Aceite: operador A não consulta/edita mesa B, mesmo conhecendo o ID.
- [ ] **MES-02/P1 — dados válidos:** corrigir mapper/IDs, criar DTO de atualização e impor número/capacidade positivos, status enum e unicidade por restaurante no banco. Aceite: mesmo número em restaurantes distintos é permitido; repetido no mesmo retorna 409.
- [ ] **MES-03/P1 — consulta operacional:** criar GET de mesas do restaurante autenticado e consulta por ID dentro do tenant. Aceite: salão consegue selecionar uma mesa usando ID emitido pela API, sem listar outros restaurantes.
- [ ] **MES-04/P1 — ciclo de atendimento:** definir ocupação, liberação, cancelamento, reserva e múltiplos pedidos por mesa. Integrar transacionalmente ao fluxo de pedido escolhido. Aceite: concorrência não cria combinação de mesa/pedido proibida e encerramento respeita pedidos ainda abertos.
- [ ] **MES-05/P2 — erros/histórico:** 404 em ausência, erro de negócio para exclusão incompatível, política de inativação quando houver histórico. Aceite: não há 500 por falta de registro ou violação previsível de FK.

## Testes necessários

Mapper; criação com ID retornado por restaurante; duplicidade; validação de PUT; GET isolado; tenant cruzado; transições de mesa; concorrência ao abrir/encerrar atendimento; exclusão com pedido.
