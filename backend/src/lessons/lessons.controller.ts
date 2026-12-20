import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.types.js';
import {
  CurrentUser,
  RequireSessionGuard,
  SessionGuard,
} from '../auth/session.guard.js';
import { parseAnswerInput, type AnswerResultDto } from './answer-input.js';
import type { ChoiceQuestionDto, LessonDto, PathDto } from './lesson.types.js';
import { LessonsService } from './lessons.service.js';

@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  /** GET /lessons/path?continent=europa: unidades y lecciones, con el avance si hay sesión. */
  @Get('path')
  @UseGuards(SessionGuard)
  getPath(
    @CurrentUser() user: SessionUser | null,
    @Query('continent') continent?: string,
  ): Promise<PathDto> {
    return this.lessons.getPath(requireContinent(continent), user?.id ?? null);
  }

  /**
   * GET /lessons/path/europa-norte-elegir-1: una partida de esa lección del
   * camino. Con sesión, 403 si la lección todavía está bloqueada.
   */
  @Get('path/:key')
  @UseGuards(SessionGuard)
  createPathLesson(
    @CurrentUser() user: SessionUser | null,
    @Param('key') key: string,
  ): Promise<LessonDto> {
    return this.lessons.createPathLesson(key, user?.id ?? null);
  }

  /** GET /lessons/quiz?continent=europa: repaso. Con sesión, según el dominio del jugador. */
  @Get('quiz')
  @UseGuards(SessionGuard)
  createQuiz(
    @CurrentUser() user: SessionUser | null,
    @Query('continent') continent?: string,
  ): Promise<LessonDto<ChoiceQuestionDto>> {
    return this.lessons.createQuiz(
      requireContinent(continent),
      user?.id ?? null,
    );
  }

  /**
   * POST /lessons/answers: corrige una respuesta. Con sesión, además la guarda y
   * devuelve el nuevo dominio del país.
   */
  @Post('answers')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  answer(
    @CurrentUser() user: SessionUser | null,
    @Body() body: unknown,
  ): Promise<AnswerResultDto> {
    return this.lessons.answer(parseAnswerInput(body), user?.id ?? null);
  }

  /** POST /lessons/completions { lessonKey }: marca una lección del camino como terminada. */
  @Post('completions')
  @HttpCode(204)
  @UseGuards(RequireSessionGuard)
  async complete(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<void> {
    const key = (body as { lessonKey?: unknown } | null)?.lessonKey;
    if (typeof key !== 'string' || key === '') {
      throw new BadRequestException('Falta "lessonKey".');
    }
    await this.lessons.completePathLesson(user.id, key);
  }
}

function requireContinent(continent: string | undefined): string {
  if (typeof continent !== 'string' || continent.trim() === '') {
    throw new BadRequestException(
      'Falta el parámetro "continent" (por ejemplo, ?continent=europa).',
    );
  }
  return continent.trim();
}
