import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsIdRecurso } from '../../../../common/decorators/id-recurso.decorator';

class DadosGarcomDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  nome: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(255)
  email: string;
}

export class CriarGarcomDto extends DadosGarcomDto {
  @ValidateIf((_, valor) => valor !== undefined)
  @IsIdRecurso()
  restauranteId?: string;
}

export class AtualizarGarcomDto extends PartialType(DadosGarcomDto, {
  skipNullProperties: false,
}) {}
