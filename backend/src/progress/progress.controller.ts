import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.types.js';
import { CurrentUser, RequireSessionGuard } from '../auth/session.guard.js';
import { parseAnswerInput } from './answer-input.js';
import { ProgressService } from './progress.service.js';
import {
  MASTERY_TOPICS,
  type AnswerResultDto,
  type CountryProgressDto,
  type MasteryTopic,
} from './progress.types.js';

@Controller('progress')
@UseGuards(RequireSessionGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  /** GET /progress?topic=flag: dominio de los países que el jugador ya respondió; sin topic, el de capitales. */
  @Get()
  getProgress(
    @CurrentUser() user: SessionUser,
    @Query('topic') topic?: string,
  ): Promise<CountryProgressDto[]> {
    return this.progress.getProgress(user.id, parseTopic(topic));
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

function parseTopic(topic: unknown = 'capital'): MasteryTopic {
  const found = MASTERY_TOPICS.find((t) => t === topic);
  if (!found) {
    throw new BadRequestException(
      `El parámetro "topic" debe ser uno de: ${MASTERY_TOPICS.join(', ')}.`,
    );
  }
  return found;
}
