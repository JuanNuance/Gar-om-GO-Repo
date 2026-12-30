import { IsIdRecurso } from '../../../../common/decorators/id-recurso.decorator';
import { IsInt, IsNotEmpty, Min } from 'class-validator';

export class AdicionarItemPedidoDto {
  @IsIdRecurso()
  @IsNotEmpty()
  pedidoId: string;

  @IsIdRecurso()
  @IsNotEmpty()
  itemId: string;

  @IsInt()
  @Min(1)
  quantidade: number;
}
