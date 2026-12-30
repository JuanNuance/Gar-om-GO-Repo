# Contexto — AdministradorModule

## Implementação nesta branch

A tabela administrador armazena as credenciais de ADMIN, GARCOM e COZINHEIRO. Para novos garçons a FK garcom_id vincula a conta ao cadastro e remove a credencial ao excluir o garçom. Contas legadas continuam sujeitas à validação do papel e do restaurante no login.

Antes de atualizar uma instalação existente, confira colisões nos dados. Resolva cada duplicidade antes de criar os índices únicos. As consultas abaixo retornam somente contagens.

```sql
SELECT count(*) FROM administrador GROUP BY lower(btrim(email)) HAVING count(*) > 1;
SELECT count(*) FROM restaurante GROUP BY cnpj HAVING count(*) > 1;
```

## Registro da revisão inicial

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../../CONTEXTO_BACKEND.md)

## O que faz

Módulo de persistência, sem controller, DTO próprio ou caso de uso de cadastro. Exporta a classe abstrata `IAdministradorRepository` como token de DI. `PgAdministradorRepository` implementa `save()` e `findByEmail()`; o login depende deste último.

Entidade: id, nome, e-mail, passwordHash, restauranteId e role (padrão ADMIN). Tabela `administrador` tem e-mail único e restaurante opcional. O mapper deste repositório já usa `password_hash` e `restaurante_id` corretamente.

## Lacunas observadas

- **BK-07/P1:** não há caminho HTTP/caso de uso ativo para criar a primeira credencial. Não confundir o DTO combinado de restaurante com implementação disponível.
- O repositório salva o `passwordHash` recebido sem gerar hash; isso é aceitável como persistência, mas precisa de um caso de uso obrigatório que aplique o hash.
- A role é string livre e a tabela pode armazenar qualquer valor. O login assina a role salva. Não há provisionamento formal de COZINHEIRO, mesmo que uma gravação manual nessa tabela permita atribuir o valor.
- Relação opcional no schema permite identidade sem restaurante; o resto do sistema usa `restauranteId` como escopo operacional.
- Não há normalização consistente de e-mail, alteração de senha, desativação, revogação de sessão ou consulta por ID para validar conta ativa.

## Especificações a implementar

- [ ] **ADM-01/P1 — criação segura:** integrar ao onboarding transacional RST-02; aplicar hash antes de persistir e proibir hash em respostas/logs. Aceite: senha fictícia cadastrada funciona no login e não é armazenada em texto puro.
- [ ] **ADM-02/P0 — identidade e papéis:** decidir se administrador é exclusivamente ADMIN ou se haverá entidade unificada de usuário para funcionários; restringir papéis e quem pode atribuí-los. Aceite: usuário comum não concede privilégios; todo operador tem restaurante válido.
- [ ] **ADM-03/P1 — e-mail:** normalização e unicidade coerentes, conflito 409 e invariantes de tenant. Aceite: variações de caixa seguem política única, sem contas duplicadas acidentais.
- [ ] **ADM-04/P2 — ciclo de conta:** modelar ativo/inativo e troca/redefinição de senha com revogação conforme política de sessão. Aceite: conta desativada não obtém novas sessões; comportamento dos tokens já emitidos é documentado e testado.
- [ ] **ADM-05/P2 — interface:** adicionar métodos necessários por casos de uso reais e tipos de linha SQL; manter persistência desacoplada do transporte. Aceite: autenticação consegue consultar identidade/estado sem expor dados privados.

## Testes necessários

Round-trip do hash e tenant; busca de e-mail inexistente; duplicidade normalizada; onboarding com rollback; restrição de papéis; resposta sem hash; conta sem restaurante/conta desativada.
