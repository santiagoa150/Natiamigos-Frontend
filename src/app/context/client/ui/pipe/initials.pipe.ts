import { Pipe, PipeTransform } from '@angular/core';

/**
 * InitialsPipe turns a name into the initials shown in an avatar: "María Gómez" → "MG".
 */
@Pipe({ name: 'initials' })
export class InitialsPipe implements PipeTransform {
  transform(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toLocaleUpperCase('es-CO'))
      .join('');
  }
}
