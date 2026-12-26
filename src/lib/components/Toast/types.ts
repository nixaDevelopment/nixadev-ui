/**
 * @file types.ts
 * @description Публичные типы системы уведомлений (`Toast`).
 */
import type { ReactNode } from 'react';

/** Визуальный вариант тоста. Пробрасывается в `data-variant`. */
export type ToastVariant = 'default' | 'success' | 'error' | 'info';

/** Позиция вьюпорта уведомлений на экране. */
export type ToastPosition =
  | 'top-center'
  | 'top-right'
  | 'bottom-center'
  | 'bottom-right';

/** Полное описание уведомления. */
export interface ToastOptions {
  /** Заголовок (основной текст). */
  title?: ReactNode;
  /** Дополнительное описание под заголовком. */
  description?: ReactNode;
  /** Визуальный вариант. По умолчанию `'default'`. */
  variant?: ToastVariant;
  /** Время авто-скрытия в миллисекундах. `Infinity`/`<= 0` — не закрывать. */
  duration?: number;
}

/** Аргумент вызова `toast(...)`: либо готовая строка/нода, либо объект опций. */
export type ToastInput = ReactNode | ToastOptions;

/**
 * Функция вызова уведомления. Дополнительно содержит шорткаты для вариантов:
 * `toast.success(...)`, `toast.error(...)`, `toast.info(...)`.
 * Возвращает `id` созданного тоста.
 */
export interface ToastFn {
  (input: ToastInput, options?: ToastOptions): string;
  success: (input: ToastInput, options?: ToastOptions) => string;
  error: (input: ToastInput, options?: ToastOptions) => string;
  info: (input: ToastInput, options?: ToastOptions) => string;
}

/** Внутренняя модель тоста в состоянии провайдера. */
export interface ToastItem {
  id: string;
  title?: ReactNode;
  description?: ReactNode;
  variant: ToastVariant;
  duration: number;
}

/** Значение контекста, возвращаемое хуком `useToast()`. */
export interface ToastContextValue {
  toast: ToastFn;
  dismiss: (id?: string) => void;
}

/** Карта классов для точечного переопределения внешнего вида уведомлений. */
export interface ToastClassNames {
  viewport?: string;
  toast?: string;
  icon?: string;
  title?: string;
  description?: string;
  close?: string;
}
