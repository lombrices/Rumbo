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
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { LessonsService } from './lessons.service.js';
import type {
  MapLessonDto,
  QuizLessonDto,
  WriteLessonDto,
  WriteResultDto,
} from './quiz.types.js';
import { parseWriteAnswerInput } from './write-answer-input.js';

@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  /** GET /lessons/quiz?continent=europa. Con sesión, según el dominio del jugador. */
  @Get('quiz')
  @UseGuards(SessionGuard)
  createQuiz(
    @CurrentUser() user: SessionUser | null,
    @Query('continent') continent?: string,
  ): Promise<QuizLessonDto> {
    return this.lessons.createQuiz(
      requireContinent(continent),
      user?.id ?? null,
    );
  }

  /** GET /lessons/flags?continent=europa. Con sesión, según el dominio de las banderas. */
  @Get('flags')
  @UseGuards(SessionGuard)
  createFlags(
    @CurrentUser() user: SessionUser | null,
    @Query('continent') continent?: string,
  ): Promise<QuizLessonDto> {
    return this.lessons.createFlags(
      requireContinent(continent),
      user?.id ?? null,
    );
  }

  /** GET /lessons/map?continent=europa. Con sesión, según el dominio del jugador. */
  @Get('map')
  @UseGuards(SessionGuard)
  createMap(
    @CurrentUser() user: SessionUser | null,
    @Query('continent') continent?: string,
  ): Promise<MapLessonDto> {
    return this.lessons.createMap(
      requireContinent(continent),
      user?.id ?? null,
    );
  }

  /** GET /lessons/write?continent=europa. Con sesión, según el dominio del jugador. */
  @Get('write')
  @UseGuards(SessionGuard)
  createWrite(
    @CurrentUser() user: SessionUser | null,
    @Query('continent') continent?: string,
  ): Promise<WriteLessonDto> {
    return this.lessons.createWrite(
      requireContinent(continent),
      user?.id ?? null,
    );
  }

  /** POST /lessons/write/answers: corrige lo escrito y, con sesión, lo guarda. */
  @Post('write/answers')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  answerWrite(
    @CurrentUser() user: SessionUser | null,
    @Body() body: unknown,
  ): Promise<WriteResultDto> {
    return this.lessons.answerWrite(
      parseWriteAnswerInput(body),
      user?.id ?? null,
    );
  }
}

function requireContinent(continent: unknown): string {
  if (typeof continent !== 'string' || continent.trim() === '') {
    throw new BadRequestException(
      'Falta el parámetro "continent" (por ejemplo, ?continent=europa).',
    );
  }
  return continent.trim();
}
