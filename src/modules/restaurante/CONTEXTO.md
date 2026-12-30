# Contexto — RestauranteModule

## Implementação nesta branch

O ADMIN consulta e altera apenas o próprio restaurante. A listagem usa o restaurante do JWT e as rotas por ID verificam o mesmo vínculo. A criação de restaurante foi transferida para POST /auth/onboarding da frente de identidade.

## Registro da revisão inicial

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../../CONTEXTO_BACKEND.md)

## O que faz

`CriarRestauranteUseCase` gera ID e persiste `Restaurante(id, nome, cnpj, endereco)`. `PgRestauranteRepository` cria, lista por nome, atualiza com COALESCE e exclui. Depende de DatabaseService; o módulo não exporta seu repositório para outros módulos.

| Rota | Proteção atual | Comportamento |
| --- | --- | --- |
| POST /restaurantes | Pública | Valida CriarRestauranteDto e cria somente restaurante |
| GET /restaurantes | Pública | Lista todos os restaurantes, sem paginação |
| PUT /restaurantes/:id | Pública | Atualização parcial com body any |
| DELETE /restaurantes/:id | Pública | Exclui por ID, sujeito às FKs |

## O que pode estar errado

- **BK-01/BK-02/P0:** qualquer cliente pode listar/alterar/excluir; ausência de tenant e papel nas mutações.
- **BK-05/P1:** ID gerado não é aceito pelos DTOs dos cadastros dependentes.
- `CriarRestauranteComAdministradorDto` existe, mas não é usado por rota/caso de uso. Criar restaurante não cria credenciais para login.
- CNPJ é validado apenas por comprimento no DTO ativo: aceita 14 letras e não verifica dígitos; schema não tem unicidade de CNPJ. Normalização e regra fiscal precisam ser especificadas antes de implementar validação completa.
- PUT sem DTO ignora regras de criação. UPDATE sem linhas passa `undefined` ao mapper e lança TypeError, confirmado localmente. DELETE inexistente retorna sucesso e DELETE com dependências causa erro de FK sem tradução.

## Especificações a implementar

- [ ] **RST-01/P0 — acesso:** explicitar se onboarding será público; exigir autenticação e vínculo nas demais operações, separando eventual administração global. Aceite: usuário do restaurante A não altera/exclui B; anônimo não acessa operações administrativas.
- [ ] **RST-02/P1 — onboarding atômico:** implementar restaurante + administrador usando contrato combinado revisado, hash via IHashService e transação compartilhada. Aceite: resposta permite iniciar login, não contém hash/senha; erro de e-mail/CNPJ desfaz ambos os inserts.
- [ ] **RST-03/P1 — contratos:** adotar formato de ID decidido em COM-01, normalizar CNPJ e e-mail, criar DTO de alteração, limites de campos e tratamento de conflito. Aceite: CNPJ inválido/duplicado gera 400/409 conforme contrato; ausência retorna 404; campos extras não são aceitos.
- [ ] **RST-04/P2 — ciclo de vida:** decidir exclusão lógica ou bloqueio de exclusão com dependências. Aceite: histórico de pedidos não é perdido e tentativa incompatível retorna erro de negócio documentado.
- [ ] **RST-05/P2 — consultas:** paginação e autorização da listagem; atualizações passam por caso de uso quando houver regras. Aceite: resposta não inclui restaurantes fora do escopo autorizado.

## Testes de aceite

Onboarding + login; rollback em duplicidade; CNPJ normalizado; matriz de acesso com dois restaurantes; ID utilizável no cadastro de mesa; atualização inexistente; exclusão com histórico. Nenhum destes fluxos possui teste automatizado de negócio hoje.
