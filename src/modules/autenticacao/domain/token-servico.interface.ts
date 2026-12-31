import type { ClaimsOperador } from '../../../common/interfaces/sessao';
export abstract class ITokenService {
  abstract gerarToken(payload: ClaimsOperador): string;
}
