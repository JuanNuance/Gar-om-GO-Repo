import { IsIdRecurso } from '../../../../common/decorators/id-recurso.decorator';
import { IsNotEmpty } from 'class-validator';

export class CriarPedidoDto {
  @IsIdRecurso()
  @IsNotEmpty()
  mesaId: string;

  @IsIdRecurso()
  @IsNotEmpty()
  garcomId: string;
}
