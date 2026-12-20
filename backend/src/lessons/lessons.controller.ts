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
import type { QuizLessonDto } from './quiz.types.js';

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
    if (typeof continent !== 'string' || continent.trim() === '') {
      throw new BadRequestException(
        'Falta el parámetro "continent" (por ejemplo, ?continent=europa).',
      );
    }
    return this.lessons.createQuiz(continent.trim(), user?.id ?? null);
  }
}
