/**
 * @file EyeButton.tsx
 * @description Готовая кнопка-переключатель видимости на базе анимированной
 * иконки `EyeIcon`.
 *
 * Анимация запускается от наведения на всю область кнопки (`onMouseEnter` /
 * `onMouseLeave`), а при клике — микро-импульс иконки и опциональный хаптик.
 */
import React, { forwardRef, useCallback, useRef } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { m } from 'framer-motion';
import { EyeIcon } from '../EyeIcon';
import type { EyeIconHandle } from '../EyeIcon';
import { useNixaConfig } from '../NixaProvider';
import { fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';

/** Размеры кнопки-глазка и соответствующий им размер иконки (в px). */
const SIZE_PRESETS = {
  sm: { button: 24, icon: 14 },
  md: { button: 28, icon: 16 },
  lg: { button: 36, icon: 20 },
} as const;

/** Размер кнопки: именованный пресет или точное значение в px. */
export type EyeButtonSize = 'sm' | 'md' | 'lg' | number;

/** Карта классов для точечного переопределения внешнего вида. */
export interface EyeButtonClassNames {
  /** Класс нативного `<button>`. */
  button?: string;
  /** Класс анимированной иконки `<EyeIcon>`. */
  icon?: string;
}

export interface EyeButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    | 'onDrag'
    | 'onDragStart'
    | 'onDragEnd'
    | 'onAnimationStart'
    | 'onAnimationEnd'
    | 'onAnimationIteration'
  > {
  /** Глаз открыт (`true`) или закрыт/перечёркнут (`false`). По умолчанию `true`. */
  isOpen?: boolean;
  /** Размер кнопки: пресет или точное значение в px. По умолчанию `'md'`. */
  size?: EyeButtonSize;
  /** Размер иконки в px. По умолчанию подбирается под `size`. */
  iconSize?: number;
  /** Длительность анимации иконки в секундах. */
  duration?: number;
  /** Анимировать иконку при наведении и переключении. По умолчанию `true`. */
  isAnimated?: boolean;
  /**
   * Тактильный отклик Telegram при переключении. Если не задан, берётся
   * глобальное значение `haptic` из `useNixaConfig()`.
   */
  haptic?: boolean;
  /** Кастомные классы для внутренних элементов. */
  classNames?: EyeButtonClassNames;
}

export const EyeButton = forwardRef<HTMLButtonElement, EyeButtonProps>(
  (
    {
      isOpen = true,
      size = 'md',
      iconSize,
      duration,
      isAnimated = true,
      haptic,
      classNames,
      className,
      children,
      onClick,
      disabled,
      onMouseEnter,
      onMouseLeave,
      style,
      type = 'button',
      'aria-label': ariaLabel,
      'aria-pressed': ariaPressed,
      ...props
    },
    ref,
  ) => {
    const config = useNixaConfig();
    // Точечный проп переопределяет глобальный флаг из NixaProvider.
    const isHaptic = haptic ?? config.haptic;

    const iconRef = useRef<EyeIconHandle>(null);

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
        if (isHaptic && !disabled) fireSelectionHaptic();
        onClick?.(event);
      },
      [isHaptic, disabled, onClick],
    );

    const buttonSize = typeof size === 'number' ? size : SIZE_PRESETS[size].button;
    const defaultIconSize =
      typeof size === 'number' ? Math.round(size * 0.5) : SIZE_PRESETS[size].icon;
    const resolvedIconSize = iconSize ?? defaultIconSize;

    return (
      <m.button
        ref={ref}
        type={type}
        className={cx('nx-eye-button', classNames?.button, className)}
        data-size={typeof size === 'number' ? 'custom' : size}
        data-open={isOpen ? 'true' : 'false'}
        style={{ '--nx-eye-btn-size': `${buttonSize}px`, ...style } as CSSProperties}
        disabled={disabled}
        aria-label={ariaLabel ?? (isOpen ? 'Скрыть пароль' : 'Показать пароль')}
        aria-pressed={ariaPressed ?? isOpen}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        {...props}
      >
        <EyeIcon
          ref={iconRef}
          isOpen={isOpen}
          size={resolvedIconSize}
          duration={duration}
          isAnimated={isAnimated}
          className={cx('nx-eye-button__icon', classNames?.icon)}
        />
        {children}
      </m.button>
    );
  },
);

EyeButton.displayName = 'EyeButton';
