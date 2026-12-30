# Pedido

O JWT identifica o restaurante e o operador em todas as rotas. No salão, o garçom abre pedidos em seu próprio nome e só altera seus pedidos. O administrador pode operar em nome de um garçom do mesmo restaurante. Inclusão de item, envio e mudança de status verificam o pedido sob bloqueio de linha. Os DTOs de referência aceitam NanoID e UUID.

## Regras adotadas para o fluxo atual

| Operação | Estado inicial | Resultado | Quem pode executar |
| --- | --- | --- | --- |
| POST /pedidos | — | RASCUNHO com total zero | GARCOM autor ou ADMIN |
| POST /pedidos/item | RASCUNHO | Acrescenta item e atualiza o total na mesma transação | GARCOM autor ou ADMIN |
| POST /pedidos/:id/enviar | RASCUNHO com itens | PENDENTE | GARCOM autor ou ADMIN |
| PATCH de status | RASCUNHO ou PENDENTE | CANCELADO | GARCOM autor ou ADMIN |
| PATCH de status | PENDENTE com itens | PREPARANDO | COZINHEIRO ou ADMIN |
| PATCH de status | PREPARANDO | ENTREGUE | GARCOM autor ou ADMIN |
| PATCH de status | ENTREGUE | FINALIZADO | GARCOM autor ou ADMIN |

O garçom confirma a entrega ao cliente. FINALIZADO representa o encerramento operacional do pedido. FINALIZADO e CANCELADO são terminais. Tentativas de pular etapas, reabrir o pedido ou cancelar depois do início do preparo retornam 409. Repetir um PATCH com o mesmo estado também retorna 409, exceto para ajustar tempos durante o preparo.

As duas rotas de status usam essas regras. A rota /cozinha/pedidos/:id/status exige COZINHEIRO ou ADMIN. A rota /pedidos/:id/status atende também o GARCOM. Um pedido de outro restaurante retorna 404 para um operador habilitado na rota. Um garçom que tenta alterar o pedido de um colega recebe 403.

O envio exige itens e emite novoPedido após o commit. Repetir o envio de um pedido já enviado retorna o estado atual sem nova notificação. Para compatibilidade, incluir o primeiro item em um PENDENTE legado vazio recupera o pedido como RASCUNHO. O envio vazio e a inclusão após envio retornam 409. GET /pedidos/restaurante/:id e os eventos de status continuam disponíveis no escopo do restaurante.

## Decisões pendentes

O produto ainda precisa definir idempotência de criação e inclusão, política de arredondamento, encerramento da mesa e eventuais exceções ao cancelamento após o início do preparo.

[Contrato do cliente](../../../README.md#consumir-os-eventos)
