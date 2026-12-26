/**
 * @file Switch.tsx
 * @description Интерактивный переключатель (switch/toggle) с «живой» физикой:
 * при зажатии бегунок растягивается (эффект замаха), а перемещение по треку и
 * смена ширины идут упругой пружиной. Стили — в `Switch.css` (`@layer components`).
 *
 * Особенности:
 *  - геометрия (размер бегунка и ход) выводится из фактического размера трека,
 *    поэтому внешние переопределения `--nx-switch-*` не ломают анимацию;
 *  - растянутый бегунок во включённом состоянии «тянется влево», чтобы правый
 *    край оставался прижатым к правому отступу трека;
 *  - опциональные иконки `checkedIcon` / `uncheckedIcon` плавно сменяются
 *    (`scale` + `opacity` внутри бегунка);
 *  - управляемый (`checked`) и неуправляемый (`defaultChecked`) режимы;
 *  - скрытый `<input type="checkbox">` при наличии `name` — для HTML-форм.
 *
 * Компонент использует облегчённый `m` из framer-motion, поэтому должен
 * рендериться внутри `NixaProvider` (там подключён `LazyMotion`).
 */
import React, {
  forwardRef,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { m } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { useNixaConfig } from '../NixaProvider';
import { fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';

/** Именованный размер переключателя. */
export type SwitchSize = 'sm' | 'md' | 'lg';

/** Положение подписи относительно трека. */
export type SwitchLabelPosition = 'left' | 'right';

/** Карта классов для точечного переопределения внешнего вида. */
export interface SwitchClassNames {
  /** Корневая обёртка (трек + подписи). */
  root?: string;
  /** Трек (капсула). */
  track?: string;
  /** Бегунок внутри трека. */
  thumb?: string;
  /** Подпись. */
  label?: string;
  /** Описание под подписью. */
  description?: string;
}

export interface SwitchProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'role' | 'value' | 'name' | 'checked' | 'defaultChecked'
  > {
  /** Размер: `'sm' | 'md' | 'lg'`. По умолчанию `'md'`. */
  size?: SwitchSize;
  /** Управляемое состояние. Если задано — компонент контролируемый. */
  checked?: boolean;
  /** Начальное состояние в неуправляемом режиме. По умолчанию `false`. */
  defaultChecked?: boolean;
  /** Колбэк смены состояния (вызывается и в управляемом, и в неуправляемом режиме). */
  onCheckedChange?: (checked: boolean) => void;
  /** Имя для скрытого `<input type="checkbox">` (совместимость с формами). */
  name?: string;
  /** Значение скрытого `<input type="checkbox">`. */
  value?: string;
  /** Подпись рядом с треком. Клик по ней тоже переключает состояние. */
  label?: ReactNode;
  /** Описание под подписью. */
  description?: ReactNode;
  /** Положение подписи: `'left' | 'right'`. По умолчанию `'right'`. */
  labelPosition?: SwitchLabelPosition;
  /**
   * Шорткат для перекраски: задаёт `--nx-switch-accent` (цвет заливки во
   * включённом состоянии). Принимает любой CSS-цвет.
   */
  color?: string;
  /**
   * Тактильный отклик при переключении. Если не задан, берётся глобальное
   * значение `haptic` из `useNixaConfig()`.
   */
  haptic?: boolean;
  /** Иконка внутри бегунка во включённом состоянии. */
  checkedIcon?: ReactNode;
  /** Иконка внутри бегунка в выключенном состоянии. */
  uncheckedIcon?: ReactNode;
  /** Кастомные классы для внутренних элементов. */
  classNames?: SwitchClassNames;
}

/** Упругая пружина перемещения/растяжения бегунка. */
const THUMB_SPRING: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 30,
  mass: 0.8,
};

/** Пружина смены иконок внутри бегунка. */
const ICON_SPRING: Transition = {
  type: 'spring',
  stiffness: 480,
  damping: 30,
};

/** Доля растяжения бегунка при зажатии. */
const STRETCH_RATIO = 0.28;

/** Запасная геометрия по размерам (совпадает с переменными в `Switch.css`). */
const SIZE_FALLBACK: Record<SwitchSize, { width: number; height: number; padding: number }> = {
  sm: { width: 36, height: 20, padding: 2.5 },
  md: { width: 44, height: 24, padding: 3 },
  lg: { width: 54, height: 30, padding: 3.5 },
};

interface SwitchGeometry {
  /** Ширина бегунка в покое: `height - padding * 2`. */
  thumbSize: number;
  /** Ход бегунка от левого до правого отступа: `width - height`. */
  travel: number;
}

/** Считает геометрию бегунка из габаритов трека. */
function computeGeometry(width: number, height: number, padding: number): SwitchGeometry {
  return {
    thumbSize: Math.max(0, height - padding * 2),
    travel: Math.max(0, width - height),
  };
}

/** Геометрия из запасных значений размера — до первого измерения в layout-эффекте. */
function fallbackGeometry(size: SwitchSize): SwitchGeometry {
  const { width, height, padding } = SIZE_FALLBACK[size];
  return computeGeometry(width, height, padding);
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  (
    {
      size = 'md',
      checked,
      defaultChecked = false,
      onCheckedChange,
      name,
      value,
      label,
      description,
      labelPosition = 'right',
      color,
      haptic,
      checkedIcon,
      uncheckedIcon,
      classNames,
      className,
      style,
      disabled,
      onClick,
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      onPointerCancel,
      onKeyDown,
      onKeyUp,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const config = useNixaConfig();
    // Точечный проп переопределяет глобальный флаг из NixaProvider.
    const isHaptic = haptic ?? config.haptic;

    const isControlled = checked !== undefined;
    const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
    const isChecked = isControlled ? (checked as boolean) : uncontrolledChecked;

    // Зажатие (мышь/палец/клавиатура) растягивает бегунок.
    const [pressed, setPressed] = useState(false);
    const trackRef = useRef<HTMLSpanElement>(null);
    const [geometry, setGeometry] = useState<SwitchGeometry>(() => fallbackGeometry(size));

    // Измеряем реальный трек: уважаем внешние переопределения `--nx-switch-*`.
    useLayoutEffect(() => {
      const el = trackRef.current;
      if (!el) return;

      const measure = () => {
        const rect = el.getBoundingClientRect();
        const computed = getComputedStyle(el);
        const padding =
          Number.parseFloat(computed.getPropertyValue('--nx-switch-padding')) || 0;
        const width = rect.width || SIZE_FALLBACK[size].width;
        const height = rect.height || SIZE_FALLBACK[size].height;
        const next = computeGeometry(width, height, padding);

        setGeometry((prev) =>
          prev.thumbSize === next.thumbSize && prev.travel === next.travel ? prev : next,
        );
      };

      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }, [size]);

    const toggle = useCallback(() => {
      if (disabled) return;
      const next = !isChecked;
      if (!isControlled) setUncontrolledChecked(next);
      onCheckedChange?.(next);
      if (isHaptic) fireSelectionHaptic();
    }, [disabled, isChecked, isControlled, onCheckedChange, isHaptic]);

    const startPress = useCallback(() => {
      if (disabled) return;
      setPressed(true);
    }, [disabled]);

    const stopPress = useCallback(() => {
      setPressed((prev) => (prev ? false : prev));
    }, []);

    const handleClick = useCallback(
      (event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        toggle();
      },
      [onClick, toggle],
    );

    // Подписи рядом: клик по тексту тоже переключает (кроме `disabled`).
    const handleLabelsClick = useCallback(() => {
      toggle();
    }, [toggle]);

    // === Геометрия анимации ===
    // Растягиваем бегунок при зажатии; во включённом состоянии «тянем влево»,
    // чтобы правый край бегунка оставался прижатым к правому отступу трека.
    const stretch = pressed && !disabled ? geometry.thumbSize * STRETCH_RATIO : 0;
    const thumbWidth = geometry.thumbSize + stretch;
    const thumbX = (isChecked ? geometry.travel : 0) - (isChecked ? stretch : 0);

    // === Доступность подписей ===
    const autoId = useId();
    const labelId = label != null ? `${autoId}-label` : undefined;
    const descriptionId = description != null ? `${autoId}-description` : undefined;
    // Явные `aria-*` пользователя имеют приоритет над автоматической привязкой:
    // не стираем их при переопределении (jsx-`undefined` удалил бы атрибут).
    const ariaLabelledBy =
      props['aria-labelledby'] ??
      (labelId && props['aria-label'] == null ? labelId : undefined);
    const ariaDescribedBy = description != null ? descriptionId : props['aria-describedby'];

    const controlStyle: CSSProperties | undefined =
      color != null
        ? ({ ...style, '--nx-switch-accent': color } as CSSProperties)
        : style;

    const hasLabels = label != null || description != null;

    return (
      <span
        className={cx('nx-switch', className, classNames?.root)}
        data-size={size}
        data-checked={isChecked ? 'true' : 'false'}
        data-label-position={labelPosition}
        data-disabled={disabled ? 'true' : 'false'}
      >
        <button
          {...props}
          ref={ref}
          type="button"
          role="switch"
          aria-checked={isChecked}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
          data-checked={isChecked ? 'true' : 'false'}
          data-size={size}
          className="nx-switch__control"
          style={controlStyle}
          onClick={handleClick}
          onPointerDown={(event) => {
            onPointerDown?.(event);
            startPress();
          }}
          onPointerUp={(event) => {
            onPointerUp?.(event);
            stopPress();
          }}
          onPointerLeave={(event) => {
            onPointerLeave?.(event);
            stopPress();
          }}
          onPointerCancel={(event) => {
            onPointerCancel?.(event);
            stopPress();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key === ' ' || event.key === 'Enter') startPress();
          }}
          onKeyUp={(event) => {
            onKeyUp?.(event);
            if (event.key === ' ' || event.key === 'Enter') stopPress();
          }}
          onBlur={(event) => {
            onBlur?.(event);
            stopPress();
          }}
        >
          <span ref={trackRef} className={cx('nx-switch__track', classNames?.track)}>
            <m.span
              className={cx('nx-switch__thumb', classNames?.thumb)}
              initial={false}
              animate={{ x: thumbX, width: thumbWidth }}
              transition={THUMB_SPRING}
            >
              {uncheckedIcon != null ? (
                <m.span
                  className="nx-switch__icon"
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: isChecked ? 0 : 1, scale: isChecked ? 0.4 : 1 }}
                  transition={ICON_SPRING}
                >
                  {uncheckedIcon}
                </m.span>
              ) : null}

              {checkedIcon != null ? (
                <m.span
                  className="nx-switch__icon"
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: isChecked ? 1 : 0, scale: isChecked ? 1 : 0.4 }}
                  transition={ICON_SPRING}
                >
                  {checkedIcon}
                </m.span>
              ) : null}
            </m.span>
          </span>
        </button>

        {hasLabels ? (
          <span className="nx-switch__labels" onClick={handleLabelsClick}>
            {label != null ? (
              <span id={labelId} className={cx('nx-switch__label', classNames?.label)}>
                {label}
              </span>
            ) : null}
            {description != null ? (
              <span
                id={descriptionId}
                className={cx('nx-switch__description', classNames?.description)}
              >
                {description}
              </span>
            ) : null}
          </span>
        ) : null}

        {/* Совместимость с HTML-формами: синхронизированное скрытое поле. */}
        {name != null ? (
          <input
            type="checkbox"
            name={name}
            value={value}
            checked={isChecked}
            readOnly
            hidden
          />
        ) : null}
      </span>
    );
  },
);

Switch.displayName = 'Switch';
