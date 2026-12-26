/**
 * @file EyeIcon.tsx
 * @description Анимированная иконка «глаз» (показать/скрыть).
 *
 * Состояние `isOpen` управляет верхним веком, зрачком и перечёркивающей линией,
 * а методы `EyeIconHandle` запускают живое моргание века и микро-импульс нажатия.
 * Нижнее веко статично: при моргании и закрытии опускается только верхнее.
 */
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { m, useAnimation, useReducedMotion } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { cx } from '../../utils/cx';

export interface EyeIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
  tapAnimation: () => void;
}

export interface EyeIconProps
  extends Omit<
    React.HTMLAttributes<HTMLSpanElement>,
    | 'color'
    | 'onDrag'
    | 'onDragStart'
    | 'onDragEnd'
    | 'onAnimationStart'
    | 'onAnimationEnd'
    | 'onAnimationIteration'
  > {
  /** Глаз открыт (`true`) или закрыт и перечёркнут (`false`). По умолчанию `true`. */
  isOpen?: boolean;
  /** Размер иконки в px. По умолчанию `18`. */
  size?: number;
  /** Длительность анимации в секундах. По умолчанию `0.4`. */
  duration?: number;
  /** Анимировать иконку. По умолчанию `true`. */
  isAnimated?: boolean;
  /** Цвет иконки (любое CSS-значение). По умолчанию наследуется (`currentColor`). */
  color?: string;
}

/**
 * Единый замкнутый контур глаза: верхняя дуга (control y = 1, фактическая
 * вершина y = 6.5) и нижняя дуга (control y = 23, фактическая вершина y = 17.5).
 * В закрытом состоянии верхняя дуга совпадает с нижней — контур схлопывается
 * в плавную линию без пересечений и наложений в уголках.
 */
const OPEN_EYE_D = 'M1.5 12 Q12 1 22.5 12 Q12 23 1.5 12 Z';
const CLOSED_EYE_D = 'M1.5 12 Q12 23 22.5 12 Q12 23 1.5 12 Z';

export const EyeIcon = forwardRef<EyeIconHandle, EyeIconProps>(
  (
    {
      onMouseEnter,
      onMouseLeave,
      onClick,
      className,
      isOpen = true,
      size = 18,
      duration = 0.4,
      isAnimated = true,
      color,
      style,
      ...props
    },
    ref,
  ) => {
    const lidControls = useAnimation();
    const pupilControls = useAnimation();
    const reduced = useReducedMotion();
    const isControlled = useRef(false);

    const isMotionEnabled = isAnimated && !reduced;

    // Верхнее веко и зрачок анимируются синхронно по одной кривой: зрачок
    // уменьшается и опускается вслед за раскрытием века, поэтому всегда
    // остаётся внутри контура. Вместо анимации clipPath это даёт плавную
    // векторную отрисовку без pixel-snapping маски на 1x-экранах.
    const animateEye = useCallback(
      (state: 'open' | 'closed', transition: Transition) => {
        const isOpenNow = state === 'open';

        void lidControls.start({
          d: isOpenNow ? OPEN_EYE_D : CLOSED_EYE_D,
          transition,
        });
        void pupilControls.start({
          r: isOpenNow ? 3 : 0,
          cy: isOpenNow ? 12 : 17.5,
          // Толщина обводки сжимается вместе с радиусом, чтобы внешний край
          // кольца зрачка тоже оставался внутри сужающегося века.
          strokeWidth: isOpenNow ? 2 : 0,
          transition,
        });
      },
      [lidControls, pupilControls],
    );

    const startBlink = useCallback(() => {
      if (!isMotionEnabled || !isOpen) return;

      const transition: Transition = {
        duration: duration * 1.5,
        ease: 'easeInOut',
        times: [0, 0.5, 1],
      };

      // Верхнее веко опускается до смыкания с нижним и возвращается обратно,
      // а зрачок синхронно сжимается к нижнему веку и снова раскрывается.
      void lidControls.start({
        d: [OPEN_EYE_D, CLOSED_EYE_D, OPEN_EYE_D],
        transition,
      });
      void pupilControls.start({
        r: [3, 0, 3],
        cy: [12, 17.5, 12],
        strokeWidth: [2, 0, 2],
        transition,
      });
    }, [isMotionEnabled, isOpen, duration, lidControls, pupilControls]);

    const stopBlink = useCallback(() => {
      const settle: Transition = isMotionEnabled
        ? { duration: duration * 0.5, ease: 'easeOut' }
        : { duration: 0 };
      animateEye(isOpen ? 'open' : 'closed', settle);
    }, [isMotionEnabled, duration, isOpen, animateEye]);

    // Клик больше не анимируется на иконке; метод оставлен для совместимости.
    const tapAnimation = useCallback(() => {}, []);

    useImperativeHandle(ref, () => {
      isControlled.current = true;
      return {
        startAnimation: startBlink,
        stopAnimation: stopBlink,
        tapAnimation,
      };
    });

    // Плавный переход состояния «открыт / закрыт» в обе стороны.
    useEffect(() => {
      const transition: Transition = isMotionEnabled
        ? { duration, ease: 'easeInOut' }
        : { duration: 0 };
      animateEye(isOpen ? 'open' : 'closed', transition);
    }, [isOpen, duration, isMotionEnabled, animateEye]);

    const handleEnter = useCallback(
      (event: React.MouseEvent<HTMLSpanElement>) => {
        if (!isControlled.current) startBlink();
        onMouseEnter?.(event);
      },
      [startBlink, onMouseEnter],
    );

    const handleLeave = useCallback(
      (event: React.MouseEvent<HTMLSpanElement>) => {
        if (!isControlled.current) stopBlink();
        onMouseLeave?.(event);
      },
      [stopBlink, onMouseLeave],
    );

    const handleClick = useCallback(
      (event: React.MouseEvent<HTMLSpanElement>) => {
        if (!isControlled.current) tapAnimation();
        onClick?.(event);
      },
      [tapAnimation, onClick],
    );

    return (
      <m.span
        className={cx('inline-flex items-center justify-center', className)}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color,
          ...style,
        }}
        {...props}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          shapeRendering="geometricPrecision"
          aria-hidden="true"
        >
          {/* Зрачок анимируется геометрией (r/cy), без CSS-масштаба и
           * динамического clipPath — края остаются сглаженными на 1x. */}
          <m.circle
            cx="12"
            cy="12"
            r="3"
            strokeWidth="2"
            initial={{
              r: isOpen ? 3 : 0,
              cy: isOpen ? 12 : 17.5,
              strokeWidth: isOpen ? 2 : 0,
            }}
            animate={pupilControls}
            shapeRendering="geometricPrecision"
          />

          {/* Единый замкнутый контур глаза: верхняя дуга опускается до
           * смыкания с нижней, образуя ровный контур без швов в уголках. */}
          <m.path
            initial={{ d: isOpen ? OPEN_EYE_D : CLOSED_EYE_D }}
            animate={lidControls}
            strokeLinejoin="round"
            strokeLinecap="round"
            shapeRendering="geometricPrecision"
          />

          {/* Перечёркивающая линия: прорисовывается при закрытом глазе.
           * `butt` исключает круглую точку от нулевого dash-сегмента, а
           * opacity гаснет за половину длительности при открытии. */}
          <m.path
            d="M3 3l18 18"
            strokeLinecap="butt"
            strokeLinejoin="round"
            initial={{
              pathLength: isOpen ? 0 : 1,
              opacity: isOpen ? 0 : 1,
            }}
            animate={{
              pathLength: isOpen ? 0 : 1,
              opacity: isOpen ? 0 : 1,
            }}
            transition={
              isMotionEnabled
                ? {
                    pathLength: { duration, ease: 'easeInOut' },
                    opacity: {
                      duration: duration * 0.5,
                      ease: 'easeOut',
                    },
                  }
                : { duration: 0 }
            }
          />
        </svg>
      </m.span>
    );
  },
);

EyeIcon.displayName = 'EyeIcon';
