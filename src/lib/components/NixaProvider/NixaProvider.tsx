import React, { useMemo } from 'react';
import { LazyMotion, MotionConfig, domMax } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { NixaContext, defaultNixaTransition } from './context';
import type { NixaConfig, ReducedMotionOption } from './context';
import type { ToastClassNames, ToastPosition } from '../Toast/types';
import { ToastProvider } from '../Toast';

export interface NixaProviderProps {
  children: React.ReactNode;
  /** Глобальный флаг тактильного отклика Telegram. По умолчанию `true`. */
  haptic?: boolean;
  /** Переход по умолчанию для анимаций. По умолчанию упругая пружина. */
  transition?: Transition;
  /** Режим сниженной анимации. По умолчанию `'user'`. */
  reducedMotion?: ReducedMotionOption;
  /** Позиция вьюпорта уведомлений. По умолчанию `'top-center'`. */
  toastPosition?: ToastPosition;
  /** Карта классов для кастомизации уведомлений. */
  toastClassNames?: ToastClassNames;
}

/**
 * Корневой провайдер библиотеки. Подключает облегчённый `LazyMotion`,
 * настраивает `MotionConfig`, публикует настройки через `NixaContext`
 * (хук `useNixaConfig()`) и поднимает систему уведомлений `Toast`.
 *
 * ```tsx
 * <NixaProvider haptic transition={{ type: 'spring', stiffness: 400 }} reducedMotion="user">
 *   <App />
 * </NixaProvider>
 * ```
 */
export const NixaProvider: React.FC<NixaProviderProps> = ({
  children,
  haptic = false,
  transition = defaultNixaTransition,
  reducedMotion = 'user',
  toastPosition = 'top-center',
  toastClassNames,
}) => {
  const config = useMemo<NixaConfig>(
    () => ({ haptic, transition, reducedMotion, toastPosition, toastClassNames }),
    [haptic, transition, reducedMotion, toastPosition, toastClassNames],
  );

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig transition={transition} reducedMotion={reducedMotion}>
        <NixaContext.Provider value={config}>
          <ToastProvider haptic={haptic} position={toastPosition} classNames={toastClassNames}>
            {children}
          </ToastProvider>
        </NixaContext.Provider>
      </MotionConfig>
    </LazyMotion>
  );
};
