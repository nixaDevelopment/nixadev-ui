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
