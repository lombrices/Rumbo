import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { LessonsService } from './lessons.service.js';
import type { QuizLessonDto } from './quiz.types.js';

@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  /** GET /lessons/quiz?continent=europa */
  @Get('quiz')
  createQuiz(@Query('continent') continent?: string): Promise<QuizLessonDto> {
    if (typeof continent !== 'string' || continent.trim() === '') {
      throw new BadRequestException(
        'Falta el parámetro "continent" (por ejemplo, ?continent=europa).',
      );
    }
    return this.lessons.createQuiz(continent.trim());
  }
}
