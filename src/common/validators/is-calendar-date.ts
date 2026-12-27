import { registerDecorator, ValidationOptions } from 'class-validator';

/** Дата у форматі YYYY-MM-DD, що існує в календарі (2026-02-31 не пройде). */
export function IsCalendarDate(options?: ValidationOptions) {
  return (target: object, propertyName: string) => {
    registerDecorator({
      name: 'isCalendarDate',
      target: target.constructor,
      propertyName,
      options,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
          }
          const date = new Date(`${value}T00:00:00.000Z`);
          return (
            !Number.isNaN(date.getTime()) &&
            date.toISOString().startsWith(value)
          );
        },
        defaultMessage: () => '$property має бути датою у форматі YYYY-MM-DD',
      },
    });
  };
}
