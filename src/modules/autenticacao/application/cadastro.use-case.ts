import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IHashService } from '../../../common/interfaces/hash-service.interface';
import { gerarId } from '../../../common/utils/gerador-id.util';
import { Administrador } from '../../administrador/domain/administrador.entity';
import { IAdministradorRepository } from '../../administrador/domain/administrador.repository.interface';
import { Restaurante } from '../../restaurante/domain/restaurante.entity';
import {
  CredencialCozinheiroDto,
  CredencialGarcomDto,
  OnboardingDto,
} from './dto/cadastro.dto';

@Injectable()
export class CadastroUseCase {
  constructor(
    private readonly contas: IAdministradorRepository,
    private readonly hash: IHashService,
  ) {}

  async onboarding(dto: OnboardingDto) {
    const restaurante = new Restaurante(
      await gerarId(),
      dto.nomeRestaurante,
      dto.cnpj,
      dto.endereco,
    );
    const administrador = new Administrador(
      await gerarId(),
      dto.nomeAdministrador,
      dto.emailAdministrador,
      await this.hash.hash(dto.senhaAdministrador),
      restaurante.id,
    );

    await this.contas
      .criarComRestaurante(restaurante, administrador)
      .catch(tratarConflito);
    return { restaurante, administrador: administrador.dadosPublicos() };
  }

  async criarGarcom(dto: CredencialGarcomDto, restauranteId: string) {
    const conta = await this.contas
      .criarCredencialGarcom(
        dto.garcomId,
        restauranteId,
        await this.hash.hash(dto.senha),
      )
      .catch(tratarConflito);
    if (!conta) throw new NotFoundException('Garçom não encontrado');
    return conta.dadosPublicos();
  }

  async criarCozinheiro(dto: CredencialCozinheiroDto, restauranteId: string) {
    const conta = new Administrador(
      await gerarId(),
      dto.nome,
      dto.email,
      await this.hash.hash(dto.senha),
      restauranteId,
      'COZINHEIRO',
    );
    await this.contas.save(conta).catch(tratarConflito);
    return conta.dadosPublicos();
  }
}

function tratarConflito(error: unknown): never {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === '23505'
  ) {
    throw new ConflictException('Cadastro já existente');
  }
  throw error;
}
