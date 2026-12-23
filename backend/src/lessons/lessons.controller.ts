import {
  BadRequestException,
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.types.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { LessonsService } from './lessons.service.js';
import type { MapLessonDto, QuizLessonDto } from './quiz.types.js';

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
}

function requireContinent(continent: unknown): string {
  if (typeof continent !== 'string' || continent.trim() === '') {
    throw new BadRequestException(
      'Falta el parámetro "continent" (por ejemplo, ?continent=europa).',
    );
  }
  return continent.trim();
}
