import { LimiteLoginGuard } from '../infrastructure/limite-login.guard';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Cargos } from '../../../common/decorators/cargos.decorator';
import { CargosGuard } from '../../../common/guards/cargos.guard';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CadastroUseCase } from '../application/cadastro.use-case';
import {
  CredencialCozinheiroDto,
  CredencialGarcomDto,
  OnboardingDto,
} from '../application/dto/cadastro.dto';
import { LoginUseCase } from '../application/login.use-case';
import { LoginDto } from '../application/dto/login.dto';

type Sessao = { user: { restauranteId: string } };

@Controller('auth')
export class AutenticacaoController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly cadastro: CadastroUseCase,
  ) {}

  @UseGuards(LimiteLoginGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.loginUseCase.execute(dto);
  }

  @Post('onboarding')
  onboarding(@Body() dto: OnboardingDto) {
    return this.cadastro.onboarding(dto);
  }

  @Post('garcons')
  @UseGuards(JwtAuthGuard, CargosGuard)
  @Cargos('ADMIN')
  criarGarcom(@Req() req: Sessao, @Body() dto: CredencialGarcomDto) {
    return this.cadastro.criarGarcom(dto, req.user.restauranteId);
  }

  @Post('cozinheiros')
  @UseGuards(JwtAuthGuard, CargosGuard)
  @Cargos('ADMIN')
  criarCozinheiro(@Req() req: Sessao, @Body() dto: CredencialCozinheiroDto) {
    return this.cadastro.criarCozinheiro(dto, req.user.restauranteId);
  }
}
