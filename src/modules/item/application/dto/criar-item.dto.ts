import { PartialType } from '@nestjs/swagger';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { IsIdRecurso } from '../../../../common/decorators/id-recurso.decorator';
import { CategoriaItem } from '../../domain/item.entity';

class DadosItemDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  nome: string;

  @IsString()
  @IsOptional()
  descricao?: string | null;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99999999.99)
  preco: number;

  @IsEnum(CategoriaItem)
  categoria: CategoriaItem;
}

export class CriarItemDto extends DadosItemDto {
  @ValidateIf((_, valor) => valor !== undefined)
  @IsIdRecurso()
  restauranteId?: string;
}

export class AtualizarItemDto extends PartialType(DadosItemDto, {
  skipNullProperties: false,
}) {}
