import { PartialType } from '@nestjs/swagger';
import { IsEnum, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { IsIdRecurso } from '../../../../common/decorators/id-recurso.decorator';
import { StatusMesa } from '../../domain/mesa.entity';

class DadosMesaDto {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  numero: number;

  @IsInt()
  @Min(1)
  @Max(2147483647)
  capacidade: number;
}

export class CriarMesaDto extends DadosMesaDto {
  @ValidateIf((_, valor) => valor !== undefined)
  @IsIdRecurso()
  restauranteId?: string;
}

export class AtualizarMesaDto extends PartialType(DadosMesaDto, {
  skipNullProperties: false,
}) {
  @ValidateIf((_, valor) => valor !== undefined)
  @IsEnum(StatusMesa)
  status?: StatusMesa;
}
