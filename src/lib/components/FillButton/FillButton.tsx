/**
 * @file FillButton.tsx
 * @description Кнопка с радиальной заливкой из центра на чистом CSS.
 *
 * Заливка реализована псевдоэлементом `::before` (см. `FillButton.css`): круглый
 * слой масштабируется из центра при наведении, поэтому визуально не зависит от
 * ширины кнопки и длины текста. Компонент пробрасывает все стандартные атрибуты
 * `<button>`, поддерживает `ref` через `forwardRef`, именованные размеры и
 * цветовой шорткат `color`.
 */
import React, { forwardRef, useCallback } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { useNixaConfig } from '../NixaProvider';
import { fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';

/** Именованные размеры кнопки. */
export type FillButtonSize = 'sm' | 'md' | 'lg';

/** Тонкая настройка внешнего свечения (`box-shadow`) кнопки. */
export interface FillButtonGlow {
  /** Радиус размытия в px. По умолчанию `14`. */
  blur?: number;
  /** Расширение тени в px. По умолчанию `0`. */
  spread?: number;
  /** Прозрачность от `0` до `1`. По умолчанию `0.28`. */
  opacity?: number;
  /** Смещение по X в px. По умолчанию `0`. */
  offsetX?: number;
  /** Смещение по Y в px. По умолчанию `0`. */
  offsetY?: number;
  /** Свой цвет тени (по умолчанию берётся из пропа `color` или `var(--nx-accent, #a864eb)`). */
  color?: string;
}

export interface FillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Размер кнопки: `'sm' | 'md' | 'lg'`. По умолчанию `'md'`. */
  size?: FillButtonSize;
  /**
   * Шорткат для быстрой перекраски: задаёт `--nx-fill-btn-accent` и служит
   * источником цвета для свечения. Принимает любой CSS-цвет (например
   * `rgb(193, 163, 98)` для золотой кнопки или `var(--nx-cyan)` для циановой).
   */
  color?: string;
  /**
   * Внешнее свечение кнопки:
   *   - `false` — полностью отключить свечение (`box-shadow: none`);
   *   - строка — готовое значение `box-shadow` (например `'0 0 20px #ff0'`);
   *   - объект `FillButtonGlow` — тонкая настройка (blur/spread/opacity/offset/color);
   *   - `true` (по умолчанию) — компактное свечение на основе `color`/токена.
   */
  glow?: boolean | string | FillButtonGlow;
  /**
   * Тактильный отклик Telegram при клике. Если не задан, берётся глобальное
   * значение `haptic` из `useNixaConfig()`.
   */
  haptic?: boolean;
}

export const FillButton = forwardRef<HTMLButtonElement, FillButtonProps>(
  (
    {
      size = 'md',
      color,
      glow = true,
      haptic,
      className,
      style,
      disabled,
      onClick,
      type = 'button',
      children,
      ...props
    },
    ref,
  ) => {
    const config = useNixaConfig();
    // Точечный проп переопределяет глобальный флаг из NixaProvider.
    const isHaptic = haptic ?? config.haptic;

    const handleClick = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        if (isHaptic && !disabled) fireSelectionHaptic();
        onClick?.(event);
      },
      [isHaptic, disabled, onClick],
    );

    // Переменные стиля: цвет заливки и внешнее свечение.
    const styleVars: Record<string, string> = {};

    // Цветовой шорткат: перекрашиваем заливку (и служит цветом для свечения).
    if (color) styleVars['--nx-fill-btn-accent'] = color;

    // Свечение: `false` | готовая строка | объект настроек | `true` (дефолт).
    if (glow === false) {
      styleVars['--nx-fill-btn-glow'] = 'none';
    } else if (typeof glow === 'string') {
      styleVars['--nx-fill-btn-glow'] = glow;
    } else {
      const glowConfig = typeof glow === 'object' && glow !== null ? glow : undefined;
      const offsetX = glowConfig?.offsetX ?? 0;
      const offsetY = glowConfig?.offsetY ?? 0;
      const blur = glowConfig?.blur ?? 14;
      const spread = glowConfig?.spread ?? 0;
      const opacity = glowConfig?.opacity ?? 0.28;
      const glowColor = glowConfig?.color ?? color ?? 'var(--nx-accent, #a864eb)';
      styleVars['--nx-fill-btn-glow'] =
        `${offsetX}px ${offsetY}px ${blur}px ${spread}px ` +
        `color-mix(in srgb, ${glowColor} ${Math.round(opacity * 100)}%, transparent)`;
    }

    return (
      <button
        ref={ref}
        type={type}
        data-size={size}
        className={cx('nx-fill-button', className)}
        style={{ ...(styleVars as CSSProperties), ...style }}
        disabled={disabled}
        onClick={handleClick}
        {...props}
      >
        <span className="nx-fill-button__label">{children}</span>
      </button>
    );
  },
);

FillButton.displayName = 'FillButton';
