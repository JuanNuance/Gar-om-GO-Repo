# Contexto — infraestrutura compartilhada

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../CONTEXTO_BACKEND.md)

## Responsabilidade e dependências

`DatabaseService` encapsula `pg.Pool`, executa DDL no `onModuleInit`, oferece `query` e `transaction` (BEGIN/COMMIT/ROLLBACK, release em finally), e fecha o pool no `onModuleDestroy`. Depende de `DIRECT_URL`. O DDL cria sete tabelas. `BcryptHashService` implementa hash/compare com custo 10. `gerarId()` importa `nanoid` dinamicamente. Guards e decorators implementam JWT e dois conjuntos redundantes de roles/cargos.

## Problemas e evidências

- **BK-05/P1:** gerador produz NanoID padrão, enquanto cinco DTOs relacionais exigem UUID. Confirmado executando o gerador e a validação dos DTOs.
- **BK-14/P2:** sete módulos registram DatabaseService localmente: administrador, restaurante, garçom, mesa, item, pedido e cozinha. Cada provider constrói um Pool e repete o DDL. Não é singleton compartilhado entre módulos.
- `CREATE TABLE IF NOT EXISTS` não atualiza tabelas existentes. Colunas novas no código não são uma migration; `add_columns.js` é uma alteração manual fora de controle de versão de schema.
- Faltam CHECKs de preços, quantidades, tempos, capacidades, categorias e status; faltam índices para FKs/consultas e restrições de unicidade do domínio. Dimensionar índices com planos reais, sem assumir ganho medido.
- `administrador.restaurante_id` permite NULL; não há garantia composta de pertencimento entre recursos usados em pedidos.
- Guards `RolesGuard` e `CargosGuard` duplicam comportamento e usam `user.role.includes(...)`; se role for string, a comparação é por substring, não igualdade. RolesGuard não é utilizado nas rotas atuais.
- `query<T = any>` e linhas não tipadas ocultam divergência snake_case/camelCase. NUMERIC do pg chega normalmente como string, não como o `number` declarado nas entidades.
- Não há configuração explícita de limites/tempo de espera do pool, statement timeout ou observabilidade de consultas. Configuração TLS depende da URL; não foi verificada conexão real.

## Especificações a implementar

- [ ] **COM-01/P1 — IDs:** decidir NanoID ou UUID para recursos, documentar formato e alinhar gerador, DTOs, parâmetros e dados existentes. Aceite: todos os IDs emitidos pela API passam nas entradas relacionais, sem afrouxar a validação para qualquer string.
- [ ] **COM-02/P2 — banco compartilhado:** criar DatabaseModule que exporte um único DatabaseService e seja importado pelos consumidores. Aceite: resolução do AppModule produz um pool compartilhado e encerra-o uma vez.
- [x] **COM-03/P1 — migrations:** substituir DDL de startup por migrations versionadas com estratégia de aplicação/rollback e usuário de runtime sem DDL. Aceite: banco vazio e schema anterior chegam à mesma versão; falha não deixa alteração parcial.
- [ ] **COM-04/P1 — integridade:** adicionar CHECKs e restrições de domínio após avaliar dados legados; exigir tenant de usuário operacional; garantir vínculos de restaurante no domínio e, quando viável, no schema. Aceite: quantidade negativa e vínculo cruzado são rejeitados mesmo fora do controller.
- [x] **COM-05/P1 — autorização:** unificar decorator/guard, enum de papéis e usuário autenticado tipado; comparar papel por igualdade ou conjunto validado. Aceite: ausência de identidade, papel incorreto e recurso de outro restaurante não passam nas rotas protegidas.
- [ ] **COM-06/P1 — mapeamento:** definir tipos de linhas SQL e mappers explícitos de snake_case; política única para dinheiro (centavos inteiros ou decimal exato). Aceite: round-trip preserva relações, total e data; JSON financeiro tem formato documentado.
- [ ] **COM-07/P2 — erros e operação:** traduzir violações conhecidas do pg em erros HTTP de domínio, definir timeouts, limites, logs sem dados sensíveis e fechamento gracioso. Aceite: conflito retorna 409, ausência retorna 404 e falhas não expõem SQL/credenciais.

## Testes necessários

Rollback e release em sucesso/falha; migrations em PostgreSQL descartável; constraints; instância compartilhada; gerador × todos os DTOs; comparação exata de papéis; serialização de NUMERIC; mappers com nomes reais do banco. Testes com doubles não substituem essas verificações de PostgreSQL.

Cargos e CargosGuard definem a política única de papéis. Roles e RolesGuard são aliases compatíveis. A associação a um restaurante continua sendo verificada nas consultas e mutações dos módulos.

O deploy usa `npm run db:migrate` antes do startup. A migration 001 adota o schema anterior sem apagar tabelas ou registros. A ferramenta serializa migradores com advisory lock e confirma DDL e histórico na mesma transação. Erros revertem o lote. Após um commit, mudanças corretivas usam nova migration ou restauração de backup. Não edite migrations aplicadas.
