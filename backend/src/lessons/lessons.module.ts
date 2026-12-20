import { Module } from '@nestjs/common';
import { CountriesModule } from '../countries/countries.module.js';
import { LessonsController } from './lessons.controller.js';
import { LessonsService } from './lessons.service.js';

@Module({
  imports: [CountriesModule],
  controllers: [LessonsController],
  providers: [LessonsService],
})
export class LessonsModule {}
