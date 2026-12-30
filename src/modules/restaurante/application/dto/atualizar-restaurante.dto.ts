import { IsString, Matches, MaxLength, ValidateIf } from 'class-validator';

export class AtualizarRestauranteDto {
  @ValidateIf((_, valor) => valor !== undefined)
  @IsString()
  @Matches(/\S/)
  @MaxLength(255)
  nome?: string;

  @ValidateIf((_, valor) => valor !== undefined)
  @Matches(/^\d{14}$/)
  cnpj?: string;

  @ValidateIf((_, valor) => valor !== undefined)
  @IsString()
  @Matches(/\S/)
  endereco?: string;
}
