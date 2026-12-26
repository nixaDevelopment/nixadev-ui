/**
 * @file Select.tsx
 * @description Интерактивный выпадающий список с «живой» физикой: триггер
 * повторяет геометрию `Input`, шеврон упруго разворачивается, а меню рендерится
 * через портал в `document.body` и парит с воздушным зазором под триггером
 * (или автоматически переворачивается вверх, если снизу не хватает места).
 * Стили — в `Select.css` (`@layer components`).
 *
 * Особенности:
 *  - геометрия (высота, шрифт, отступы, скругление) выводится из CSS-переменных
 *    `--nx-select-*`, поэтому внешние переопределения не ломают вид;
 *  - скругление пропорционально высоте и ограничено её половиной (капсула при
 *    `--nx-radius-k >= 0.5`);
 *  - блок `label` / `description` / `error` с однократным встряхиванием при ошибке;
 *  - опциональные режимы (все выключены по умолчанию): `searchable`, `clearable`,
 *    `multiple`;
 *  - доступность: `role="combobox"`, `aria-expanded`, закрытие по `Escape` и клику
 *    вне, навигация `ArrowUp` / `ArrowDown` и выбор по `Enter` / `Space`.
 *
 * Компонент использует облегчённый `m` + `AnimatePresence` из framer-motion,
 * поэтому должен рендериться внутри `NixaProvider` (там подключён `LazyMotion`).
 */
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useAnimationControls } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { useNixaConfig } from '../NixaProvider';
import { CloseButton } from '../CloseButton';
import { fireNotificationHaptic, fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';

/** Именованный размер триггера. */
export type SelectSize = 'sm' | 'md' | 'lg';

/** Описание одного пункта списка. */
export interface SelectOption {
  /** Уникальное значение пункта. */
  value: string;
  /** Текст/разметка пункта. */
  label: ReactNode;
  /** Дополнительное описание под подписью. */
  description?: ReactNode;
  /** Иконка слева от подписи. */
  icon?: ReactNode;
  /** Недоступный пункт. */
  disabled?: boolean;
}

/** Карта классов для точечного переопределения внешнего вида. */
export interface SelectClassNames {
  /** Корневая обёртка (подпись + триггер + подсказка/ошибка). */
  root?: string;
  /** Подпись над триггером. */
  label?: string;
  /** Триггер (кнопка выбора). */
  trigger?: string;
  /** Выпадающее меню (рендерится порталом). */
  dropdown?: string;
  /** Пункт меню. */
  option?: string;
  /** Поле поиска внутри меню. */
  search?: string;
  /** Текст подсказки под триггером. */
  description?: string;
  /** Текст ошибки под триггером. */
  error?: string;
}

export interface SelectProps
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    | 'onChange'
    | 'color'
    | 'children'
    | 'onDrag'
    | 'onDragStart'
    | 'onDragEnd'
    | 'onDragEnter'
    | 'onDragLeave'
    | 'onDragOver'
    | 'onDrop'
    | 'onAnimationStart'
    | 'onAnimationEnd'
    | 'onAnimationIteration'
  > {
  /** Список пунктов. */
  options: SelectOption[];
  /** Управляемое значение: `string` для одиночного выбора, `string[]` — для `multiple`. */
  value?: string | string[];
  /** Начальное значение в неуправляемом режиме. */
  defaultValue?: string | string[];
  /** Колбэк смены значения (и в управляемом, и в неуправляемом режиме). */
  onChange?: (value: any) => void;
  /** Текст-заглушка, пока ничего не выбрано. */
  placeholder?: string;
  /** Подпись над триггером. */
  label?: ReactNode;
  /** Подсказка под триггером (скрывается, пока показана ошибка). */
  description?: ReactNode;
  /** Текст ошибки. Переводит триггер в состояние `data-invalid` и вызывает встряхивание. */
  error?: ReactNode;
  /** Слот слева от значения (иконка, префикс и т.п.). */
  leftSection?: ReactNode;
  /** Размер: `'sm' | 'md' | 'lg'`. По умолчанию `'md'`. */
  size?: SelectSize;
  /**
   * Шорткат для перекраски акцента: задаёт `--nx-select-accent` (цвет рамки при
   * фокусе и открытом меню). Принимает любой CSS-цвет.
   */
  color?: string;
  /** Отключённое состояние. */
  disabled?: boolean;
  /** Обязательное поле (акцентная звёздочка у подписи). */
  required?: boolean;
  /**
   * Тактильный отклик при выборе/очистке и появлении ошибки. Если не задан,
   * берётся глобальное значение `haptic` из `useNixaConfig()`.
   */
  haptic?: boolean;
  /** Включить поиск по пунктам в верхней части меню. По умолчанию `false`. */
  searchable?: boolean;
  /** Показывать кнопку очистки, когда значение выбрано. По умолчанию `false`. */
  clearable?: boolean;
  /** Режим мультивыбора: значение работает как `string[]`. По умолчанию `false`. */
  multiple?: boolean;
  /** Сообщение пустого результата поиска. По умолчанию «Ничего не найдено». */
  nothingFoundMessage?: ReactNode;
  /** Кастомные классы для внутренних элементов. */
  classNames?: SelectClassNames;
}

/** Пружина разворота шеврона. */
const CHEVRON_SPRING: Transition = { type: 'spring', stiffness: 450, damping: 28 };

/** Быстрая пружина появления/скрытия меню и встроенных контролов. */
const MENU_SPRING: Transition = { type: 'spring', stiffness: 480, damping: 32 };

/** Пружина появления/скрытия встроенных контролов триггера. */
const CONTROL_SPRING: Transition = { type: 'spring', stiffness: 500, damping: 30 };

/** Переход выезда блока ошибки/подсказки. */
const FEEDBACK_TRANSITION: Transition = { duration: 0.2, ease: 'easeOut' };

/** Однократное пружинное встряхивание триггера при переходе в состояние ошибки. */
const SHAKE_TRANSITION: Transition = { duration: 0.42, ease: 'easeInOut' };

/** Воздушный зазор между триггером и меню. */
const MENU_GAP = 6;

/** Минимальный запас места под меню (до первого измерения высоты). */
const MIN_MENU_SPACE = 200;

/** Ширина зоны тумана при скролле списка. */
const FOG_RANGE = 22;

/** Позиция портального меню относительно вьюпорта. */
interface MenuPosition {
  left: number;
  width: number;
  top: number | null;
  bottom: number | null;
  placement: 'top' | 'bottom';
}

/** Рекурсивно собирает текст из `ReactNode` (для фильтрации по `label` / `description`). */
function nodeToText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join(' ');
  if (React.isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    return nodeToText(props.children);
  }
  return '';
}

export const Select = forwardRef<HTMLDivElement, SelectProps>(
  (
    {
      options,
      value,
      defaultValue,
      onChange,
      placeholder = 'Выберите…',
      label,
      description,
      error,
      leftSection,
      size = 'md',
      color,
      disabled = false,
      required = false,
      haptic,
      searchable = false,
      clearable = false,
      multiple = false,
      nothingFoundMessage = 'Ничего не найдено',
      classNames,
      className,
      style,
      id,
      onClick,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const config = useNixaConfig();
    // Точечный проп переопределяет глобальный флаг из NixaProvider.
    const isHaptic = haptic ?? config.haptic;

    const autoId = useId();
    const triggerId = id ?? `${autoId}-trigger`;
    const listboxId = `${autoId}-listbox`;
    const descriptionId = `${autoId}-description`;
    const errorId = `${autoId}-error`;

    const triggerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

    // === Управляемый / неуправляемый режим ===
    const isControlled = value !== undefined;
    const [uncontrolled, setUncontrolled] = useState<string[]>(() => {
      if (defaultValue == null) return [];
      return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
    });

    const controlledValues = useMemo<string[]>(() => {
      if (value == null) return [];
      return Array.isArray(value) ? value : [value];
    }, [value]);

    const selectedValues = isControlled ? controlledValues : uncontrolled;

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlighted, setHighlighted] = useState(-1);
    const [position, setPosition] = useState<MenuPosition | null>(null);

    const hasError = error != null && error !== false && error !== '';

    const filteredOptions = useMemo(() => {
      if (!searchable) return options;
      const needle = query.trim().toLowerCase();
      if (!needle) return options;
      return options.filter((option) =>
        `${nodeToText(option.label)} ${nodeToText(option.description)}`
          .toLowerCase()
          .includes(needle),
      );
    }, [options, searchable, query]);

    const selectedSingle = useMemo(() => {
      if (multiple) return undefined;
      const current = selectedValues[0];
      return options.find((option) => option.value === current);
    }, [multiple, options, selectedValues]);

    const selectedMulti = useMemo(
      () =>
        selectedValues
          .map((val) => options.find((option) => option.value === val))
          .filter((option): option is SelectOption => option != null),
      [options, selectedValues],
    );

    // Актуальная подсветка выводится во время рендера: если сохранённый индекс
    // стал невалидным после перефильтрации, берём первый доступный пункт.
    const activeIndex = useMemo(() => {
      if (
        highlighted >= 0 &&
        highlighted < filteredOptions.length &&
        !filteredOptions[highlighted]?.disabled
      ) {
        return highlighted;
      }
      return filteredOptions.findIndex((option) => !option.disabled);
    }, [highlighted, filteredOptions]);

    const hasValue = selectedValues.length > 0;
    const showClear = clearable && hasValue && !disabled;

    // Пробрасываем внешний ref и сохраняем внутренний — для позиционирования и фокуса.
    const setTriggerRef = useCallback(
      (node: HTMLDivElement | null) => {
        triggerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      },
      [ref],
    );

    // === Позиционирование портального меню ===
    const computePosition = useCallback(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const menuHeight = menuRef.current?.offsetHeight ?? 0;

      const spaceBelow = viewportHeight - rect.bottom - MENU_GAP;
      const spaceAbove = rect.top - MENU_GAP;

      // Переворачиваем вверх, только если снизу не хватает места и сверху его больше.
      const flip =
        menuHeight > 0
          ? spaceBelow < menuHeight && spaceAbove > spaceBelow
          : spaceBelow < MIN_MENU_SPACE && spaceAbove > spaceBelow;

      const next: MenuPosition = {
        left: rect.left,
        width: rect.width,
        top: flip ? null : rect.bottom + MENU_GAP,
        bottom: flip ? viewportHeight - rect.top + MENU_GAP : null,
        placement: flip ? 'top' : 'bottom',
      };

      setPosition((prev) =>
        prev &&
        prev.left === next.left &&
        prev.width === next.width &&
        prev.top === next.top &&
        prev.bottom === next.bottom &&
        prev.placement === next.placement
          ? prev
          : next,
      );
    }, []);

    // Пересчёт координат при скролле (в т.ч. внутри контейнеров) и ресайзе окна.
    useEffect(() => {
      if (!open) return;

      const handle = () => computePosition();
      window.addEventListener('scroll', handle, true);
      window.addEventListener('resize', handle);
      return () => {
        window.removeEventListener('scroll', handle, true);
        window.removeEventListener('resize', handle);
      };
    }, [open, computePosition]);

    // До-измерение после отрисовки меню: высота становится известна — уточняем flip.
    useLayoutEffect(() => {
      if (!open) return;
      computePosition();
    }, [open, position?.placement, filteredOptions, computePosition]);

    // Клик вне триггера и меню закрывает список.
    useEffect(() => {
      if (!open) return;

      const handlePointerDown = (event: PointerEvent) => {
        const target = event.target as Node | null;
        if (!target) return;
        if (triggerRef.current?.contains(target)) return;
        if (menuRef.current?.contains(target)) return;
        setOpen(false);
        setQuery('');
      };

      document.addEventListener('pointerdown', handlePointerDown, true);
      return () => document.removeEventListener('pointerdown', handlePointerDown, true);
    }, [open]);

    // Автофокус поля поиска при открытии.
    useEffect(() => {
      if (!open || !searchable) return;
      const raf = window.requestAnimationFrame(() => searchRef.current?.focus());
      return () => window.cancelAnimationFrame(raf);
    }, [open, searchable]);

    // === Туман у краёв списка при прокрутке ===
    const updateFog = useCallback(() => {
      const list = listRef.current;
      if (!list) return;
      const { scrollTop, scrollHeight, clientHeight } = list;
      const maxScroll = scrollHeight - clientHeight;
      const topAlpha = Math.min(scrollTop / FOG_RANGE, 1);
      const bottomAlpha = maxScroll <= 1 ? 0 : Math.min((maxScroll - scrollTop) / FOG_RANGE, 1);
      list.style.setProperty('--top-fog-alpha', topAlpha.toFixed(3));
      list.style.setProperty('--bottom-fog-alpha', bottomAlpha.toFixed(3));
    }, []);

    useEffect(() => {
      if (!open) return;
      updateFog();
    }, [open, filteredOptions, updateFog]);

    // Прокручиваем список к подсвеченному пункту при навигации с клавиатуры.
    useEffect(() => {
      if (!open) return;
      const el = optionRefs.current[activeIndex];
      if (el) el.scrollIntoView({ block: 'nearest' });
      updateFog();
    }, [open, activeIndex, updateFog]);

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

    // === Открытие / закрытие и выбор ===
    const closeMenu = useCallback(() => {
      setOpen(false);
      setQuery('');
    }, []);

    const openMenu = useCallback(() => {
      if (disabled) return;
      computePosition();
      setOpen(true);
      setQuery('');
      const selectedIndex = options.findIndex(
        (option) => !option.disabled && selectedValues.includes(option.value),
      );
      const firstEnabled = options.findIndex((option) => !option.disabled);
      setHighlighted(selectedIndex >= 0 ? selectedIndex : firstEnabled);
    }, [disabled, computePosition, options, selectedValues]);

    const commit = useCallback(
      (nextValues: string[]) => {
        if (!isControlled) setUncontrolled(nextValues);
        const payload: string | string[] = multiple ? nextValues : (nextValues[0] ?? '');
        onChange?.(payload);
      },
      [isControlled, multiple, onChange],
    );

    const selectOption = useCallback(
      (option: SelectOption) => {
        if (option.disabled) return;

        if (multiple) {
          const has = selectedValues.includes(option.value);
          commit(
            has
              ? selectedValues.filter((val) => val !== option.value)
              : [...selectedValues, option.value],
          );
        } else {
          commit([option.value]);
          closeMenu();
          triggerRef.current?.focus();
        }

        if (isHaptic) fireSelectionHaptic();
      },
      [multiple, selectedValues, commit, closeMenu, isHaptic],
    );

    const handleClear = useCallback(
      (event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        commit([]);
        if (isHaptic) fireSelectionHaptic();
      },
      [commit, isHaptic],
    );

    const removeValue = useCallback(
      (val: string, event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        commit(selectedValues.filter((item) => item !== val));
        if (isHaptic) fireSelectionHaptic();
      },
      [commit, selectedValues, isHaptic],
    );

    const moveHighlight = useCallback(
      (delta: number) => {
        const count = filteredOptions.length;
        if (count === 0) return;
        let index = activeIndex;
        if (index < 0) index = delta > 0 ? -1 : 0;
        for (let step = 0; step < count; step += 1) {
          index = (index + delta + count) % count;
          if (!filteredOptions[index]?.disabled) {
            setHighlighted(index);
            return;
          }
        }
      },
      [filteredOptions, activeIndex],
    );

    const handleTriggerClick = useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (disabled) return;
        if (open) closeMenu();
        else openMenu();
      },
      [onClick, disabled, open, closeMenu, openMenu],
    );

    const handleTriggerKeyDown = useCallback(
      (event: KeyboardEvent<HTMLDivElement>) => {
        if (disabled) return;

        // Не перехватываем Space/Enter, если событие пришло от дочерней кнопки
        // (очистка или крестик тега) — иначе сломается её собственная активация.
        if (
          event.target !== event.currentTarget &&
          (event.key === ' ' || event.key === 'Enter')
        ) {
          return;
        }

        switch (event.key) {
          case 'ArrowDown':
            event.preventDefault();
            if (!open) openMenu();
            else moveHighlight(1);
            break;
          case 'ArrowUp':
            event.preventDefault();
            if (!open) openMenu();
            else moveHighlight(-1);
            break;
          case 'Enter':
          case ' ':
            event.preventDefault();
            if (open) {
              const option = filteredOptions[activeIndex];
              if (option) selectOption(option);
            } else {
              openMenu();
            }
            break;
          case 'Escape':
            if (open) {
              event.preventDefault();
              closeMenu();
            }
            break;
          case 'Tab':
            if (open) closeMenu();
            break;
          default:
            break;
        }
      },
      [disabled, open, openMenu, moveHighlight, filteredOptions, activeIndex, selectOption, closeMenu],
    );

    const handleMenuKeyDown = useCallback(
      (event: KeyboardEvent<HTMLDivElement>) => {
        switch (event.key) {
          case 'ArrowDown':
            event.preventDefault();
            moveHighlight(1);
            break;
          case 'ArrowUp':
            event.preventDefault();
            moveHighlight(-1);
            break;
          case 'Enter': {
            event.preventDefault();
            const option = filteredOptions[activeIndex];
            if (option) selectOption(option);
            break;
          }
          case 'Escape':
            event.preventDefault();
            closeMenu();
            triggerRef.current?.focus();
            break;
          case 'Tab':
            closeMenu();
            break;
          default:
            break;
        }
      },
      [moveHighlight, filteredOptions, activeIndex, selectOption, closeMenu],
    );

    const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
      setQuery(event.target.value);
    }, []);

    const ariaDescribedBy =
      props['aria-describedby'] ??
      (hasError ? errorId : description != null ? descriptionId : undefined);

    const rootStyle: CSSProperties | undefined =
      color != null
        ? ({ ...style, '--nx-select-accent': color } as CSSProperties)
        : style;

    const requiredMark = required ? (
      <span className="nx-select__required" aria-hidden="true">
        *
      </span>
    ) : null;

    const isFlipped = position?.placement === 'top';

    return (
      <div
        className={cx('nx-select', className, classNames?.root)}
        data-size={size}
        data-open={open ? 'true' : 'false'}
        data-invalid={hasError ? 'true' : 'false'}
        data-disabled={disabled ? 'true' : 'false'}
        data-multiple={multiple ? 'true' : 'false'}
        style={rootStyle}
      >
        {label != null ? (
          <label htmlFor={triggerId} className={cx('nx-select__label', classNames?.label)}>
            {label}
            {requiredMark}
          </label>
        ) : null}

        <m.div
          {...props}
          ref={setTriggerRef}
          id={triggerId}
          role="combobox"
          tabIndex={disabled ? -1 : 0}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={
            open && activeIndex >= 0 ? `${autoId}-option-${activeIndex}` : undefined
          }
          aria-invalid={hasError ? true : undefined}
          aria-describedby={ariaDescribedBy}
          aria-disabled={disabled || undefined}
          className={cx('nx-select__trigger', classNames?.trigger)}
          animate={controls}
          onClick={handleTriggerClick}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            handleTriggerKeyDown(event);
          }}
        >
          {leftSection != null ? (
            <span className="nx-select__section" aria-hidden="true">
              {leftSection}
            </span>
          ) : null}

          {multiple ? (
            selectedMulti.length > 0 ? (
              <span className="nx-select__value nx-select__value--multiple">
                {selectedMulti.map((option) => (
                  <span key={option.value} className="nx-select__chip">
                    {option.icon != null ? (
                      <span className="nx-select__chip-icon" aria-hidden="true">
                        {option.icon}
                      </span>
                    ) : null}
                    <span className="nx-select__chip-label">{option.label}</span>
                    <button
                      type="button"
                      className="nx-select__chip-remove"
                      aria-label="Удалить"
                      onClick={(event) => removeValue(option.value, event)}
                    >
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </span>
                ))}
              </span>
            ) : (
              <span className="nx-select__value">
                <span className="nx-select__placeholder">{placeholder}</span>
              </span>
            )
          ) : selectedSingle ? (
            <span className="nx-select__value">
              <span className="nx-select__selected">
                {selectedSingle.icon != null ? (
                  <span className="nx-select__section" aria-hidden="true">
                    {selectedSingle.icon}
                  </span>
                ) : null}
                <span className="nx-select__selected-label">{selectedSingle.label}</span>
              </span>
            </span>
          ) : (
            <span className="nx-select__value">
              <span className="nx-select__placeholder">{placeholder}</span>
            </span>
          )}

          {/* `popLayout` сразу убирает исчезающий контрол из потока, а
           * `layout="position"` плавно сдвигает шеврон — без телепортации. */}
          <AnimatePresence mode="popLayout" initial={false}>
            {showClear ? (
              <m.span
                key="clear"
                className="nx-select__control"
                layout="position"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={CONTROL_SPRING}
              >
                <CloseButton size="sm" onClick={handleClear} aria-label="Очистить выбор" />
              </m.span>
            ) : null}
          </AnimatePresence>

          <m.span
            className="nx-select__control nx-select__chevron"
            layout="position"
            aria-hidden="true"
            initial={false}
            animate={{ rotate: open ? 180 : 0 }}
            transition={CHEVRON_SPRING}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </m.span>
        </m.div>

        {/* Ошибка / подсказка: плавный выезд и сворачивание. */}
        <AnimatePresence initial={false}>
          {hasError ? (
            <m.div
              key="error"
              id={errorId}
              className={cx('nx-select__feedback', 'nx-select__feedback--error', classNames?.error)}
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
              className={cx('nx-select__feedback', classNames?.description)}
              initial={{ opacity: 0, y: -4, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -4, height: 0 }}
              transition={FEEDBACK_TRANSITION}
            >
              {description}
            </m.div>
          ) : null}
        </AnimatePresence>

        {/* Портальное меню: не обрезается контейнерами с `overflow: hidden`. */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {open && position ? (
                <m.div
                  key="nx-select-dropdown"
                  ref={menuRef}
                  id={listboxId}
                  role="listbox"
                  aria-multiselectable={multiple || undefined}
                  data-placement={position.placement}
                  className={cx('nx-select__dropdown', classNames?.dropdown)}
                  style={{
                    position: 'fixed',
                    left: position.left,
                    width: position.width,
                    top: position.top ?? undefined,
                    bottom: position.bottom ?? undefined,
                    transformOrigin: isFlipped ? 'bottom center' : 'top center',
                    ...(color != null ? { '--nx-select-accent': color } : null),
                  } as CSSProperties}
                  initial={{ opacity: 0, scale: 0.96, y: isFlipped ? 6 : -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: isFlipped ? 6 : -6 }}
                  transition={MENU_SPRING}
                  onKeyDown={handleMenuKeyDown}
                >
                  {searchable ? (
                    <div className="nx-select__search">
                      <input
                        ref={searchRef}
                        className={cx('nx-select__search-input', classNames?.search)}
                        type="text"
                        value={query}
                        placeholder="Поиск…"
                        aria-label="Поиск по пунктам"
                        autoComplete="off"
                        spellCheck={false}
                        onChange={handleSearchChange}
                      />
                    </div>
                  ) : null}

                  <div ref={listRef} className="nx-select__list" onScroll={updateFog}>
                    {filteredOptions.length > 0 ? (
                      filteredOptions.map((option, index) => {
                        const isSelected = selectedValues.includes(option.value);
                        return (
                          <button
                            key={option.value}
                            ref={(el) => {
                              optionRefs.current[index] = el;
                            }}
                            id={`${autoId}-option-${index}`}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            disabled={option.disabled}
                            data-highlighted={index === activeIndex ? 'true' : 'false'}
                            data-selected={isSelected ? 'true' : 'false'}
                            data-disabled={option.disabled ? 'true' : 'false'}
                            className={cx('nx-select__option', classNames?.option)}
                            onMouseEnter={() => {
                              if (!option.disabled) setHighlighted(index);
                            }}
                            onClick={() => selectOption(option)}
                          >
                            {option.icon != null ? (
                              <span className="nx-select__option-icon" aria-hidden="true">
                                {option.icon}
                              </span>
                            ) : null}

                            <span className="nx-select__option-body">
                              <span className="nx-select__option-label">{option.label}</span>
                              {option.description != null ? (
                                <span className="nx-select__option-description">
                                  {option.description}
                                </span>
                              ) : null}
                            </span>

                            {isSelected ? (
                              <span className="nx-select__option-check" aria-hidden="true">
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="m5 13 4 4L19 7" />
                                </svg>
                              </span>
                            ) : null}
                          </button>
                        );
                      })
                    ) : (
                      <div className="nx-select__empty">{nothingFoundMessage}</div>
                    )}
                  </div>
                </m.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )}
      </div>
    );
  },
);

Select.displayName = 'Select';
