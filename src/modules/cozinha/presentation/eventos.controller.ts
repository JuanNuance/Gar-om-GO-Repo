import { Controller, Req, Sse, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CargosGuard } from '../../../common/guards/cargos.guard';
import { Cargos } from '../../../common/decorators/cargos.decorator';
import {
  EventosRestauranteService,
  Operador,
} from '../application/eventos-restaurante.service';

@Controller('cozinha')
@UseGuards(JwtAuthGuard, CargosGuard)
export class EventosController {
  constructor(private readonly eventos: EventosRestauranteService) {}

  @Cargos('COZINHEIRO', 'GARCOM', 'ADMIN')
  @Sse('eventos')
  acompanhar(@Req() req: { user: Operador }) {
    return this.eventos.acompanhar(req.user);
  }
}
