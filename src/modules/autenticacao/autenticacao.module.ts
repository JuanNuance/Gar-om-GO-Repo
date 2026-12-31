import { LimiteLoginGuard } from './infrastructure/limite-login.guard';
import { segredoJwt } from './infrastructure/segredo-jwt';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AdministradorModule } from '../administrador/administrador.module';
import { AutenticacaoController } from './presentation/autenticacao.controller';
import { LoginUseCase } from './application/login.use-case';
import { CadastroUseCase } from './application/cadastro.use-case';
import { ITokenService } from './domain/token-servico.interface';
import { NestJwtService } from './infrastructure/nest-jwt.service';
import { JwtStrategy } from './infrastructure/strategies/jwt.strategy';
import { IHashService } from '../../common/interfaces/hash-service.interface';
import { BcryptHashService } from '../../common/infrastructure/security/bcrypt-hash.service';

@Module({
  imports: [
    AdministradorModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: segredoJwt(configService.getOrThrow<string>('JWT_SECRET')),
        signOptions: { expiresIn: '1d', algorithm: 'HS256' },
      }),
    }),
  ],
  controllers: [AutenticacaoController],
  providers: [
    LimiteLoginGuard,
    LoginUseCase,
    CadastroUseCase,
    JwtStrategy,
    {
      provide: ITokenService,
      useClass: NestJwtService,
    },
    {
      provide: IHashService,
      useClass: BcryptHashService,
    },
  ],
  exports: [ITokenService],
})
export class AutenticacaoModule {}
