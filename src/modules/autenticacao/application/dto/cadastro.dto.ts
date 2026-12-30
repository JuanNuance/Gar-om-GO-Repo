import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsEmail,
  IsString,
  Length,
  Matches,
  MinLength,
} from 'class-validator';
import { IsIdRecurso } from '../../../../common/decorators/id-recurso.decorator';
import { CriarRestauranteComAdministradorDto } from '../../../restaurante/application/dto/criar-restaurante-com-administrador.dto';
import { NormalizarEmail } from './login.dto';

const Aparar = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

const NovaSenha = () =>
  applyDecorators(IsString(), Matches(/\S/), MinLength(6), IsByteLength(1, 72));

export class OnboardingDto extends CriarRestauranteComAdministradorDto {
  @Aparar()
  @Length(1, 255)
  declare nomeRestaurante: string;

  @Aparar()
  declare endereco: string;

  @Aparar()
  @Length(1, 255)
  declare nomeAdministrador: string;

  @NormalizarEmail()
  declare emailAdministrador: string;

  @NovaSenha()
  declare senhaAdministrador: string;
}

export class CredencialGarcomDto {
  @IsIdRecurso()
  garcomId: string;

  @NovaSenha()
  senha: string;
}

export class CredencialCozinheiroDto {
  @Aparar()
  @Length(1, 255)
  nome: string;

  @NormalizarEmail()
  @IsEmail()
  email: string;

  @NovaSenha()
  senha: string;
}
