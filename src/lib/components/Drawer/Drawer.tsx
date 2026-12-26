/**
 * @file Drawer.tsx
 * @description Выдвижная панель / шторка с «живой» физикой: выезжает упругой
 * пружиной с любого края (`bottom` / `right` / `left`), закрывается свайпом,
 * кликом по оверлею или по `Escape`. Стили — в `Drawer.css` (`@layer components`).
 *
 * Особенности:
 *  - рендер через `createPortal(..., document.body)` с SSR-проверкой
 *    `typeof document !== 'undefined'` (безопасно для Next.js);
 *  - анимация выезда/заезда построена на облегчённом `m` + `AnimatePresence`
 *    из framer-motion (без `motion`), поэтому компонент обязан рендериться
 *    внутри `NixaProvider` (там подключён `LazyMotion`);
 *  - свайп-закрытие работает только за шапку / ручку-хваталка
 *    (`dragListener={false}` + `useDragControls`), поэтому прокрутка длинного
 *    тела шторки никогда не перехватывается;
 *  - `lockScroll` блокирует прокрутку `body` с компенсацией ширины скроллбара,
 *    чтобы страница не дёргалась при открытии;
 *  - доступность: `role="dialog"`, `aria-modal`, `Escape` и автофокус на панель.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import type { CSSProperties, HTMLAttributes, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useDragControls } from 'framer-motion';
import type { PanInfo, Transition } from 'framer-motion';
import { useNixaConfig } from '../NixaProvider';
import { CloseButton } from '../CloseButton';
import { fireSelectionHaptic } from '../../utils/haptic';
import { cx } from '../../utils/cx';

/** Сторона, с которой выезжает шторка. */
export type DrawerSide = 'bottom' | 'right' | 'left';

/**
 * Размер панели:
 *  - `'sm' | 'md' | 'lg' | 'full'` — именованные пресеты (ширина для боковых,
 *    высота для нижней);
 *  - `number` — точное значение в px;
 *  - `string` — любая CSS-длина (`'40rem'`, `'70%'`, `'calc(...)'`).
 */
export type DrawerSize = 'sm' | 'md' | 'lg' | 'full' | number | string;

/** Карта классов для точечного переопределения внешнего вида. */
export interface DrawerClassNames {
  /** Полупрозрачный бэкдроп на весь экран. */
  overlay?: string;
  /** Панель шторки. */
  panel?: string;
  /** Ручка-хваталка (пилюля снизу). */
  handle?: string;
  /** Шапка (заголовок, описание, кнопка закрытия). */
  header?: string;
  /** Заголовок. */
  title?: string;
  /** Описание под заголовком. */
  description?: string;
  /** Тело (скроллящийся контент). */
  body?: string;
  /** Подвал (прилипает к низу панели). */
  footer?: string;
}

export interface DrawerProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    | 'title'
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
  /** Открыта ли шторка. */
  open: boolean;
  /** Колбэк закрытия (оверлей, `Escape`, кнопка закрытия, свайп). */
  onClose: () => void;
  /** Сторона выезда: `'bottom' | 'right' | 'left'`. По умолчанию `'right'`. */
  side?: DrawerSide;
  /** Размер панели. По умолчанию `'md'`. */
  size?: DrawerSize;
  /** Заголовок в шапке. */
  title?: ReactNode;
  /** Описание под заголовком. */
  description?: ReactNode;
  /** Подвал: прилипает к низу панели (например, кнопки действий). */
  footer?: ReactNode;
  /** Показывать кнопку закрытия в шапке. По умолчанию `true`. */
  withCloseButton?: boolean;
  /** Закрывать по клику на оверлей. По умолчанию `true`. */
  closeOnOverlayClick?: boolean;
  /** Закрывать по клавише `Escape`. По умолчанию `true`. */
  closeOnEscape?: boolean;
  /** Блокировать прокрутку `body` с компенсацией ширины скроллбара. По умолчанию `true`. */
  lockScroll?: boolean;
  /** Разрешить свайп-закрытие за шапку / ручку. По умолчанию `true`. */
  swipeable?: boolean;
  /**
   * Тактильный отклик при открытии и при закрытии свайпом. Если не задан,
   * берётся глобальное значение `haptic` из `useNixaConfig()`.
   */
  haptic?: boolean;
  /** Кастомные классы для внутренних элементов. */
  classNames?: DrawerClassNames;
}

/** Упругая пружина выезда/заезда панели — без излишней раскачки. */
const DRAWER_SPRING: Transition = { type: 'spring', damping: 32, stiffness: 380, mass: 0.9 };

/** Мягкое появление/исчезновение бэкдропа. */
const OVERLAY_TRANSITION: Transition = { duration: 0.22, ease: 'easeOut' };

/** Именованные пресеты размера (всё остальное — произвольное значение). */
const NAMED_SIZES = new Set(['sm', 'md', 'lg', 'full']);

/** Доля размера панели, после которой свайп считается закрывающим. */
const SWIPE_DISTANCE_RATIO = 0.3;

/** Скорость свайпа (px/s), после которой панель закрывается сразу. */
const SWIPE_VELOCITY = 500;

/* === Блокировка прокрутки `body` с общим счётчиком ===
 * Несколько одновременно открытых шторок не должны «перезаписывать» друг друга,
 * поэтому исходные стили запоминаются один раз и восстанавливаются, когда
 * счётчик опускается до нуля. Блокируем скролл только на `body` (без `html`),
 * а ширину страницы компенсируем паддингом справа — так страница не сжимается
 * и не прыгает при открытии шторки. */
let scrollLockCount = 0;
let savedOverflow = '';
let savedPaddingRight = '';

/** Запоминает текущие стили `body` и запрещает прокрутку с компенсацией скроллбара. */
function lockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  if (scrollLockCount === 0) {
    const body = document.body;
    savedOverflow = body.style.overflow;
    savedPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const current = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${current + scrollbarWidth}px`;
    }
  }
  scrollLockCount += 1;
}

/** Снимает блокировку, восстанавливая исходные стили `body` на последнем отпускании. */
function unlockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.overflow = savedOverflow;
    document.body.style.paddingRight = savedPaddingRight;
  }
}

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(
  (
    {
      open,
      onClose,
      side = 'right',
      size = 'md',
      title,
      description,
      footer,
      withCloseButton = true,
      closeOnOverlayClick = true,
      closeOnEscape = true,
      lockScroll = true,
      swipeable = true,
      haptic,
      classNames,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) => {
    const config = useNixaConfig();
    // Точечный проп переопределяет глобальный флаг из NixaProvider.
    const isHaptic = haptic ?? config.haptic;

    const panelRef = useRef<HTMLDivElement | null>(null);
    const dragControls = useDragControls();

    const isVertical = side === 'bottom';
    const dragAxis: 'x' | 'y' = isVertical ? 'y' : 'x';

    // Пробрасываем внешний ref и сохраняем внутренний — для измерения панели.
    const setPanelRef = useCallback(
      (node: HTMLDivElement | null) => {
        panelRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      },
      [ref],
    );

    // === Размер: именованный пресет → `data-size`, произвольный → инлайн-переменная ===
    const isNamedSize = typeof size === 'string' && NAMED_SIZES.has(size);
    const dataSize = isNamedSize ? (size as string) : 'custom';
    const sizeStyle = useMemo<CSSProperties | undefined>(() => {
      if (isNamedSize) return undefined;
      const value = typeof size === 'number' ? `${size}px` : size;
      return { '--nx-drawer-size': value } as CSSProperties;
    }, [isNamedSize, size]);

    // === Направление выезда ===
    const slide = useMemo(() => {
      if (side === 'bottom') {
        return { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } };
      }
      if (side === 'left') {
        return { initial: { x: '-100%' }, animate: { x: 0 }, exit: { x: '-100%' } };
      }
      return { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' } };
    }, [side]);

    // === `Escape` ===
    useEffect(() => {
      if (!open || !closeOnEscape) return;
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      };
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [open, closeOnEscape, onClose]);

    // === Автофокус на панель при открытии ===
    useEffect(() => {
      if (!open) return;
      const raf = window.requestAnimationFrame(() => panelRef.current?.focus());
      return () => window.cancelAnimationFrame(raf);
    }, [open]);

    // === Тактильный отклик при открытии ===
    const wasOpenRef = useRef(false);
    useEffect(() => {
      if (open && !wasOpenRef.current && isHaptic) fireSelectionHaptic();
      wasOpenRef.current = open;
    }, [open, isHaptic]);

    // === Блокировка прокрутки страницы ===
    useEffect(() => {
      if (!open || !lockScroll) return;
      lockBodyScroll();
      return () => unlockBodyScroll();
    }, [open, lockScroll]);

    // === Свайп-закрытие ===
    const handleDragEnd = useCallback(
      (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        const el = panelRef.current;
        const panelSize = isVertical ? (el?.offsetHeight ?? 0) : (el?.offsetWidth ?? 0);
        const offset = isVertical ? info.offset.y : info.offset.x;
        const velocity = isVertical ? info.velocity.y : info.velocity.x;

        // Направление к ближайшей кромке: `left` смахивается влево, остальные — вправо/вниз.
        const towardEdge = side === 'left' ? -1 : 1;
        const distance = towardEdge * offset;
        const speed = towardEdge * velocity;

        if (distance > panelSize * SWIPE_DISTANCE_RATIO || speed > SWIPE_VELOCITY) {
          if (isHaptic) fireSelectionHaptic();
          onClose();
        }
        // Иначе `dragSnapToOrigin` упруго вернёт панель на место.
      },
      [isVertical, side, isHaptic, onClose],
    );

    // Захват перетаскивания начинается только с шапки / ручки, поэтому прокрутка
    // тела шторки не перехватывается.
    const startDrag = useCallback(
      (event: ReactPointerEvent) => {
        if (!swipeable) return;
        dragControls.start(event);
      },
      [swipeable, dragControls],
    );

    const dragProps = swipeable
      ? {
          drag: dragAxis,
          dragListener: false,
          dragControls,
          dragConstraints: isVertical
            ? { top: 0 }
            : side === 'right'
              ? { left: 0 }
              : { right: 0 },
          dragElastic: isVertical
            ? { top: 0.06, bottom: 0.5 }
            : side === 'right'
              ? { left: 0.06 }
              : { right: 0.06 },
          dragSnapToOrigin: true,
          onDragEnd: handleDragEnd,
        }
      : {};

    const showHeader = title != null || description != null || withCloseButton;
    const panelStyle: CSSProperties = { ...sizeStyle, ...style };

    if (typeof document === 'undefined') return null;

    const overlay = (
      <m.div
        key="nx-drawer-overlay"
        className={cx('nx-drawer__overlay', classNames?.overlay)}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={OVERLAY_TRANSITION}
        onClick={closeOnOverlayClick ? onClose : undefined}
      />
    );

    const panel = (
      <m.div
        {...props}
        key="nx-drawer-panel"
        ref={setPanelRef}
        className={cx('nx-drawer__panel', className, classNames?.panel)}
        data-side={side}
        data-size={dataSize}
        style={panelStyle}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        tabIndex={-1}
        initial={slide.initial}
        animate={slide.animate}
        exit={slide.exit}
        transition={DRAWER_SPRING}
        {...dragProps}
      >
        {side === 'bottom' ? (
          <div className="nx-drawer__handle-area" onPointerDown={startDrag}>
            <span className={cx('nx-drawer__handle', classNames?.handle)} aria-hidden="true" />
          </div>
        ) : null}

        {showHeader ? (
          <div className={cx('nx-drawer__header', classNames?.header)} onPointerDown={startDrag}>
            <div className="nx-drawer__heading">
              {title != null ? (
                <div className={cx('nx-drawer__title', classNames?.title)}>{title}</div>
              ) : null}
              {description != null ? (
                <div className={cx('nx-drawer__description', classNames?.description)}>
                  {description}
                </div>
              ) : null}
            </div>

            {withCloseButton ? (
              <CloseButton
                className="nx-drawer__close"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onClose}
                aria-label="Закрыть панель"
              />
            ) : null}
          </div>
        ) : null}

        <div className={cx('nx-drawer__body', classNames?.body)}>{children}</div>

        {footer != null ? (
          <div className={cx('nx-drawer__footer', classNames?.footer)}>{footer}</div>
        ) : null}
      </m.div>
    );

    // Оверлей и панель рендерятся независимыми соседями (сиблингами) прямо в
    // `document.body` — не родителем и ребёнком. Это принципиально: если бы
    // панель была вложена в `.nx-drawer__overlay`, то `backdrop-filter: blur(...)`
    // размывал бы не только фон страницы, но и содержимое самой панели. Панель
    // лежит строго выше оверлея (`--nx-drawer-z` + 1), но ниже порталов
    // `Select` / `Toast`, поэтому шторка и её текст остаются абсолютно чёткими.
    return createPortal(
      <AnimatePresence>{open ? [overlay, panel] : null}</AnimatePresence>,
      document.body,
    );
  },
);

Drawer.displayName = 'Drawer';
