import { Controller, Get } from '@nestjs/common';
import { CountriesService } from './countries.service.js';
import type { CountryDto } from './country.types.js';

@Controller('countries')
export class CountriesController {
  constructor(private readonly countries: CountriesService) {}

  @Get()
  findAll(): Promise<CountryDto[]> {
    return this.countries.findAll();
  }
}
