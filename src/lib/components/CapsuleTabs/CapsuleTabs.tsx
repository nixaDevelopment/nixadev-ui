import React, { useCallback, useEffect, useRef, useState } from 'react';
import { m } from 'framer-motion';

/**
 * @file CapsuleTabs.tsx
 * @description Универсальный компонент табов в виде «капсул» с анимированной
 * активной пилюлей. Объединяет механику двух референсов: горизонтально
 * скроллящиеся табы (CapsuleTabBar) и компактный Dockbar с иконками.
 *
 * Особенности:
 *  - анимация пилюли через точный `offsetLeft`/`offsetWidth` (не `layoutId`),
 *    поэтому корректно работает внутри скролл-контейнеров;
 *  - пересчёт позиции привязан к `ResizeObserver` и смене `activeId`/`items`;
 *  - динамический «туман» по краям при горизонтальном скролле;
 *  - авто-центрирование активного таба при клике;
 *  - безопасный опциональный хаптик Telegram без внешних импортов;
 *  - полная стилизация через `classNames` и `data-active` на кнопках.
 *
 * Компонент использует облегчённый `m` из framer-motion, поэтому должен
 * рендериться внутри `NixaProvider` (там подключён `LazyMotion`).
 */

/** Пропсы, которые компонент передаёт в пользовательскую иконку. */
export interface CapsuleTabIconProps {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

/** Описание одного таба. */
export interface CapsuleTabItem {
  /** Уникальный идентификатор таба. */
  id: string;
  /** Текст/разметка таба. */
  label?: React.ReactNode;
  /** Компонент иконки (например, lucide-иконка). */
  icon?: React.ComponentType<CapsuleTabIconProps>;
  /** Неактивный (заблокированный) таб. */
  disabled?: boolean;
}

/** Карта классов для точечного переопределения внешнего вида. */
export interface CapsuleTabsClassNames {
  wrapper?: string;
  scroller?: string;
  list?: string;
  item?: string;
  indicator?: string;
  divider?: string;
}

export interface CapsuleTabsProps {
  /** Список табов. */
  items: CapsuleTabItem[];
  /** Идентификатор активного таба. */
  activeId: string;
  /** Колбэк при выборе таба. */
  onChange?: (id: string, item: CapsuleTabItem) => void;
  /**
   * Включает горизонтальный скролл с динамическим туманом по краям
   * и авто-центрированием активного таба. По умолчанию `false`.
   */
  scrollable?: boolean;
  /** Показывать разделители между двумя неактивными соседними табами. */
  dividers?: boolean;
  /** Включить тактильный отклик Telegram (если доступен). По умолчанию `true`. */
  haptic?: boolean;
  /** Размер, передаваемый в иконку. По умолчанию `18`. */
  iconSize?: number | string;
  /** Кастомные классы для внутренних элементов. */
  classNames?: CapsuleTabsClassNames;
  /** Дополнительный класс для корневого элемента (шорткат к classNames.wrapper). */
  className?: string;
  'aria-label'?: string;
}

interface IndicatorGeometry {
  x: number;
  width: number;
}

/** Ширина зоны, за которую туман плавно набирает 100% плотности. */
const FOG_RANGE = 40;

const cx = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ');

/** Безопасный вызов хаптика Telegram без внешних зависимостей. */
const fireSelectionHaptic = (): void => {
  if (typeof window === 'undefined') return;
  const webApp = (
    window as unknown as {
      Telegram?: {
        WebApp?: { HapticFeedback?: { selectionChanged?: () => void } };
      };
    }
  ).Telegram?.WebApp;
  webApp?.HapticFeedback?.selectionChanged?.();
};

export const CapsuleTabs: React.FC<CapsuleTabsProps> = ({
  items,
  activeId,
  onChange,
  scrollable = false,
  dividers = false,
  haptic = true,
  iconSize = 18,
  classNames,
  className,
  'aria-label': ariaLabel,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [indicator, setIndicator] = useState<IndicatorGeometry>({ x: 0, width: 0 });

  // Точный пересчёт геометрии активной пилюли по offsetLeft/offsetWidth.
  const measureIndicator = useCallback(() => {
    const index = items.findIndex((item) => item.id === activeId);
    const el = index >= 0 ? itemRefs.current[index] : null;

    if (!el) {
      setIndicator((prev) => (prev.width === 0 ? prev : { x: 0, width: 0 }));
      return;
    }

    const next: IndicatorGeometry = { x: el.offsetLeft, width: el.offsetWidth };
    setIndicator((prev) =>
      prev.x === next.x && prev.width === next.width ? prev : next,
    );
  }, [activeId, items]);

  // Пересчёт при монтировании, смене activeId/items и любом ресайзе.
  useEffect(() => {
    measureIndicator();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measureIndicator());

    if (listRef.current) observer.observe(listRef.current);
    if (scrollerRef.current) observer.observe(scrollerRef.current);
    for (const el of itemRefs.current) {
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [measureIndicator]);

  // Динамический туман по краям при горизонтальном скролле.
  useEffect(() => {
    if (!scrollable) return;

    const scroller = scrollerRef.current;
    const wrapper = wrapperRef.current;
    if (!scroller || !wrapper) return;

    const updateFog = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scroller;
      const maxScroll = scrollWidth - clientWidth;

      const leftAlpha = Math.min(scrollLeft / FOG_RANGE, 1);
      const rightAlpha = maxScroll <= 1 ? 0 : Math.min((maxScroll - scrollLeft) / FOG_RANGE, 1);

      wrapper.style.setProperty('--left-fog-alpha', leftAlpha.toFixed(3));
      wrapper.style.setProperty('--right-fog-alpha', rightAlpha.toFixed(3));
    };

    updateFog();
    scroller.addEventListener('scroll', updateFog, { passive: true });

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateFog);
    observer?.observe(scroller);

    return () => {
      scroller.removeEventListener('scroll', updateFog);
      observer?.disconnect();
      wrapper.style.removeProperty('--left-fog-alpha');
      wrapper.style.removeProperty('--right-fog-alpha');
    };
  }, [scrollable, items.length]);

  const handleSelect = (
    item: CapsuleTabItem,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (item.disabled) return;

    // Плавное авто-центрирование активного таба (через реальные координаты,
    // чтобы не зависеть от позиционирования offsetParent).
    if (scrollable) {
      const scroller = scrollerRef.current;
      if (scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const itemRect = event.currentTarget.getBoundingClientRect();
        const delta =
          itemRect.left + itemRect.width / 2 - (scrollerRect.left + scrollerRect.width / 2);
        scroller.scrollTo({ left: scroller.scrollLeft + delta, behavior: 'smooth' });
      }
    }

    if (item.id === activeId) return;

    if (haptic) fireSelectionHaptic();
    onChange?.(item.id, item);
  };

  return (
    <div
      ref={wrapperRef}
      className={cx(
        'nx-capsule-tabs',
        scrollable && 'nx-capsule-tabs--scrollable',
        className,
        classNames?.wrapper,
      )}
    >
      <div ref={scrollerRef} className={cx('nx-capsule-tabs__scroller', classNames?.scroller)}>
        <div
          ref={listRef}
          role="tablist"
          aria-label={ariaLabel}
          className={cx('nx-capsule-tabs__list', classNames?.list)}
        >
          {indicator.width > 0 ? (
            <m.div
              className={cx('nx-capsule-tabs__indicator', classNames?.indicator)}
              initial={false}
              animate={{ x: indicator.x, width: indicator.width }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              aria-hidden="true"
            />
          ) : null}

          {items.map((item, index) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;
            const nextItem = items[index + 1];
            // Разделитель рисуется только между двумя неактивными соседями.
            const showDivider = dividers && !!nextItem && !isActive && nextItem.id !== activeId;

            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                disabled={item.disabled}
                aria-selected={isActive}
                data-active={isActive ? 'true' : 'false'}
                onClick={(event) => handleSelect(item, event)}
                className={cx('nx-capsule-tabs__item', classNames?.item)}
              >
                {Icon ? (
                  <span className="nx-capsule-tabs__icon" aria-hidden="true">
                    <Icon size={iconSize} />
                  </span>
                ) : null}

                {item.label != null ? (
                  <span className="nx-capsule-tabs__label">{item.label}</span>
                ) : null}

                {showDivider ? (
                  <span
                    className={cx('nx-capsule-tabs__divider', classNames?.divider)}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
