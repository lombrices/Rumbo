import { BadRequestException } from '@nestjs/common';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_ALPHA3 = /^[A-Z]{3}$/;

/** Revisa los campos de un cuerpo JSON y junta todos los errores en un solo 400. */
export class BodyValidator {
  private readonly body: Record<string, unknown>;
  private readonly errors: string[] = [];

  constructor(body: unknown) {
    this.body = (
      typeof body === 'object' && body !== null ? body : {}
    ) as Record<string, unknown>;
  }

  uuid(field: string): string {
    return this.string(field, (v) => UUID.test(v), 'debe ser un UUID');
  }

  isoAlpha3(field: string): string {
    return this.string(
      field,
      (v) => ISO_ALPHA3.test(v),
      'debe ser un código ISO alpha-3',
    );
  }

  oneOf<T extends string>(field: string, values: readonly T[]): T {
    return this.string(
      field,
      (v) => (values as readonly string[]).includes(v),
      `debe ser ${values.join(', ')}`,
    ) as T;
  }

  text(field: string, maxLength: number): string {
    return this.string(
      field,
      (v) => v.length <= maxLength,
      `debe ser un texto de hasta ${maxLength} caracteres`,
    );
  }

  /** Responde 400 si algún campo falló. Se llama después de leerlos todos. */
  assertValid(): void {
    if (this.errors.length > 0) throw new BadRequestException(this.errors);
  }

  private string(
    field: string,
    isValid: (value: string) => boolean,
    message: string,
  ): string {
    const value = this.body[field];
    if (typeof value === 'string' && isValid(value)) return value;
    this.errors.push(`"${field}" ${message}`);
    return '';
  }
}
