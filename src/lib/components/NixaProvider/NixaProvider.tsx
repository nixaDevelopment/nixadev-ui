import React, { useLayoutEffect, useMemo } from 'react';
import { LazyMotion, MotionConfig, domMax } from 'framer-motion';
import type { Transition } from 'framer-motion';
import { NixaContext, defaultNixaTransition } from './context';
import type { NixaColorScheme, NixaConfig, NixaTheme, ReducedMotionOption } from './context';
import type { ToastClassNames, ToastPosition } from '../Toast/types';
import { ToastProvider } from '../Toast';

export interface NixaProviderProps {
  children: React.ReactNode;
  /** Глобальный флаг тактильного отклика Telegram. По умолчанию `false`. */
  haptic?: boolean;
  /**
   * Единая точка настройки темы. Значения пробрасываются в CSS-переменные
   * (`--nx-radius-k`, `--nx-accent`, `--nx-accent-fg`, `--nx-bg`, `--nx-surface`,
   * `--nx-border`, `--nx-fg`) на `document.documentElement`, поэтому геометрия и
   * палитра синхронно обновляются во всём приложении, включая порталы. Поле
   * `colorScheme` (или автоопределение по `bg`) дополнительно задаёт
   * `color-scheme` для нативного UI браузера.
   */
  theme?: NixaTheme;
  /** Переход по умолчанию для анимаций. По умолчанию упругая пружина. */
  transition?: Transition;
  /** Режим сниженной анимации. По умолчанию `'user'`. */
  reducedMotion?: ReducedMotionOption;
  /** Позиция вьюпорта уведомлений. По умолчанию `'top-center'`. */
  toastPosition?: ToastPosition;
  /** Карта классов для кастомизации уведомлений. */
  toastClassNames?: ToastClassNames;
}

/**
 * Разбирает CSS-цвет `#rgb` / `#rrggbb` / `rgb(...)` в каналы `[r, g, b]`
 * (0–255). Возвращает `null`, если формат не распознан.
 */
function parseColorToRgb(value: string): [number, number, number] | null {
  const text = value.trim();

  const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(text);
  if (hex) {
    const digits = hex[1];
    // #rgb / #rgba — каждый канал задан одной цифрой, дублируем её.
    const expanded =
      digits.length <= 4
        ? digits
            .slice(0, 3)
            .split('')
            .map((d) => d + d)
            .join('')
        : digits.slice(0, 6);
    return [
      parseInt(expanded.slice(0, 2), 16),
      parseInt(expanded.slice(2, 4), 16),
      parseInt(expanded.slice(4, 6), 16),
    ];
  }

  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];

  return null;
}

/** Линеаризует канал sRGB (0–255) по формуле относительной яркости WCAG. */
function channelLuminance(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * Определяет полярность нативного UI браузера (`color-scheme`) для темы.
 * Явный `theme.colorScheme` имеет приоритет. Иначе полярность считается по
 * относительной яркости `theme.bg`: светлый фон (`luminance > 0.5`) → `'light'`,
 * тёмный → `'dark'`. Без `bg` используется дефолтная тёмная палитра Nixa.
 */
function resolveColorScheme(theme?: NixaTheme): NixaColorScheme {
  if (theme?.colorScheme) return theme.colorScheme;

  const bg = theme?.bg;
  if (!bg) return 'dark';

  const rgb = parseColorToRgb(bg);
  if (!rgb) return 'dark';

  const [r, g, b] = rgb;
  const luminance =
    0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);

  return luminance > 0.5 ? 'light' : 'dark';
}

/**
 * Пробрасывает настройки темы в CSS-переменные на корне документа и корректно
 * восстанавливает прежние значения при смене пропсов или размонтировании.
 */
function useThemeVars(theme?: NixaTheme): void {
  const { radius, accent, accentFg, bg, surface, border, fg } = theme ?? {};
  const resolvedScheme = resolveColorScheme(theme);

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const entries: Array<[string, string | undefined]> = [
      ['--nx-radius-k', radius != null ? String(radius) : undefined],
      ['--nx-accent', accent],
      ['--nx-accent-fg', accentFg],
      ['--nx-bg', bg],
      ['--nx-surface', surface],
      ['--nx-border', border],
      ['--nx-fg', fg],
    ];

    // Запоминаем прежние инлайн-значения, чтобы вернуть их при очистке.
    const previous = new Map<string, string>();
    for (const [prop, value] of entries) {
      if (value == null) continue;
      previous.set(prop, root.style.getPropertyValue(prop));
      root.style.setProperty(prop, value);
    }

    // Полярность нативного UI браузера (менеджер паролей, автозаполнение,
    // скроллбары): задаём инлайн на корне документа вместе с токенами.
    const previousColorScheme = root.style.colorScheme;
    root.style.colorScheme = resolvedScheme;

    return () => {
      for (const [prop, prev] of previous) {
        if (prev) root.style.setProperty(prop, prev);
        else root.style.removeProperty(prop);
      }
      // Пустая строка снимает инлайн-значение, возвращая базовое из CSS.
      root.style.colorScheme = previousColorScheme;
    };
  }, [radius, accent, accentFg, bg, surface, border, fg, resolvedScheme]);
}

/**
 * Корневой провайдер библиотеки. Подключает облегчённый `LazyMotion`,
 * настраивает `MotionConfig`, публикует настройки через `NixaContext`
 * (хук `useNixaConfig()`) и поднимает систему уведомлений `Toast`.
 *
 * Проп `theme` пробрасывает токены в CSS-переменные на `document.documentElement`.
 *
 * ```tsx
 * <NixaProvider haptic theme={{ radius: 0.28, accent: '#a864eb' }} reducedMotion="user">
 *   <App />
 * </NixaProvider>
 * ```
 */
export const NixaProvider: React.FC<NixaProviderProps> = ({
  children,
  haptic = false,
  theme,
  transition = defaultNixaTransition,
  reducedMotion = 'user',
  toastPosition = 'top-center',
  toastClassNames,
}) => {
  useThemeVars(theme);

  const config = useMemo<NixaConfig>(
    () => ({ haptic, transition, reducedMotion, toastPosition, toastClassNames }),
    [haptic, transition, reducedMotion, toastPosition, toastClassNames],
  );

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig transition={transition} reducedMotion={reducedMotion}>
        <NixaContext.Provider value={config}>
          <ToastProvider haptic={haptic} position={toastPosition} classNames={toastClassNames}>
            {children}
          </ToastProvider>
        </NixaContext.Provider>
      </MotionConfig>
    </LazyMotion>
  );
};
