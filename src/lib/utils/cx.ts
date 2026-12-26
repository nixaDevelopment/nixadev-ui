/**
 * @file cx.ts
 * @description Минимальный хелпер для склейки условных классов без зависимостей.
 */

/** Склеивает переданные классы, отбрасывая falsy-значения. */
export const cx = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ');
