import { IsEnum, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { StatusPedido } from '../../domain/pedido.entity';

export class AlterarStatusPedidoDto {
  @IsEnum(StatusPedido)
  status: StatusPedido;

  @ValidateIf((_, valor) => valor !== undefined)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  tempoPreparo?: number;

  @ValidateIf((_, valor) => valor !== undefined)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  tempoEspera?: number;
}
