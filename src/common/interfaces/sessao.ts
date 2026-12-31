export const papeis = ['ADMIN', 'GARCOM', 'COZINHEIRO'] as const;
export type Papel = (typeof papeis)[number];

export function papelReconhecido(valor: unknown): valor is Papel {
  return papeis.some((papel) => papel === valor);
}

export interface ClaimsOperador {
  sub: string;
  email: string;
  restauranteId: string;
  role: Papel;
}

export interface UsuarioAutenticado extends Omit<ClaimsOperador, 'sub'> {
  usuarioId: string;
  exp: number;
}
