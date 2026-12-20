import { Controller, Get } from '@nestjs/common';
import { CountriesService } from './countries.service.js';
import type { ContinentDto } from './country.types.js';

@Controller('continents')
export class ContinentsController {
  constructor(private readonly countries: CountriesService) {}

  @Get()
  findAll(): Promise<ContinentDto[]> {
    return this.countries.findContinents();
  }
}
