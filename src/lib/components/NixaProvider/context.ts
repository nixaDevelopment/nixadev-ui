/**
 * @file context.ts
 * @description Контекст библиотеки, публичный хук `useNixaConfig()` и дефолтные
 * настройки. Вынесен в отдельный модуль, чтобы не смешивать компоненты и хуки.
 */
import { createContext, useContext } from 'react';
import type { Transition } from 'framer-motion';
import type { ToastClassNames, ToastPosition } from '../Toast/types';

/** Режим сниженной анимации, как в `MotionConfig` из framer-motion. */
export type ReducedMotionOption = 'user' | 'always' | 'never';

/** Полярность нативного UI браузера, пробрасываемая в CSS-свойство `color-scheme`. */
export type NixaColorScheme = 'light' | 'dark';

/**
 * Настройки темы, публикуемые в CSS-переменные на `document.documentElement`
 * через `NixaProvider`. Так переменные доступны всему приложению: и компонентам
 * кита, и внешним элементам, и порталам.
 */
export interface NixaTheme {
  /**
   * Базовый коэффициент скругления от `0` (острые углы) до `1` (полные капсулы).
   * По умолчанию `0.28`. Пробрасывается в `--nx-radius-k`.
   */
  radius?: number;
  /** Основной акцент бренда. Пробрасывается в `--nx-accent`. */
  accent?: string;
  /**
   * Контрастный цвет текста/иконок поверх акцентной заливки. Пробрасывается в
   * `--nx-accent-fg`. Для тёмных акцентов (по умолчанию) достаточно `#ffffff`;
   * для светлых — задайте тёмный цвет.
   */
  accentFg?: string;
  /** Цвет фона приложения. Пробрасывается в `--nx-bg`. */
  bg?: string;
  /** Цвет поверхности. Пробрасывается в `--nx-surface`. */
  surface?: string;
  /** Цвет границ. Пробрасывается в `--nx-border`. */
  border?: string;
  /** Основной цвет текста. Пробрасывается в `--nx-fg`. */
  fg?: string;
  /**
   * Полярность нативного UI браузера (`color-scheme`): системный менеджер
   * паролей, автозаполнение, скроллбары и другие встроенные контролы. Если не
   * задана — вычисляется автоматически по яркости `bg` (светлый фон → `'light'`,
   * тёмный → `'dark'`; без `bg` берётся тёмная палитра Nixa — `'dark'`).
   */
  colorScheme?: NixaColorScheme;
}

/** Настройки, доступные всем компонентам библиотеки через `useNixaConfig()`. */
export interface NixaConfig {
  /** Глобальный флаг тактильного отклика Telegram. */
  haptic: boolean;
  /** Переход по умолчанию для всех анимаций (`MotionConfig`). */
  transition: Transition;
  /** Режим сниженной анимации (`MotionConfig`). */
  reducedMotion: ReducedMotionOption;
  /** Позиция вьюпорта уведомлений. */
  toastPosition: ToastPosition;
  /** Карта классов для кастомизации уведомлений. */
  toastClassNames?: ToastClassNames;
}

/** Переход по умолчанию: упругая пружина. */
export const defaultNixaTransition: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 32,
};

/** Настройки по умолчанию (в том числе при использовании вне `NixaProvider`). */
export const defaultNixaConfig: NixaConfig = {
  haptic: false,
  transition: defaultNixaTransition,
  reducedMotion: 'user',
  toastPosition: 'top-center',
};

export const NixaContext = createContext<NixaConfig>(defaultNixaConfig);

/**
 * Читает текущие настройки библиотеки. Возвращает дефолты, если провайдер
 * не подключён, поэтому компоненты остаются самодостаточными.
 */
export function useNixaConfig(): NixaConfig {
  return useContext(NixaContext);
}
