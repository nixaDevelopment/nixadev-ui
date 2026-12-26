/**
 * @file XIcon.tsx
 * @description Анимированная иконка «крестик» (закрыть).
 *
 * Адаптировано из коллекции `animateicons` (https://github.com/Avijit07x/animateicons)
 * Copyright (c) 2025 Avijit Dey — MIT License
 */
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { m, useAnimation, useReducedMotion, type Variants } from 'framer-motion';
import { cx } from '../../utils/cx';

export interface XIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
  tapAnimation: () => void;
}

export interface XIconProps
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
  size?: number;
  duration?: number;
  isAnimated?: boolean;
  color?: string;
}

export const XIcon = forwardRef<XIconHandle, XIconProps>(
  (
    {
      onMouseEnter,
      onMouseLeave,
      onClick,
      className,
      size = 24,
      duration = 1,
      isAnimated = true,
      color,
      style,
      ...props
    },
    ref,
  ) => {
    const controls = useAnimation();
    const tapControls = useAnimation();
    const reduced = useReducedMotion();
    const isControlled = useRef(false);
    const [tapAngle, setTapAngle] = useState(0);

    /** Накопить ещё четверть оборота — крестик «проворачивается» при каждом клике. */
    const tapAnimation = useCallback(() => {
      setTapAngle((prev) => prev + 90);
    }, []);

    useImperativeHandle(ref, () => {
      isControlled.current = true;
      return {
        startAnimation: () =>
          reduced ? controls.start('normal') : controls.start('animate'),
        stopAnimation: () => controls.start('normal'),
        tapAnimation,
      };
    });

    // Импульс нажатия: доворачиваем крестик пружиной и коротко сжимаем его.
    // Пружина поворота идёт всегда, сжатие — только без reduced-motion и при isAnimated.
    useEffect(() => {
      if (tapAngle === 0) return;
      const pulse = !reduced && isAnimated;
      void tapControls.start({
        rotate: tapAngle,
        ...(pulse ? { scale: [1, 0.82, 1] } : null),
        transition: {
          rotate: { type: 'spring', stiffness: 450, damping: 24 },
          scale: { duration: 0.22 },
        },
      });
    }, [tapAngle, reduced, isAnimated, tapControls]);

    const handleEnter = useCallback(
      (e: React.MouseEvent<HTMLSpanElement>) => {
        if (!isAnimated || reduced) return;
        if (!isControlled.current) controls.start('animate');
        onMouseEnter?.(e);
      },
      [controls, reduced, isAnimated, onMouseEnter],
    );

    const handleLeave = useCallback(
      (e: React.MouseEvent<HTMLSpanElement>) => {
        if (!isControlled.current) controls.start('normal');
        onMouseLeave?.(e);
      },
      [controls, onMouseLeave],
    );

    const handleClick = useCallback(
      (e: React.MouseEvent<HTMLSpanElement>) => {
        if (!isControlled.current) tapAnimation();
        onClick?.(e);
      },
      [tapAnimation, onClick],
    );

    const crossVariants: Variants = {
      normal: { rotate: 0, scale: 1, transition: { duration: 0 } },
      animate: {
        rotate:[0, 90],
        scale: [1, 1.2, 1],
        transition: { duration: 0.5 * duration, ease: 'easeInOut' },
      },
    };

    return (
      <m.span
        className={cx('inline-flex items-center justify-center', className)}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color, ...style }}
        {...props}
      >
        <m.svg
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={controls}
          initial="normal"
        >
          <m.g
            animate={tapControls}
            style={{ transformBox: 'view-box', originX: '12px', originY: '12px' }}
          >
            <m.g
              variants={crossVariants}
              style={{ transformBox: 'view-box', originX: '12px', originY: '12px' }}
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </m.g>
          </m.g>
        </m.svg>
      </m.span>
    );
  },
);

XIcon.displayName = 'XIcon';
