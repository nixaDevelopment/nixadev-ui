/**
 * @file ToastProvider.tsx
 * @description Провайдер системы уведомлений и вьюпорт с анимацией.
 *
 * Рендерит детей и стек тостов поверх интерфейса. Анимации построены строго
 * на облегчённом `m` + `AnimatePresence` из framer-motion (без `motion`),
 * поэтому провайдер обязан находиться внутри `LazyMotion` (это делает
 * `NixaProvider`).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import type { PanInfo } from 'framer-motion';
import { ToastContext } from './context';
import type {
  ToastClassNames,
  ToastContextValue,
  ToastFn,
  ToastInput,
  ToastItem,
  ToastOptions,
  ToastPosition,
  ToastVariant,
} from './types';
import { fireNotificationHaptic, fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';
import { CloseButton } from '../CloseButton';

/** Время авто-скрытия тоста по умолчанию (мс). */
const DEFAULT_DURATION = 4000;

/** Монотонный счётчик id. */
let toastSequence = 0;

/** Возвращает уникальный id для нового тоста. */
function nextToastId(): string {
  toastSequence += 1;
  return `nx-toast-${toastSequence}`;
}

/** Определяет, является ли вход объектом опций, а не готовой нодой. */
function isToastOptions(input: ToastInput): input is ToastOptions {
  return (
    typeof input === 'object' &&
    input !== null &&
    !Array.isArray(input) &&
    !React.isValidElement(input)
  );
}

/** Приводит любой вариант вызова к единому объекту опций. */
function resolveOptions(input: ToastInput, overrides?: ToastOptions): ToastOptions {
  if (isToastOptions(input)) return { ...input, ...overrides };
  return { ...overrides, title: input };
}

/** Тактильный отклик под визуальный вариант тоста. */
function fireVariantHaptic(variant: ToastVariant): void {
  switch (variant) {
    case 'success':
      fireNotificationHaptic('success');
      break;
    case 'error':
      fireNotificationHaptic('error');
      break;
    case 'info':
      fireNotificationHaptic('warning');
      break;
    default:
      fireSelectionHaptic();
      break;
  }
}

/** Иконка варианта (инлайн-SVG, без внешних зависимостей). */
const ToastIcon: React.FC<{ variant: ToastVariant }> = ({ variant }) => {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  if (variant === 'success') {
    return (
      <svg {...common}>
        <path d="M20 6 9 17l-5-5" />
      </svg>
    );
  }

  if (variant === 'error') {
    return (
      <svg {...common}>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    );
  }

  if (variant === 'info') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5" />
        <path d="M12 7.5h.01" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
};

interface ToastCardProps {
  item: ToastItem;
  position: ToastPosition;
  classNames?: ToastClassNames;
  onDismiss: (id: string) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ item, position, classNames, onDismiss }) => {
  const { id, variant, title, description, duration } = item;

  const isBottom = position.startsWith('bottom');
  const isRight = position.endsWith('right');
  /** Стартовое смещение по вертикали: снизу — из-за нижней кромки, сверху — из-за верхней. */
  const fromY = isBottom ? 28 : -28;
  /** Ось свайпа: правые тосты смахиваются по горизонтали, остальные — по вертикали. */
  const dragAxis: 'x' | 'y' = isRight ? 'x' : 'y';

  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(duration);

  // Сброс остатка таймера при смене длительности.
  useEffect(() => {
    remainingRef.current = duration;
  }, [duration]);

  // Авто-скрытие с поддержкой паузы: при наведении таймер снимается и накапливает
  // оставшееся время, при уводе курсора — возобновляется с сохранённого остатка.
  useEffect(() => {
    if (!Number.isFinite(duration) || duration <= 0) return;
    if (paused) return;

    const startedAt = Date.now();
    const timer = window.setTimeout(() => onDismiss(id), Math.max(0, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAt));
    };
  }, [id, duration, paused, onDismiss]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const offset = dragAxis === 'x' ? info.offset.x : info.offset.y;
      const velocity = dragAxis === 'x' ? info.velocity.x : info.velocity.y;

      // Направление к ближайшей кромке экрана: вверх для `top-*`, вправо для
      // `*-right`, вниз для `bottom-center`.
      const towardEdge = dragAxis === 'x' ? 1 : isBottom ? 1 : -1;
      const swipedFar = towardEdge * offset > 40;
      const swipedFast = towardEdge * velocity > 300;

      if (swipedFar || swipedFast) onDismiss(id);
      // Иначе `dragSnapToOrigin` упруго вернёт карточку на место.
    },
    [dragAxis, isBottom, id, onDismiss],
  );

  return (
    <m.div
      className={cx('nx-toast', classNames?.toast)}
      data-variant={variant}
      role="status"
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
      layout="position"
      drag={dragAxis}
      dragElastic={0.4}
      dragSnapToOrigin
      onDragEnd={handleDragEnd}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      initial={{ opacity: 0, y: fromY, scale: 0.9, filter: 'blur(4px)' }}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        transition: { type: 'spring', stiffness: 420, damping: 28, mass: 0.8 },
      }}
      exit={{
        opacity: 0,
        y: fromY * 0.7,
        scale: 0.92,
        filter: 'blur(4px)',
        transition: { duration: 0.18, ease: [0.32, 0, 0.67, 0] },
      }}
    >
      <span
        className={cx('nx-toast__icon', classNames?.icon)}
        data-variant={variant}
        aria-hidden="true"
      >
        <ToastIcon variant={variant} />
      </span>

      <div className="nx-toast__body">
        {title != null ? (
          <div className={cx('nx-toast__title', classNames?.title)}>{title}</div>
        ) : null}
        {description != null ? (
          <div className={cx('nx-toast__description', classNames?.description)}>{description}</div>
        ) : null}
      </div>

      <CloseButton
        size="sm"
        className={cx('nx-toast__close', classNames?.close)}
        onClick={() => onDismiss(id)}
        aria-label="Закрыть уведомление"
      />
    </m.div>
  );
};

/** Собирает вызываемую функцию `toast` со шорткатами вариантов. */
function buildToastFn(
  create: (input: ToastInput, overrides?: ToastOptions) => string,
): ToastFn {
  const fn = ((input: ToastInput, options?: ToastOptions) =>
    create(input, options)) as unknown as ToastFn;
  fn.success = (input, options) => create(input, { ...options, variant: 'success' });
  fn.error = (input, options) => create(input, { ...options, variant: 'error' });
  fn.info = (input, options) => create(input, { ...options, variant: 'info' });
  return fn;
}

export interface ToastProviderProps {
  children: React.ReactNode;
  /** Глобальный флаг тактильного отклика. По умолчанию `false` (без скрытых платформенных вызовов). */
  haptic?: boolean;
  /** Позиция вьюпорта. По умолчанию `'top-center'`. */
  position?: ToastPosition;
  /** Карта классов для кастомизации уведомлений. */
  classNames?: ToastClassNames;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  haptic = false,
  position = 'top-center',
  classNames,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id?: string) => {
    setToasts((prev) => (id ? prev.filter((toast) => toast.id !== id) : []));
  }, []);

  const push = useCallback(
    (options: ToastOptions): string => {
      const id = nextToastId();
      const variant = options.variant ?? 'default';

      const item: ToastItem = {
        id,
        variant,
        title: options.title,
        description: options.description,
        duration: options.duration ?? DEFAULT_DURATION,
      };

      if (haptic) fireVariantHaptic(variant);
      setToasts((prev) => [...prev, item]);
      return id;
    },
    [haptic],
  );

  const create = useCallback(
    (input: ToastInput, overrides?: ToastOptions): string =>
      push(resolveOptions(input, overrides)),
    [push],
  );

  const toast = useMemo<ToastFn>(() => buildToastFn(create), [create]);

  const value = useMemo<ToastContextValue>(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        className={cx('nx-toast-viewport', classNames?.viewport)}
        data-position={position}
        aria-live="polite"
        aria-atomic="false"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {toasts.map((item) => (
            <ToastCard
              key={item.id}
              item={item}
              position={position}
              classNames={classNames}
              onDismiss={dismiss}
            />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
