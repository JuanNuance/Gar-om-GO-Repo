import type { Papel } from '../interfaces/sessao';
import { SetMetadata } from '@nestjs/common';

export const CHAVE_CARGOS = 'cargos';
export const Cargos = (...cargos: Papel[]) => SetMetadata(CHAVE_CARGOS, cargos);
