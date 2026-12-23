import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.types.js';
import { CurrentUser, RequireSessionGuard } from '../auth/session.guard.js';
import { parseAnswerInput } from './answer-input.js';
import { ProgressService } from './progress.service.js';
import type { AnswerResultDto, CountryProgressDto } from './progress.types.js';

@Controller('progress')
@UseGuards(RequireSessionGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  /** GET /progress: dominio de los países que el jugador ya respondió. */
  @Get()
  getProgress(@CurrentUser() user: SessionUser): Promise<CountryProgressDto[]> {
    return this.progress.getProgress(user.id);
  }

  /** POST /progress/answers: guarda una respuesta y devuelve el nuevo dominio del país. */
  @Post('answers')
  @HttpCode(200)
  recordAnswer(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<AnswerResultDto> {
    return this.progress.recordAnswer(user.id, parseAnswerInput(body));
  }
}
