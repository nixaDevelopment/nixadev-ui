/**
 * @file Input.tsx
 * @description Текстовое поле с «живой» физикой: плавающей подписью, слотами,
 * встроенными контролами и пружинными микро-анимациями. Стили — в `Input.css`
 * (`@layer components`).
 *
 * Особенности:
 *  - геометрия (высота, шрифт, отступы, скругление) выводится из CSS-переменных
 *    `--nx-input-*`, поэтому внешние переопределения не ломают вид;
 *  - скругление пропорционально высоте и ограничено её половиной: при
 *    `--nx-radius-k >= 0.5` получается аккуратная капсула, а не эллипс;
 *  - два режима подписи: классическая (`<label>` над полем) и плавающая
 *    (`floatingLabel`), которая уменьшается и поднимается вверх при фокусе или
 *    наличии значения;
 *  - управляемый (`value`) и неуправляемый (`defaultValue`) режимы;
 *  - опциональная очистка (`clearable`), переключатель видимости пароля
 *    (`passwordToggle`) и слоты `leftSection` / `rightSection`;
 *  - блок ошибки/подсказки плавно выезжает через `AnimatePresence`, а при
 *    переходе в состояние ошибки обёртка делает однократное встряхивание.
 *
 * Компонент использует облегчённый `m` + `AnimatePresence` из framer-motion,
 * поэтому должен рендериться внутри `NixaProvider` (там подключён `LazyMotion`).
 */
import React, { forwardRef, useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { AnimatePresence, m, useAnimationControls } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { useNixaConfig } from '../NixaProvider';
import { CloseButton } from '../CloseButton';
import { EyeButton } from '../EyeButton';
import { fireNotificationHaptic, fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';

/** Именованный размер поля. */
export type InputSize = 'sm' | 'md' | 'lg';

/** Карта классов для точечного переопределения внешнего вида. */
export interface InputClassNames {
  /** Корневая обёртка (подпись + поле + подсказка/ошибка). */
  root?: string;
  /** Подпись (классическая или плавающая). */
  label?: string;
  /** Обёртка самого поля (рамка, фон, кольцо фокуса). */
  wrapper?: string;
  /** Нативный `<input>`. */
  input?: string;
  /** Слот слева от поля. */
  leftSection?: string;
  /** Слот справа от поля. */
  rightSection?: string;
  /** Текст подсказки под полем. */
  description?: string;
  /** Текст ошибки под полем. */
  error?: string;
}

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'color'> {
  /** Размер: `'sm' | 'md' | 'lg'`. По умолчанию `'md'`. */
  size?: InputSize;
  /** Подпись поля. В обычном режиме — над полем, при `floatingLabel` — внутри. */
  label?: ReactNode;
  /**
   * Плавающая подпись внутри поля: пока поле пустое и не в фокусе, она стоит по
   * вертикальному центру, а затем уменьшается и поднимается вверх.
   */
  floatingLabel?: boolean;
  /** Показывать кнопку очистки, когда поле не пустое и не отключено. */
  clearable?: boolean;
  /**
   * Переключатель видимости пароля (кнопка-глазок). По умолчанию `true`,
   * когда `type="password"`; для остальных типов игнорируется.
   */
  passwordToggle?: boolean;
  /** Слот слева от поля (иконка, префикс и т.п.). */
  leftSection?: ReactNode;
  /** Слот справа от поля (иконка, суффикс и т.п.). */
  rightSection?: ReactNode;
  /** Текст ошибки. Переводит поле в состояние `data-invalid` и вызывает встряхивание. */
  error?: ReactNode;
  /** Подсказка под полем (скрывается, пока показана ошибка). */
  description?: ReactNode;
  /**
   * Шорткат для перекраски акцента: задаёт `--nx-input-accent` (цвет рамки и
   * кольца фокуса). Принимает любой CSS-цвет.
   */
  color?: string;
  /**
   * Тактильный отклик при очистке или появлении ошибки. Если не задан, берётся
   * глобальное значение `haptic` из `useNixaConfig()`.
   */
  haptic?: boolean;
  /** Колбэк очистки поля (вызывается после сброса значения). */
  onClear?: () => void;
  /** Кастомные классы для внутренних элементов. */
  classNames?: InputClassNames;
}

/** Пружина плавающей подписи. */
const LABEL_SPRING: Transition = { type: 'spring', stiffness: 450, damping: 32 };

/** Пружина появления/скрытия встроенных контролов. */
const CONTROL_SPRING: Transition = { type: 'spring', stiffness: 500, damping: 30 };

/** Переход выезда блока ошибки/подсказки. */
const FEEDBACK_TRANSITION: Transition = { duration: 0.2, ease: 'easeOut' };

/** Однократное пружинное встряхивание обёртки при переходе в состояние ошибки. */
const SHAKE_TRANSITION: Transition = { duration: 0.42, ease: 'easeInOut' };

/** Вертикальный сдвиг плавающей подписи (доля высоты поля). */
const FLOAT_Y = '-28%';

/** Уменьшение плавающей подписи. */
const FLOAT_SCALE = 0.78;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      size = 'md',
      label,
      floatingLabel = false,
      clearable = false,
      passwordToggle,
      leftSection,
      rightSection,
      error,
      description,
      color,
      haptic,
      onClear,
      classNames,
      className,
      style,
      id,
      type = 'text',
      value,
      defaultValue,
      disabled,
      required,
      placeholder,
      onChange,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const config = useNixaConfig();
    // Точечный проп переопределяет глобальный флаг из NixaProvider.
    const isHaptic = haptic ?? config.haptic;

    const autoId = useId();
    const inputId = id ?? `${autoId}-input`;
    const descriptionId = `${autoId}-description`;
    const errorId = `${autoId}-error`;

    const inputRef = useRef<HTMLInputElement>(null);

    // === Управляемый / неуправляемый режим ===
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState(() =>
      defaultValue == null ? '' : String(defaultValue),
    );
    const currentValue = isControlled ? value : uncontrolledValue;
    const valueString = currentValue == null ? '' : String(currentValue);
    const hasValue = valueString.length > 0;

    const [focused, setFocused] = useState(false);
    const [revealed, setRevealed] = useState(false);

    const hasError = error != null && error !== false && error !== '';
    const isPassword = type === 'password';
    const showToggle = isPassword && (passwordToggle ?? true);
    const resolvedType = isPassword && revealed ? 'text' : type;

    // Подпись поднята, когда поле в фокусе или содержит значение.
    const floated = floatingLabel && (focused || hasValue);

    const showClear = clearable && hasValue && !disabled;

    // Пробрасываем внешний ref и сохраняем внутренний — для фокуса и очистки.
    const setInputRef = useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLInputElement | null }).current = node;
      },
      [ref],
    );

    // === Встряхивание при переходе в состояние ошибки ===
    const controls = useAnimationControls();
    const hadErrorRef = useRef(hasError);
    useEffect(() => {
      if (hasError && !hadErrorRef.current) {
        void controls.start({ x: [0, -5, 5, -3, 3, 0], transition: SHAKE_TRANSITION });
        if (isHaptic) fireNotificationHaptic('error');
      }
      hadErrorRef.current = hasError;
    }, [hasError, controls, isHaptic]);

    const handleChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        if (!isControlled) setUncontrolledValue(event.target.value);
        onChange?.(event);
      },
      [isControlled, onChange],
    );

    const handleFocus = useCallback(
      (event: React.FocusEvent<HTMLInputElement>) => {
        setFocused(true);
        onFocus?.(event);
      },
      [onFocus],
    );

    const handleBlur = useCallback(
      (event: React.FocusEvent<HTMLInputElement>) => {
        setFocused(false);
        onBlur?.(event);
      },
      [onBlur],
    );

    const handleClear = useCallback(() => {
      const node = inputRef.current;

      if (!isControlled) {
        // Неуправляемое поле: сбрасываем и стейт, и фактическое значение DOM.
        setUncontrolledValue('');
        if (node) node.value = '';
      }

      // Уведомляем управляемый режим тем же событием, что и обычный ввод.
      const event = {
        target: { value: '', name: props.name },
        currentTarget: { value: '', name: props.name },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      onChange?.(event);

      onClear?.();
      if (isHaptic) fireSelectionHaptic();
      node?.focus();
    }, [isControlled, onChange, onClear, isHaptic, props.name]);

    const handleTogglePassword = useCallback(
      (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        setRevealed((prev) => !prev);
      },
      [],
    );

    // Клик по обёртке вне кнопок переводит фокус в поле.
    const handleWrapperClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button')) return;
      inputRef.current?.focus();
    }, []);

    const ariaDescribedBy =
      props['aria-describedby'] ??
      (hasError ? errorId : description != null ? descriptionId : undefined);

    const rootStyle: CSSProperties | undefined =
      color != null
        ? ({ ...style, '--nx-input-accent': color } as CSSProperties)
        : style;

    const requiredMark = required ? (
      <span className="nx-input__required" aria-hidden="true">
        *
      </span>
    ) : null;

    return (
      <div
        className={cx('nx-input', className, classNames?.root)}
        data-size={size}
        data-floating={floatingLabel ? 'true' : 'false'}
        data-floated={floated ? 'true' : 'false'}
        data-invalid={hasError ? 'true' : 'false'}
        data-disabled={disabled ? 'true' : 'false'}
        style={rootStyle}
      >
        {/* Классическая подпись над полем. */}
        {!floatingLabel && label != null ? (
          <label htmlFor={inputId} className={cx('nx-input__label', classNames?.label)}>
            {label}
            {requiredMark}
          </label>
        ) : null}

        <m.div
          className={cx('nx-input__wrapper', classNames?.wrapper)}
          animate={controls}
          onClick={handleWrapperClick}
        >
          {leftSection != null ? (
            <span className={cx('nx-input__section', classNames?.leftSection)}>
              {leftSection}
            </span>
          ) : null}

          <span className="nx-input__field">
            {/* Плавающая подпись внутри поля: пружиной поднимается и уменьшается. */}
            {floatingLabel && label != null ? (
              <m.label
                htmlFor={inputId}
                className={cx(
                  'nx-input__label',
                  'nx-input__label--floating',
                  classNames?.label,
                )}
                initial={false}
                animate={{
                  y: floated ? FLOAT_Y : '0%',
                  scale: floated ? FLOAT_SCALE : 1,
                }}
                transition={LABEL_SPRING}
              >
                {label}
                {requiredMark}
              </m.label>
            ) : null}

            <input
              {...props}
              ref={setInputRef}
              id={inputId}
              type={resolvedType}
              className={cx('nx-input__input', classNames?.input)}
              value={isControlled ? value : undefined}
              defaultValue={isControlled ? undefined : defaultValue}
              placeholder={placeholder}
              required={required}
              disabled={disabled}
              aria-invalid={hasError ? true : undefined}
              aria-describedby={ariaDescribedBy}
              onChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
            />
          </span>

          {rightSection != null ? (
            <m.span
              className={cx('nx-input__section', classNames?.rightSection)}
              layout="position"
            >
              {rightSection}
            </m.span>
          ) : null}

          {/* `popLayout` сразу убирает исчезающий контрол из потока (поле занимает
           * освободившееся место без задержки), а `layout="position"` плавно
           * сдвигает соседние элементы на новое место — без резкого скачка. */}
          <AnimatePresence mode="popLayout" initial={false}>
            {showToggle ? (
              <m.span
                key="password-toggle"
                className="nx-input__control"
                layout="position"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={CONTROL_SPRING}
              >
                <EyeButton
                  size="sm"
                  isOpen={revealed}
                  haptic={isHaptic}
                  onClick={handleTogglePassword}
                />
              </m.span>
            ) : null}
          </AnimatePresence>

          <AnimatePresence mode="popLayout" initial={false}>
            {showClear ? (
              <m.span
                key="clear"
                className="nx-input__control"
                layout="position"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={CONTROL_SPRING}
              >
                <CloseButton size="sm" onClick={handleClear} aria-label="Очистить поле" />
              </m.span>
            ) : null}
          </AnimatePresence>
        </m.div>

        {/* Ошибка / подсказка: плавный выезд и сворачивание. */}
        <AnimatePresence initial={false}>
          {hasError ? (
            <m.div
              key="error"
              id={errorId}
              className={cx('nx-input__feedback', 'nx-input__feedback--error', classNames?.error)}
              role="alert"
              initial={{ opacity: 0, y: -4, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -4, height: 0 }}
              transition={FEEDBACK_TRANSITION}
            >
              {error}
            </m.div>
          ) : description != null ? (
            <m.div
              key="description"
              id={descriptionId}
              className={cx('nx-input__feedback', classNames?.description)}
              initial={{ opacity: 0, y: -4, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -4, height: 0 }}
              transition={FEEDBACK_TRANSITION}
            >
              {description}
            </m.div>
          ) : null}
        </AnimatePresence>
      </div>
    );
  },
);

Input.displayName = 'Input';
