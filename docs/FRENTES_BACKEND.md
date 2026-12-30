# Frentes de implementação do backend

As três branches partem de `a03480a`, que contém a migração para SSE. Cada diretório é um checkout Git independente. Para conferir as branches e seus caminhos locais, use `git worktree list`.

| Branch | Worktree | Modelo | Responsabilidade |
| --- | --- | --- | --- |
| `tarefa/isolamento` | `.worktrees/isolamento` | GPT-6.3 Astra | Controlar o acesso aos cadastros de restaurante, garçom, mesa e cardápio |
| `tarefa/identidade` | `.worktrees/identidade` | GPT-6.3 Astra | Criar restaurante e administrador na mesma transação e emitir credenciais de funcionário vinculadas ao restaurante |
| `tarefa/pedidos` | `.worktrees/pedidos` | GPT-6.2 Astra | Associar pedidos ao garçom autenticado e aplicar as regras de transição tanto na cozinha quanto no salão |

## O que revisar em conjunto

1. Um restaurante novo deve conseguir autenticar o primeiro administrador após o cadastro. Se o cadastro falhar, ambos os registros devem ser revertidos.
2. O administrador deve conseguir cadastrar um garçom e provisionar sua credencial. O identificador do garçom no pedido deve corresponder ao sujeito do JWT emitido no login.
3. O escopo das operações de banco deve vir do restaurante autenticado. As consultas e alterações devem respeitá-lo mesmo quando a rota recebe um identificador de recurso.
4. O pedido deve entrar na fila com os itens persistidos. Uma mudança de status deve respeitar o papel, a autoria e o estado atual e publicar o evento SSE somente após a confirmação do banco.
5. A revisão do banco de dados deve considerar instalações existentes, especialmente e-mails normalizados duplicados e CNPJs repetidos.

## Como comparar

Na raiz do repositório, `git diff a03480a...tarefa/identidade` mostra apenas a implementação de identidade. Substitua a branch para revisar as demais. Para testar uma frente, entre na worktree correspondente e execute `npm run build` e `npm test -- --runInBand`. Os contextos de cada módulo na respectiva branch descrevem as alterações de contrato.

## Decisões de comportamento

- Use `POST /auth/onboarding` para cadastrar o restaurante e seu primeiro administrador. Após o login, o ADMIN cadastra a equipe e provisiona credenciais com `POST /auth/garcons` ou `POST /auth/cozinheiros`.
- COZINHEIRO inicia o preparo. O GARCOM responsável confirma a entrega e finaliza o pedido. ADMIN pode realizar as transições válidas do próprio restaurante. O cancelamento pelo salão fica disponível antes do preparo.
- A entrega inclui a branch local `integracao/tres-frentes` com as três implementações juntas. Ela serve para revisão do fluxo inteiro. As três worktrees mantêm as alterações de cada tarefa separadas.
