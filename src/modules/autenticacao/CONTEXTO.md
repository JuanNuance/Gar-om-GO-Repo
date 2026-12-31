# Contexto — AutenticacaoModule

## Implementação nesta branch

POST /auth/onboarding é público e cria o restaurante e o primeiro ADMIN na mesma transação. Envie nomeRestaurante, cnpj (14 dígitos), endereco, nomeAdministrador, emailAdministrador e senhaAdministrador. Faça login em POST /auth/login com email e password para obter o JWT.

Com JWT de ADMIN, POST /auth/garcons recebe garcomId e senha para um garçom já cadastrado no restaurante. POST /auth/cozinheiros recebe nome, email e senha. O servidor define o papel e o restaurante. O JWT do garçom usa o ID do cadastro como sub. O banco impõe unicidade de e-mail normalizado e o bcrypt armazena somente o hash da senha.

## Registro da revisão inicial

Após a migração, o stream SSE exige JWT com restaurante, papel e expiração. A configuração de autenticação exige JWT_SECRET. Os DTOs de referência aceitam NanoID e UUID. O provisionamento de funcionários permanece pendente.

## Diagnóstico histórico anterior à migração SSE

[Mapa geral](../../../CONTEXTO_BACKEND.md)

## Fluxo implementado

`POST /auth/login`, público, recebe `{ email, password }` com e-mail válido e senha de ao menos seis caracteres. `LoginUseCase` consulta somente `IAdministradorRepository`, compara bcrypt e retorna `{ accessToken, administrador: { id, nome, email, role } }`. Conta ausente/senha incorreta retornam 401 com a mesma mensagem.

`NestJwtService` assina `{ sub, email, role, restauranteId }`, com expiração de um dia. `JwtStrategy` lê bearer token, verifica assinatura/expiração e cria `req.user = { usuarioId, email, role, restauranteId }`. Depende de AdministradorModule, Passport, JwtModule, ConfigService e IHashService. Não há logout, refresh ou login de garçom/cozinheiro próprios.

## Problemas observados

- **BK-04/P0:** emissão e validação aceitam fallback literal `default_secret`. Falta configuração deve impedir startup. O segredo de exemplo também é literal e deve virar placeholder, sem reutilização em execução real.
- **BK-07/P1:** login só consulta administrador. Garçom não tem hash persistido; cozinheiro não tem fluxo de cadastro. As rotas de cozinha exigem COZINHEIRO e o admin padrão é ADMIN, sem hierarquia de papéis.
- Payload e usuário são `any`; `validate()` apenas copia claims e não verifica conta ativa/existência/vínculo atual. Tokens podem continuar válidos após mudanças de conta até expirar.
- Não há limitação de tentativas nem política de sessão/revogação definida. Resposta de login não inclui restauranteId, embora o claim exista; decidir contrato necessário ao cliente.

## Especificações a implementar

- [x] **AUTH-01/P0 — configuração obrigatória:** segredo forte externo, sem fallback; política explícita de assinatura/expiração e rotação. Aceite: ausência/placeholder de segredo impede inicialização sem expor seu conteúdo.
- [ ] **AUTH-02/P1 — todos os operadores:** definir identidade unificada ou adaptadores por perfil, credenciais persistidas e provisionamento autorizado de ADMIN/GARCOM/COZINHEIRO. Aceite: cada perfil cadastrado autentica e recebe permissões previstas; papel nunca é escolhido livremente no login.
- [x] **AUTH-03/P0 — contexto autenticado:** tipar claims e usuário, validar restaurante e papel, aplicar escopo nos casos de uso/repositórios. Aceite: token expirado/inválido retorna 401; papel insuficiente 403; recursos fora do tenant seguem política de 403/404 consistente.
- [x] **AUTH-04/P1 — proteção de login:** limitar tentativas com política configurável e logs sem senha/token; definir normalização de e-mail. Aceite: excesso gera 429 sem revelar existência da conta.
- [ ] **AUTH-05/P2 — sessão:** definir necessidade de refresh/logout/revogação e efeito da desativação/mudança de papel; implementar somente o contrato escolhido. Aceite: comportamento testado para tokens antigos e usuário inativo.
- [ ] **AUTH-06/P1 — autenticação de sockets:** fornecer verificação compartilhada ao handshake Socket.IO, validando identidade e sala de restaurante no servidor. Aceite: socket anônimo/expirado é rejeitado e cliente não escolhe tenant de outro restaurante.

## Testes necessários

Login correto/incorreto/ausente, hash inválido, segredo ausente, expiração, cada papel, conta inativa, isolamento de tenant e handshake de socket. Não existe cobertura destes casos no repositório atual.

JWT usa HS256 e validade de um dia. Gere um segredo aleatório com `openssl rand -hex 32`. Para rotacionar, substitua JWT_SECRET em todas as instâncias e reinicie de forma coordenada. Tokens emitidos pela chave antiga exigirão novo login.

A emissão usa ClaimsOperador. Após validar assinatura e expiração, Passport só cria a sessão para um papel conhecido e com sujeito, restaurante e e-mail preenchidos.

POST /auth/login conta todas as tentativas por IP antes da validação de credenciais. O padrão é 10 por janela de 60 segundos. LOGIN_MAX_TENTATIVAS e LOGIN_JANELA_SEGUNDOS configuram a política. Ao exceder a janela a API retorna 429 com Retry-After sem registrar credenciais. Contadores ficam em memória por instância. Clientes atrás de um proxy podem compartilhar a cota do proxy. Para escalar em múltiplas réplicas, aplique também o limite no gateway compartilhado.
