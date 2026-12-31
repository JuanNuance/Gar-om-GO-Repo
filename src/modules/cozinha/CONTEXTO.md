# Cozinha

GET /cozinha/pedidos exige COZINHEIRO e lista pedidos PENDENTE e PREPARANDO do restaurante em ordem de criação, com mesa e itens. O evento novoPedido usa a mesma projeção.

PATCH /cozinha/pedidos/:id/status aceita COZINHEIRO e ADMIN. O cozinheiro inicia o preparo de um PENDENTE com itens e pode ajustar os tempos enquanto o pedido estiver PREPARANDO. O administrador segue a matriz de transições do restaurante. O salão confirma a entrega ao cliente. As duas rotas de status usam o mesmo caso de uso e o mesmo DTO.

tempoPreparo e tempoEspera são opcionais. Envie números JSON inteiros entre 0 e 2147483647, o intervalo não negativo da coluna INTEGER. A omissão preserva o valor persistido. O ajuste de tempos durante o preparo usa PATCH com status PREPARANDO e ao menos um desses campos. A unidade e a origem dos tempos aguardam definição de produto.

GET /cozinha/eventos usa JWT bearer. A distribuição considera o restaurante e o papel do token. A desconexão libera a assinatura e o vencimento do JWT encerra o stream. O serviço emite statusPedidoAlterado após o commit de uma mudança de estado. Um ajuste apenas de tempo pode ser consultado na fila. Uma interrupção entre commit e notificação exige sincronização pela consulta HTTP. A operação com várias réplicas requer distribuição dos eventos entre processos.

[Matriz de papéis e transições](../pedido/CONTEXTO.md) · [Perfis, eventos e reconexão](../../../README.md#consumir-os-eventos)

A fila e o detalhe compartilham a projeção com JOIN e agregação por pedido. A migration 002 indexa as linhas por pedido e ID. O diagnóstico mede 1 e 100 pedidos e verifica que o plano não repete uma varredura integral de pedido_item por pedido.
