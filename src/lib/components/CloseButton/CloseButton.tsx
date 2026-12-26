/**
 * @file CloseButton.tsx
 * @description Готовая кнопка закрытия на базе анимированной иконки `XIcon`.
 *
 * Анимация запускается от наведения на всю область кнопки (`onMouseEnter` /
 * `onMouseLeave`), а не только при попадании курсором в SVG-иконку. Для этого
 * кнопка императивно дёргает `XIcon` через `ref`.
 */
import React, { forwardRef, useCallback, useRef } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { m } from 'framer-motion';
import { XIcon } from '../XIcon';
import type { XIconHandle } from '../XIcon';
import { cx } from '../../utils/cx';

/** Размеры кнопки закрытия и соответствующий им размер иконки (в px). */
const SIZE_PRESETS = {
  sm: { button: 24, icon: 14 },
  md: { button: 28, icon: 16 },
  lg: { button: 36, icon: 20 },
} as const;

/** Размер кнопки: именованный пресет или точное значение в px. */
export type CloseButtonSize = 'sm' | 'md' | 'lg' | number;

/** Карта классов для точечного переопределения внешнего вида. */
export interface CloseButtonClassNames {
  /** Класс нативного `<button>`. */
  button?: string;
  /** Класс анимированной иконки `<XIcon>`. */
  icon?: string;
}

export interface CloseButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    | 'onDrag'
    | 'onDragStart'
    | 'onDragEnd'
    | 'onAnimationStart'
    | 'onAnimationEnd'
    | 'onAnimationIteration'
  > {
  /** Размер кнопки: пресет или точное значение в px. По умолчанию `'md'`. */
  size?: CloseButtonSize;
  /** Размер иконки в px. По умолчанию подбирается под `size`. */
  iconSize?: number;
  /** Длительность анимации иконки в секундах. */
  duration?: number;
  /** Анимировать иконку при наведении. По умолчанию `true`. */
  isAnimated?: boolean;
  /** Кастомные классы для внутренних элементов. */
  classNames?: CloseButtonClassNames;
}

export const CloseButton = forwardRef<HTMLButtonElement, CloseButtonProps>(
  (
    {
      size = 'md',
      iconSize,
      duration,
      isAnimated = true,
      classNames,
      className,
      children,
      onClick,
      disabled,
      onMouseEnter,
      onMouseLeave,
      style,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const iconRef = useRef<XIconHandle>(null);

    const handleMouseEnter = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        iconRef.current?.startAnimation();
        onMouseEnter?.(event);
      },
      [onMouseEnter],
    );

    const handleMouseLeave = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        iconRef.current?.stopAnimation();
        onMouseLeave?.(event);
      },
      [onMouseLeave],
    );

    const handleClick = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        iconRef.current?.tapAnimation();
        onClick?.(event);
      },
      [onClick],
    );

    const isTapEnabled = !disabled && isAnimated !== false;

    const buttonSize = typeof size === 'number' ? size : SIZE_PRESETS[size].button;
    const defaultIconSize =
      typeof size === 'number' ? Math.round(size * 0.5) : SIZE_PRESETS[size].icon;
    const resolvedIconSize = iconSize ?? defaultIconSize;

    return (
      <m.button
        ref={ref}
        type={type}
        className={cx('nx-close-button', classNames?.button, className)}
        data-size={typeof size === 'number' ? 'custom' : size}
        style={{ '--nx-close-button-size': `${buttonSize}px`, ...style } as CSSProperties}
        disabled={disabled}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        whileTap={isTapEnabled ? { scale: 0.9 } : undefined}
        transition={
          isTapEnabled ? { type: 'spring', stiffness: 550, damping: 26 } : undefined
        }
        {...props}
      >
        <XIcon
          ref={iconRef}
          size={resolvedIconSize}
          duration={duration}
          isAnimated={isAnimated}
          className={cx('nx-close-button__icon', classNames?.icon)}
        />
        {children}
      </m.button>
    );
  },
);

CloseButton.displayName = 'CloseButton';
