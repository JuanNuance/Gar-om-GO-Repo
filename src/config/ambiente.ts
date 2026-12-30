import { segredoJwt } from '../modules/autenticacao/infrastructure/segredo-jwt';

function url(valor: unknown, nome: string): URL {
  try {
    if (typeof valor === 'string') return new URL(valor);
  } catch {
    // A mensagem identifica a variável sem expor credenciais.
  }
  throw new Error(nome + ' inválida');
}

export function validarAmbiente(env: Record<string, unknown>) {
  const banco = url(env.DIRECT_URL, 'DIRECT_URL');
  if (!['postgres:', 'postgresql:'].includes(banco.protocol) || !banco.hostname)
    throw new Error('DIRECT_URL deve ser uma URL PostgreSQL');
  segredoJwt(typeof env.JWT_SECRET === 'string' ? env.JWT_SECRET : undefined);
  const porta = env.PORT ?? '3000';
  if (typeof porta !== 'string') throw new Error('PORT inválida');
  if (!/^\d+$/.test(porta) || Number(porta) < 1 || Number(porta) > 65535)
    throw new Error('PORT deve estar entre 1 e 65535');
  const configuradas = env.CORS_ORIGINS ?? '';
  if (typeof configuradas !== 'string')
    throw new Error('CORS_ORIGINS inválida');
  const origens = configuradas.trim()
    ? configuradas.split(',').map((valor) => {
        const origem = url(valor.trim(), 'CORS_ORIGINS');
        if (
          !['http:', 'https:'].includes(origem.protocol) ||
          origem.username ||
          origem.password ||
          origem.pathname !== '/' ||
          origem.search ||
          origem.hash
        )
          throw new Error('CORS_ORIGINS deve conter origens HTTP ou HTTPS');
        return origem.origin;
      })
    : [];
  return { ...env, PORT: Number(porta), CORS_PERMITIDAS: origens };
}
