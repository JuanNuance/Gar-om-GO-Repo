export function segredoJwt(valor: string | undefined): string {
  if (!valor || Buffer.byteLength(valor.trim(), 'utf8') < 32) {
    throw new Error('JWT_SECRET deve conter ao menos 32 bytes de segredo');
  }
  return valor;
}
