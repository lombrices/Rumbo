import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CountriesService } from '../countries/countries.service.js';
import { buildQuizQuestions } from './question-engine.js';
import type { QuizLessonDto } from './quiz.types.js';

@Injectable()
export class LessonsService {
  constructor(private readonly countries: CountriesService) {}

  /** Lección de opción múltiple con países al azar del continente. */
  async createQuiz(continentCode: string): Promise<QuizLessonDto> {
    const countries = await this.countries.findAll(continentCode);
    if (countries.length === 0) {
      throw new NotFoundException(
        `No existe el continente "${continentCode}".`,
      );
    }
    return {
      id: randomUUID(),
      continent: countries[0].continent,
      questions: buildQuizQuestions(countries),
    };
  }
}
